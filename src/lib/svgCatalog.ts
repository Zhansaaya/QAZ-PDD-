/**
 * Загрузка ОРИГИНАЛЬНЫХ изображений знаков (встроенные SVG) с исходной страницы
 * https://autodromkz.github.io/road_signs.html.
 *
 * Порядок источников:
 *  1. Кэш IndexedDB (после первой успешной загрузки работает офлайн);
 *  2. Локальный файл catalog/signs-svg.json (создаётся скриптом `npm run import:catalog`);
 *  3. Прямая загрузка исходной страницы (GitHub Pages отдаёт CORS-заголовок `*`);
 *  4. Ручной импорт сохранённой страницы (Настройки → «Импорт каталога из файла»).
 */
import { SIGNS } from '../data/catalog';
import { idbGet, idbSet } from './idb';

export const SOURCE_URL = 'https://autodromkz.github.io/road_signs.html';
const CACHE_KEY = 'svgCatalog:v2';

export type SvgMap = Record<string, string>;
export interface SvgCatalog {
  source: 'cache' | 'local' | 'remote' | 'file';
  fetchedAt: number;
  svgs: SvgMap;
  library: string; // общие <symbol>
  missing: string[];
}

/**
 * В исходном каталоге части рисунков вынесены в <symbol id="…">, и знаки ссылаются через <use>
 * на символы, определённые в ДРУГИХ знаках страницы (напр. рамка «border 700x350» лежит в знаке 1.4.1).
 * Поэтому, как и в оригинале, все символы собираются в одну общую библиотеку, которая один раз
 * подключается к документу (см. SymbolLibrary), а из отдельных SVG символы убираются.
 */
export function prepareSvg(svg: string): string {
  let out = svg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '')
    .replace(/<title>[\s\S]*?<\/title>/gi, '') // номер в подсказке выдавал бы ответ в тестах
    .replace(/<symbol\b[\s\S]*?<\/symbol>/gi, '');
  out = out.replace(/<svg\b([^>]*)>/i, (_m, attrs: string) => {
    const a = attrs.replace(/\s(width|height)="[^"]*"/gi, '').replace(/\srole="[^"]*"/i, '');
    return `<svg${a} width="100%" height="100%" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">`;
  });
  return out;
}

/** Общая библиотека <symbol> (первое вхождение каждого id — так же их разрешает браузер на исходной странице) */
export function buildSymbolLibrary(raw: SvgMap): string {
  const seen = new Set<string>();
  const parts: string[] = [];
  for (const s of SIGNS) {
    const svg = raw[s.id];
    if (!svg) continue;
    for (const m of svg.matchAll(/<symbol\b[^>]*\sid="([^"]+)"[^>]*>[\s\S]*?<\/symbol>/gi)) {
      if (seen.has(m[1])) continue;
      seen.add(m[1]);
      parts.push(m[0].replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*')/gi, '').replace(/<script[\s\S]*?<\/script>/gi, ''));
    }
  }
  return parts.join('');
}

/** Разбор HTML исходной страницы → {id: svg} */
export function parseSourceHtml(html: string): SvgMap {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const map: SvgMap = {};
  doc.querySelectorAll('.sectionSignBox').forEach((box) => {
    const id = box.getAttribute('id');
    const svg = box.querySelector('svg');
    if (id && svg) map[id] = svg.outerHTML;
  });
  return map;
}

function finalize(raw: SvgMap, source: SvgCatalog['source']): SvgCatalog {
  const svgs: SvgMap = {};
  const missing: string[] = [];
  for (const s of SIGNS) {
    if (raw[s.id]) svgs[s.id] = prepareSvg(raw[s.id]);
    else missing.push(s.id);
  }
  return { source, fetchedAt: Date.now(), svgs, library: buildSymbolLibrary(raw), missing };
}

async function tryLocal(): Promise<SvgMap | null> {
  if (typeof location !== 'undefined' && location.protocol === 'file:') return null; // fetch по file:// не поддерживается
  try {
    const r = await fetch('./catalog/signs-svg.json', { cache: 'no-cache' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && typeof j === 'object' && j.svgs ? (j.svgs as SvgMap) : null;
  } catch {
    return null;
  }
}

async function tryRemote(): Promise<SvgMap | null> {
  try {
    const r = await fetch(SOURCE_URL, { mode: 'cors' });
    if (!r.ok) return null;
    return parseSourceHtml(await r.text());
  } catch {
    return null;
  }
}

export async function loadSvgCatalog(opts: { force?: boolean } = {}): Promise<SvgCatalog | null> {
  if (!opts.force) {
    const cached = await idbGet<SvgCatalog>(CACHE_KEY);
    if (cached && cached.svgs && typeof cached.library === 'string' && Object.keys(cached.svgs).length > 0) return { ...cached, source: 'cache' };
  }
  const local = await tryLocal();
  if (local && Object.keys(local).length) {
    const c = finalize(local, 'local');
    await idbSet(CACHE_KEY, c);
    return c;
  }
  const remote = await tryRemote();
  if (remote && Object.keys(remote).length) {
    const c = finalize(remote, 'remote');
    await idbSet(CACHE_KEY, c);
    return c;
  }
  return null;
}

/** Импорт сохранённой страницы road_signs.html (Ctrl+S в браузере) */
export async function importSvgFromFile(file: File): Promise<SvgCatalog> {
  const text = await file.text();
  let raw: SvgMap = {};
  if (text.trim().startsWith('{')) raw = (JSON.parse(text).svgs as SvgMap) ?? {};
  else raw = parseSourceHtml(text);
  const c = finalize(raw, 'file');
  if (Object.keys(c.svgs).length === 0) throw new Error('no-signs');
  await idbSet(CACHE_KEY, c);
  return c;
}
