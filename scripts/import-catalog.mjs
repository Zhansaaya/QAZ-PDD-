/**
 * Импорт оригинальных SVG-изображений знаков с исходной страницы.
 *   npm run import:catalog
 * Создаёт public/catalog/signs-svg.json — тогда изображения встраиваются в сборку
 * и приложение работает полностью офлайн. Также сверяет каталог с src/data/signs.json.
 */
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const SOURCE = 'https://autodromkz.github.io/road_signs.html';
const res = await fetch(SOURCE);
if (!res.ok) throw new Error(`HTTP ${res.status}`);
const html = await res.text();

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const text = (box, cls) => {
  const m = box.match(new RegExp(`<span class="${cls}[^"]*"[^>]*>([\\s\\S]*?)</span>`));
  return m ? decode(m[1].replace(/<[^>]+>/g, '').trim()) : '';
};

const svgs = {};
const found = [];
const re = /<section class="sectionSignBox" id="([^"]+)"[\s\S]*?<\/section>/g;
for (const m of html.matchAll(re)) {
  const box = m[0];
  const id = decode(m[1]);
  const svg = box.match(/<svg[\s\S]*<\/svg>/);
  if (svg) svgs[id] = svg[0];
  found.push({ id, nameKz: text(box, 'nameSignKZ'), nameRu: text(box, 'nameSign') });
}

const meta = JSON.parse(await readFile(new URL('../src/data/signs.json', import.meta.url), 'utf8'));
const byId = new Map(meta.signs.map((s) => [s.id, s]));
const missing = meta.signs.filter((s) => !svgs[s.id]).map((s) => s.id);
const extra = found.filter((f) => !byId.has(f.id)).map((f) => f.id);
const changed = found.filter((f) => byId.has(f.id) && (byId.get(f.id).nameKz !== f.nameKz || byId.get(f.id).nameRu !== f.nameRu)).map((f) => f.id);

await mkdir(new URL('../public/catalog/', import.meta.url), { recursive: true });
await writeFile(new URL('../public/catalog/signs-svg.json', import.meta.url), JSON.stringify({ source: SOURCE, fetchedAt: new Date().toISOString(), svgs }));

console.log(`Знаков на странице: ${found.length}; SVG: ${Object.keys(svgs).length}; в каталоге приложения: ${meta.signs.length}`);
console.log(`Нет изображения: ${missing.length ? missing.join(', ') : '—'}`);
console.log(`Новые на сайте (нет в приложении): ${extra.length ? extra.join(', ') : '—'}`);
console.log(`Изменились названия: ${changed.length ? changed.join(', ') : '—'}`);
