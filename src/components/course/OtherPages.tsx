import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  ChartColumn,
  ChevronDown,
  ExternalLink,
  GraduationCap,
  Layers,
  ListChecks,
  Phone,
  Scale,
  Search,
  Settings,
  Star,
  Trophy,
} from 'lucide-react';
import { Button, Card, ConfirmDialog, PageHeader, ProgressBar, ProgressRing, Segmented, useT } from '../ui';
import { QuizRunner } from './QuizRunner';
import { RefCard, StatusBadge, useC } from './common';
import { ContinueCourse } from './CoursePages';
import { LESSONS, LESSON_BY_ID, MODULES, MODULE_BY_ID, moduleOfLesson } from '../../course';
import { EXAM_PASS_RATIO, EXAM_SIZE, moduleStats, overallStats, pickExam } from '../../course/progress';
import { DOCS, EXTERNAL, KOAP, LAW, MRP, PDD } from '../../course/sources';
import type { Ref } from '../../course/types';
import type { CKey } from '../../course/strings';
import { navigate } from '../../router';
import { useStore } from '../../state/store';

/* ================= Тесты ================= */

export function TestsPage() {
  const { state } = useStore();
  const { c, tl } = useC();
  const examBest = Math.max(0, ...(state.course?.results ?? []).filter((r) => r.kind === 'exam').map((r) => r.correct / r.total));
  return (
    <div>
      <PageHeader title={c('tests_title')} subtitle={c('tests_sub')} />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        <Card className="flex flex-col p-5">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Trophy size={18} className="text-amber-500" /> {c('exam_title')}
          </div>
          <p className="mt-1 flex-1 text-sm text-slate-500">{c('exam_sub', { n: EXAM_SIZE })}</p>
          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs text-slate-500">
              {c('best')}: {Math.round(examBest * 100)}%
            </span>
            <Button variant="primary" onClick={() => navigate('/exam')} data-testid="btn-tests-exam">
              {c('start')} <ArrowRight size={16} />
            </Button>
          </div>
        </Card>
        <Card className="flex flex-col p-5">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <BookMarked size={18} className="text-brand-700" /> {c('tab_quiz')}
          </div>
          <p className="mt-1 flex-1 text-sm text-slate-500">{c('signs_quiz_desc')}</p>
          <div className="mt-3 flex justify-end">
            <Button onClick={() => navigate('/quiz')} data-testid="btn-tests-signs">
              {c('open')} <ArrowRight size={16} />
            </Button>
          </div>
        </Card>
      </div>
      <h2 className="mb-3 font-bold text-slate-900">{c('module_test')}</h2>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        {MODULES.map((m) => {
          const st = moduleStats(state.course, m);
          const n = m.lessons.reduce((s, l) => s + l.quiz.length, 0);
          return (
            <a
              key={m.id}
              href={`#/course/test?id=${m.id}`}
              className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card hover:border-brand-200"
              data-testid="module-test-link"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-bold text-brand-800">{m.n}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-slate-900">{tl(m.title)}</span>
                <span className="block text-xs text-slate-500">
                  {c('questions_n', { n })} · {c('best')}: {Math.round(st.bestTest * 100)}%
                </span>
              </span>
              <ArrowRight size={16} className="text-slate-300" />
            </a>
          );
        })}
      </div>
    </div>
  );
}

/* ================= Экзамен ================= */

export function ExamPage() {
  const { state, dispatch } = useStore();
  const { c, lang } = useC();
  const [seed, setSeed] = useState<number | null>(null);
  const questions = useMemo(() => (seed ? pickExam(MODULES, EXAM_SIZE, seed) : []), [seed]);
  const history = (state.course?.results ?? []).filter((r) => r.kind === 'exam').slice(0, 10);
  const locale = lang === 'kz' ? 'kk-KZ' : 'ru-RU';

  if (!seed) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageHeader title={c('exam_title')} subtitle={c('exam_sub', { n: EXAM_SIZE })} />
        <Card className="p-5 sm:p-6">
          <ul className="space-y-2 text-sm text-slate-700">
            <li>• {c('questions_n', { n: EXAM_SIZE })}</li>
            <li>• {c('pass_rule', { p: Math.round(EXAM_PASS_RATIO * 100) })}</li>
          </ul>
          <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-900">{c('exam_note')}</p>
          <Button variant="primary" className="mt-5" onClick={() => setSeed(Date.now())} data-testid="btn-exam-start">
            <Trophy size={16} /> {c('exam_start')}
          </Button>
        </Card>
        {history.length > 0 && (
          <Card className="mt-5 p-5">
            <h2 className="mb-3 font-semibold text-slate-900">{c('exam_history')}</h2>
            <ul className="divide-y divide-slate-100 text-sm">
              {history.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2">
                  <span className="text-slate-600">{new Date(r.at).toLocaleString(locale)}</span>
                  <span className={`font-semibold ${r.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {r.correct}/{r.total} · {r.passed ? c('passed') : c('failed')}
                  </span>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={c('exam_title')} />
      <Card className="p-4 sm:p-6">
        <QuizRunner
          key={seed}
          mode="exam"
          questions={questions}
          passRatio={EXAM_PASS_RATIO}
          onFinish={(o) =>
            dispatch({
              type: 'courseFinish',
              result: { id: `${Date.now()}`, kind: 'exam', ref: 'exam', at: Date.now(), total: o.total, correct: o.correct, passed: o.correct / o.total >= EXAM_PASS_RATIO, wrong: o.wrong },
            })
          }
          onRestart={() => setSeed(Date.now())}
        />
      </Card>
    </div>
  );
}

/* ================= Справочник законов ================= */

type Cat = 'all' | 'pdd' | 'law' | 'admin' | 'drivers' | 'vehicles';

interface Entry {
  ref: Ref;
  doc: 'pdd' | 'dop' | 'koap' | 'law';
  num: string; // номер пункта/статьи/главы/линии
  title: string;
  text: string;
}

/** Плоский индекс всех официальных текстов для поиска */
function buildIndex(lang: 'ru' | 'kz'): Entry[] {
  const P = PDD[lang];
  const out: Entry[] = [];
  for (const [n, text] of Object.entries(P.points)) out.push({ ref: `pdd:${n}`, doc: 'pdd', num: n, title: '', text });
  for (const [n, text] of Object.entries(P.markings)) out.push({ ref: `mark:${n}`, doc: 'pdd', num: n, title: '', text });
  for (const [n, text] of Object.entries(P.dopusk)) out.push({ ref: `dop:${n}`, doc: 'dop', num: n, title: '', text });
  for (const d of P.defects) out.push({ ref: `def:${d.n}`, doc: 'dop', num: String(d.n), title: d.title, text: d.text });
  for (const a of KOAP[lang]) out.push({ ref: `koap:${a.n}`, doc: 'koap', num: a.n, title: a.title, text: a.text });
  for (const a of LAW[lang]) out.push({ ref: `law:${a.n}`, doc: 'law', num: a.n, title: a.title, text: a.text });
  return out;
}

/** Где ссылка используется в уроках */
const REF_LESSONS: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  for (const l of LESSONS) {
    const refs = new Set([...l.refs, ...l.quiz.flatMap((q) => q.refs)]);
    for (const r of refs) m.set(r, [...(m.get(r) ?? []), l.id]);
  }
  return m;
})();

function search(index: Entry[], raw: string): Entry[] {
  const q = raw.trim().toLowerCase();
  if (!q) return [];
  // номер: «87», «п. 87», «пункт 87», «ст 592», «статья 592», «592-бап», «87-тармақ», «1.11»
  const num = q.match(/^(?:п\.?|пункт|ст\.?|статья|ст)?\s*(\d+(?:[.-]\d+)*)\s*(?:-?\s*(?:бап|тармақ|тарау))?$/);
  const wantDoc = /^(ст|статья)|бап/.test(q) ? ['koap', 'law'] : /^(п\.?|пункт)|тармақ/.test(q) ? ['pdd', 'dop'] : null;
  if (num) {
    const n = num[1].replace(/-(?=\d)/, '-');
    const exact = index.filter((e) => e.num === n && (!wantDoc || wantDoc.includes(e.doc)));
    const inText = index.filter((e) => !exact.includes(e) && new RegExp(`(^|[^\\d.])${n.replace(/\./g, '\\.')}([^\\d]|$)`).test(e.text)).slice(0, 40);
    return [...exact, ...inText];
  }
  const words = q.split(/\s+/).filter((w) => w.length > 1);
  return index
    .map((e) => {
      const hay = (e.title + ' ' + e.text).toLowerCase();
      let score = 0;
      for (const w of words) {
        const k = hay.split(w).length - 1;
        if (!k) return null;
        score += k + (e.title.toLowerCase().includes(w) ? 5 : 0);
      }
      return { e, score };
    })
    .filter((x): x is { e: Entry; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.e);
}

function snippet(text: string, q: string): string {
  const words = q.toLowerCase().split(/\s+/).filter((w) => w.length > 1);
  const low = text.toLowerCase();
  const pos = Math.max(0, ...words.map((w) => low.indexOf(w)).filter((p) => p >= 0).slice(0, 1));
  const start = Math.max(0, pos - 80);
  return (start > 0 ? '…' : '') + text.slice(start, start + 220).replace(/\s+/g, ' ') + (text.length > start + 220 ? '…' : '');
}

function LessonLinks({ refId }: { refId: string }) {
  const { tl, c } = useC();
  const ids = REF_LESSONS.get(refId) ?? [];
  if (!ids.length) return null;
  return (
    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
      <span>{c('in_lessons')}:</span>
      {ids.slice(0, 6).map((id) => {
        const l = LESSON_BY_ID.get(id)!;
        const m = moduleOfLesson(id)!;
        return (
          <a key={id} href={`#/course/lesson?id=${id}`} className="rounded-md bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-800">
            {m.n}.{m.lessons.indexOf(l) + 1} {tl(l.title)}
          </a>
        );
      })}
    </div>
  );
}

function DocBrowser({ doc }: { doc: 'pdd' | 'dop' | 'koap' | 'law' }) {
  const { lang, c } = useC();
  const [openCh, setOpenCh] = useState<number | null>(null);
  const P = PDD[lang];
  if (doc === 'pdd') {
    return (
      <div className="space-y-2">
        {P.chapters.map((ch) => (
          <div key={ch.n} className="rounded-xl border border-slate-200 bg-white">
            <button type="button" onClick={() => setOpenCh(openCh === ch.n ? null : ch.n)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm" aria-expanded={openCh === ch.n}>
              <span className="font-semibold text-slate-900">
                {c('chapter')} {ch.n}.
              </span>
              <span className="flex-1 text-slate-700">{ch.title}</span>
              <span className="text-xs text-slate-400">
                {ch.from}–{ch.to}
              </span>
              <ChevronDown size={16} className={`text-slate-400 transition-transform ${openCh === ch.n ? 'rotate-180' : ''}`} />
            </button>
            {openCh === ch.n && (
              <div className="space-y-2 border-t border-slate-100 p-2">
                {Array.from({ length: ch.to - ch.from + 1 }, (_, i) => String(ch.from + i))
                  .filter((n) => P.points[n])
                  .map((n) => (
                    <div key={n}>
                      <RefCard refId={`pdd:${n}`} />
                      <LessonLinks refId={`pdd:${n}`} />
                    </div>
                  ))}
              </div>
            )}
          </div>
        ))}
        <div className="rounded-xl border border-slate-200 bg-white">
          <button type="button" onClick={() => setOpenCh(openCh === -1 ? null : -1)} className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-slate-900">
            <span className="flex-1">{c('markings')}</span>
            <ChevronDown size={16} className={`text-slate-400 transition-transform ${openCh === -1 ? 'rotate-180' : ''}`} />
          </button>
          {openCh === -1 && (
            <div className="space-y-2 border-t border-slate-100 p-2">
              {Object.keys(P.markings).map((n) => (
                <RefCard key={n} refId={`mark:${n}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }
  if (doc === 'dop') {
    return (
      <div className="space-y-2">
        {Object.keys(P.dopusk).map((n) => (
          <RefCard key={n} refId={`dop:${n}`} />
        ))}
        <h4 className="pt-2 text-sm font-semibold text-slate-700">{c('defects')}</h4>
        {P.defects.map((d) => (
          <RefCard key={d.n} refId={`def:${d.n}`} />
        ))}
      </div>
    );
  }
  const list = doc === 'koap' ? KOAP[lang] : LAW[lang];
  return (
    <div className="space-y-2">
      {list.map((a) => (
        <div key={a.n}>
          <RefCard refId={`${doc}:${a.n}`} />
          <LessonLinks refId={`${doc}:${a.n}`} />
        </div>
      ))}
    </div>
  );
}

const CAT_KEYS: Record<Cat, CKey> = { all: 'cat_all', pdd: 'cat_pdd', law: 'cat_law', admin: 'cat_admin', drivers: 'cat_drivers', vehicles: 'cat_vehicles' };

export function LawsPage() {
  const { lang, c, tl } = useC();
  const [cat, setCat] = useState<Cat>('all');
  const [q, setQ] = useState('');
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState<string | null>(null);
  const index = useMemo(() => buildIndex(lang), [lang]);
  const results = useMemo(() => search(index, q), [index, q]);
  const docs = DOCS.filter((d) => cat === 'all' || d.category === cat);
  const driverRefs: Ref[] = ['pdd:9', 'pdd:10', 'pdd:11', 'pdd:12', 'law:73', 'law:74', 'law:75'];

  return (
    <div>
      <PageHeader title={c('laws_title')} subtitle={c('laws_sub')} />
      <div className="relative mb-4">
        <Search size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setLimit(20);
          }}
          placeholder={c('search_laws')}
          className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm shadow-card outline-none focus:border-brand-400 focus:ring-2 focus:ring-brand-100"
          data-testid="laws-search"
          aria-label={c('search_laws')}
        />
      </div>

      {q.trim() ? (
        <div data-testid="laws-results">
          <p className="mb-2 text-sm text-slate-500">{c('results_n', { n: results.length })}</p>
          <div className="space-y-3">
            {results.slice(0, limit).map((e) => (
              <div key={e.ref} data-testid="law-result">
                <RefCard refId={e.ref} />
                <p className="mt-1 px-1 text-xs text-slate-500">{snippet(e.text, q)}</p>
                <LessonLinks refId={e.ref} />
              </div>
            ))}
          </div>
          {results.length > limit && (
            <Button className="mt-3" onClick={() => setLimit(limit + 20)}>
              {c('show_more')}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className="mb-4">
            <Segmented<Cat> value={cat} onChange={setCat} options={(Object.keys(CAT_KEYS) as Cat[]).map((k) => ({ value: k, label: c(CAT_KEYS[k]) }))} testId="laws-cats" />
          </div>
          <div className="space-y-4">
            {docs.map((d) => (
              <Card key={d.id} className="p-4 sm:p-5" >
                <div data-testid="law-doc" data-doc={d.id}>
                  <div className="flex items-start gap-3">
                    <Scale size={20} className="mt-0.5 shrink-0 text-brand-700" />
                    <div className="min-w-0 flex-1">
                      <h2 className="font-bold leading-snug text-slate-900">{tl(d.title)}</h2>
                      <dl className="mt-2 grid gap-1 text-sm">
                        <div>
                          <dt className="inline text-slate-500">{c('doc_number')}: </dt>
                          <dd className="inline text-slate-800">{tl(d.number)}</dd>
                        </div>
                        <div>
                          <dt className="inline text-slate-500">{c('doc_edition')}: </dt>
                          <dd className="inline text-slate-800">{tl(d.edition)}</dd>
                        </div>
                      </dl>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <a href={d.url[lang]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100">
                          <ExternalLink size={14} /> {c('doc_link')}
                        </a>
                        <button
                          type="button"
                          onClick={() => setOpen(open === d.id ? null : d.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                          aria-expanded={open === d.id}
                          data-testid="law-doc-toggle"
                        >
                          {d.id === 'koap' || d.id === 'law' ? c('articles') : c('points')}
                          <ChevronDown size={14} className={`transition-transform ${open === d.id ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                    </div>
                  </div>
                  {open === d.id && (
                    <div className="mt-4">
                      <DocBrowser doc={d.id as 'pdd' | 'dop' | 'koap' | 'law'} />
                    </div>
                  )}
                </div>
              </Card>
            ))}

            {(cat === 'all' || cat === 'drivers') && (
              <Card className="p-4 sm:p-5">
                <div data-testid="law-doc" data-doc="drivers">
                  <h2 className="font-bold text-slate-900">{c('cat_drivers')}</h2>
                  <p className="mt-1 text-sm text-slate-600">{c('drivers_note')}</p>
                  <div className="mt-3 space-y-2">
                    {driverRefs.map((r) => (
                      <RefCard key={r} refId={r} />
                    ))}
                  </div>
                </div>
              </Card>
            )}

            {(cat === 'all' || cat === 'admin') && (
              <Card className="p-4 sm:p-5">
                <h2 className="font-bold text-slate-900">{c('mrp_title')}</h2>
                <p className="mt-1 text-sm text-slate-800" data-testid="mrp">
                  {c('mrp_2026', { v: MRP.y2026.toLocaleString(lang === 'kz' ? 'kk-KZ' : 'ru-RU') })}
                </p>
                <p className="mt-1 text-xs text-slate-500">{tl(MRP.source)}</p>
                <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
                  <b>{c('unverified')}:</b> {tl(MRP.note2027)}
                </p>
              </Card>
            )}

            {cat === 'all' && (
              <Card className="p-4 sm:p-5">
                <h2 className="flex items-center gap-2 font-bold text-slate-900">
                  <Phone size={18} className="text-rose-600" /> {c('emergency')}
                </h2>
                <p className="mt-1 text-sm text-slate-700">{tl(EXTERNAL.egov112.text)}</p>
                <a href={EXTERNAL.egov112.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
                  <ExternalLink size={12} /> {tl(EXTERNAL.egov112.title)}
                </a>
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}

/* ================= Прогресс курса (на странице «Мой прогресс») ================= */

export function CourseProgress() {
  const { state, dispatch } = useStore();
  const { c, tl, lang } = useC();
  const [confirm, setConfirm] = useState(false);
  const course = state.course;
  const all = overallStats(course, MODULES);
  const locale = lang === 'kz' ? 'kk-KZ' : 'ru-RU';
  const history = (course?.results ?? []).slice(0, 15);
  const name = (r: (typeof history)[number]) => {
    if (r.kind === 'exam') return c('kind_exam');
    if (r.kind === 'module') {
      const m = MODULE_BY_ID.get(r.ref);
      return `${c('kind_module')} ${m?.n ?? ''}`;
    }
    const l = LESSON_BY_ID.get(r.ref);
    const m = moduleOfLesson(r.ref);
    return l && m ? `${c('kind_lesson')} ${m.n}.${m.lessons.indexOf(l) + 1} · ${tl(l.title)}` : r.ref;
  };
  return (
    <Card className="p-5 sm:p-6" >
      <div data-testid="course-progress">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-slate-900">{c('prog_course')}</h2>
          <ContinueCourse compact />
        </div>
        <div className="grid gap-6 lg:grid-cols-[auto_1fr] [&>*]:min-w-0">
          <div className="flex flex-col items-center gap-4">
            <ProgressRing value={all.percent} size={140} label={`${all.done}/${all.total}`} />
            <div className="grid w-full grid-cols-2 gap-2 text-center">
              <div className="rounded-xl bg-emerald-50 p-2.5">
                <div className="text-lg font-bold text-emerald-800" data-testid="course-correct">
                  {course?.correct ?? 0}
                </div>
                <div className="text-[11px] text-emerald-700">{c('prog_correct')}</div>
              </div>
              <div className="rounded-xl bg-rose-50 p-2.5">
                <div className="text-lg font-bold text-rose-800" data-testid="course-wrong">
                  {course?.wrong ?? 0}
                </div>
                <div className="text-[11px] text-rose-700">{c('prog_wrong')}</div>
              </div>
            </div>
          </div>
          <ul className="space-y-2.5">
            {MODULES.map((m) => {
              const st = moduleStats(course, m);
              return (
                <li key={m.id}>
                  <a href={`#/course/module?id=${m.id}`} className="block rounded-lg px-1 py-0.5 hover:bg-slate-50">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="min-w-0 truncate text-slate-700">
                        {m.n}. {tl(m.title)}
                      </span>
                      <span className="flex shrink-0 items-center gap-2">
                        <span className="tabular-nums text-xs text-slate-500">
                          {st.done}/{st.total}
                        </span>
                        <StatusBadge status={st.status} />
                      </span>
                    </div>
                    <ProgressBar value={st.percent} className="mt-1" />
                  </a>
                </li>
              );
            })}
          </ul>
        </div>
        <h3 className="mb-2 mt-6 text-sm font-semibold text-slate-900">{c('prog_history')}</h3>
        {history.length === 0 ? (
          <p className="text-sm text-slate-500">{c('prog_none')}</p>
        ) : (
          <ul className="divide-y divide-slate-100 text-sm" data-testid="course-history">
            {history.map((r) => (
              <li key={r.id + r.ref} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-center sm:justify-between">
                <span className="min-w-0 truncate text-slate-700">{name(r)}</span>
                <span className="flex shrink-0 items-center gap-3 text-xs">
                  <span className="text-slate-400">{new Date(r.at).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}</span>
                  <span className={`font-semibold ${r.passed ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {r.correct}/{r.total}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-4 text-right">
          <Button variant="ghost" className="text-xs" onClick={() => setConfirm(true)} data-testid="btn-reset-course">
            {c('reset_course')}
          </Button>
        </div>
        <ConfirmDialog
          open={confirm}
          danger
          text={c('reset_course_q')}
          onCancel={() => setConfirm(false)}
          onConfirm={() => {
            dispatch({ type: 'courseReset' });
            setConfirm(false);
          }}
        />
      </div>
    </Card>
  );
}

/* ================= Карточка курса на главной ================= */

export function HomeCourseCard() {
  const { state } = useStore();
  const { c, tl } = useC();
  const all = overallStats(state.course, MODULES);
  const active = MODULES.find((m) => moduleStats(state.course, m).status === 'progress') ?? MODULES.find((m) => moduleStats(state.course, m).status === 'new');
  return (
    <Card className="p-5 sm:p-6">
      <div data-testid="home-course">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="flex-1">
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">{c('home_course')}</p>
            <h2 className="mt-1 text-xl font-bold text-slate-900">{c('course_title')}</h2>
            <p className="mt-1 text-sm text-slate-500">{c('course_sub')}</p>
            <div className="mt-3 flex items-center gap-3">
              <ProgressBar value={all.percent} className="max-w-xs" />
              <span className="text-sm font-semibold text-slate-700">{all.percent}%</span>
            </div>
            {active && (
              <p className="mt-2 text-xs text-slate-500">
                {c('module')} {active.n}: {tl(active.title)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <ContinueCourse compact />
            <Button onClick={() => navigate('/course')}>
              <GraduationCap size={16} /> {c('all_modules')}
            </Button>
            <Button onClick={() => navigate('/laws')}>
              <Scale size={16} /> {c('nav_laws_short')}
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

/* ================= «Ещё» (мобильная навигация) ================= */

export function MorePage() {
  const { c } = useC();
  const tr = useT();
  const items: { to: string; label: string; icon: typeof Star }[] = [
    { to: '/exam', label: c('nav_exam'), icon: Trophy },
    { to: '/laws', label: c('nav_laws'), icon: Scale },
    { to: '/progress', label: c('nav_progress'), icon: ChartColumn },
    { to: '/flash', label: c('tab_flash'), icon: Layers },
    { to: '/cards', label: c('tab_catalog'), icon: BookMarked },
    { to: '/favorites', label: c('tab_fav'), icon: Star },
    { to: '/quiz', label: c('tab_quiz'), icon: ListChecks },
    { to: '/settings', label: tr('nav_settings'), icon: Settings },
  ];
  return (
    <div>
      <PageHeader title={c('more_title')} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {items.map((it) => (
          <a key={it.to} href={`#${it.to}`} className="flex flex-col items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-center text-sm font-semibold text-slate-700 shadow-card hover:border-brand-200">
            <it.icon size={22} className="text-brand-700" />
            {it.label}
          </a>
        ))}
      </div>
    </div>
  );
}
