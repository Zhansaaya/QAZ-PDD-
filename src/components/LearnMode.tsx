import { useCallback, useEffect, useMemo } from 'react';
import { Check, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { CATEGORIES, SIGNS } from '../data/catalog';
import { useStore } from '../state/store';
import { levelOf } from '../lib/srs';
import { EXPLAIN_SOURCE } from '../lib/explain';
import type { CategoryId } from '../types';
import { Button, Card, LevelBadge, PageHeader, ProgressBar, categoryName, useT } from './ui';
import { SignImage } from './SignImage';
import { Explanation } from './Explanation';

type Pool = 'all' | CategoryId;

/** Режим «Обучение»: знак и его значение по ПДД видны сразу, без кнопки «показать ответ». */
export function LearnMode() {
  const { state, dispatch } = useStore();
  const tr = useT();
  const pool = (state.learnPool ?? 'all') as Pool;
  const setPool = (p: Pool) => dispatch({ type: 'setLearnPool', pool: p });

  const list = useMemo(() => (pool === 'all' ? SIGNS : SIGNS.filter((s) => s.category === pool)), [pool]);
  const index = Math.min(Math.max(0, state.learnPos?.[pool] ?? 0), list.length - 1);
  const sign = list[index];

  const go = useCallback(
    (d: number) => dispatch({ type: 'setLearnPos', key: pool, index: (index + d + list.length) % list.length }),
    [dispatch, pool, index, list.length],
  );

  const remember = useCallback(() => {
    if (!sign) return;
    dispatch({ type: 'grade', signId: sign.id, grade: 'know', source: 'study' });
    go(1);
  }, [dispatch, sign, go]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'SUMMARY') return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === 'Enter') {
        e.preventDefault();
        remember();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [go, remember]);

  if (!sign) return null;
  const fav = state.favorites.includes(sign.id);
  const chips: { id: Pool; label: string; count: number }[] = [
    { id: 'all', label: tr('allCategories'), count: SIGNS.length },
    ...CATEGORIES.map((c) => ({ id: c.id as Pool, label: categoryName(c.id, state.lang), count: SIGNS.filter((s) => s.category === c.id).length })),
  ];

  return (
    <div>
      <PageHeader title={tr('learn_title')} subtitle={tr('learn_sub')} />

      <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:thin]" data-testid="learn-cats">
        {chips.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setPool(c.id)}
            aria-pressed={pool === c.id}
            className={`shrink-0 rounded-xl border px-3 py-1.5 text-sm font-medium transition-colors ${
              pool === c.id ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
            }`}
          >
            {c.label} <span className="ml-1 text-xs opacity-60">{c.count}</span>
          </button>
        ))}
      </div>

      <div className="mb-3 flex items-center gap-3 text-sm text-slate-500">
        <span className="shrink-0 tabular-nums" data-testid="learn-pos">
          <b className="text-slate-800">{index + 1}</b> / {list.length}
        </span>
        <ProgressBar value={((index + 1) / list.length) * 100} />
      </div>

      <Card className="lg:overflow-hidden" key={sign.id}>
        <div className="grid animate-page lg:h-[clamp(22rem,calc(100dvh-16.5rem),34rem)] lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          {/* Знак */}
          <div className="flex min-h-0 flex-col p-5 sm:p-6 lg:border-r lg:border-slate-100">
            <div className="flex items-center justify-between gap-2">
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-700" data-testid="learn-number">
                {sign.number}
              </span>
              <div className="flex items-center gap-1">
                <LevelBadge level={levelOf(state.progress[sign.id])} />
                <button
                  type="button"
                  onClick={() => dispatch({ type: 'toggleFavorite', signId: sign.id })}
                  aria-pressed={fav}
                  aria-label={fav ? tr('favoriteRemove') : tr('favoriteAdd')}
                  className={`rounded-full p-1.5 ${fav ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'}`}
                >
                  <Star size={20} fill={fav ? 'currentColor' : 'none'} />
                </button>
              </div>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center py-4">
              <SignImage id={sign.id} className="aspect-square h-[min(10rem,22dvh)] max-h-full min-h-28 lg:h-[min(13rem,30dvh)]" />
            </div>
            <div className="text-center">
              <div className="text-lg font-semibold leading-snug text-slate-900" lang={state.lang === 'kz' ? 'kk' : 'ru'}>
                {state.lang === 'kz' ? sign.nameKz : sign.nameRu}
              </div>
              <div className="mt-0.5 text-sm leading-snug text-slate-500" lang={state.lang === 'kz' ? 'ru' : 'kk'}>
                {state.lang === 'kz' ? sign.nameRu : sign.nameKz}
              </div>
              <div className="mt-2 text-xs text-slate-400">{categoryName(sign.category, state.lang)}</div>
            </div>
          </div>

          {/* Значение */}
          <div className="flex min-h-0 flex-col border-t border-slate-100 lg:border-t-0">
            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-brand-700">{tr('meaning')}</h2>
              <Explanation sign={sign} />
              <p className="mt-4 text-[11px] text-slate-400">
                {tr('explainSource')} ·{' '}
                <a className="underline hover:text-slate-600" href={state.lang === 'kz' ? EXPLAIN_SOURCE.urlKz : EXPLAIN_SOURCE.url} target="_blank" rel="noreferrer">
                  adilet.zan.kz
                </a>
              </p>
            </div>
            <div className="sticky bottom-16 z-10 grid grid-cols-[auto_1fr_auto] gap-2 rounded-b-2xl border-t border-slate-100 bg-slate-50/95 p-3 backdrop-blur sm:p-4 lg:static lg:rounded-none lg:bg-slate-50/60">
              <Button onClick={() => go(-1)} aria-label={tr('prev')} data-testid="learn-prev">
                <ChevronLeft size={18} />
                <span className="hidden sm:inline">{tr('prev')}</span>
              </Button>
              <Button variant="success" onClick={remember} data-testid="learn-remember">
                <Check size={18} /> {tr('remembered')}
              </Button>
              <Button variant="primary" onClick={() => go(1)} aria-label={tr('next')} data-testid="learn-next">
                <span className="hidden sm:inline">{tr('next')}</span>
                <ChevronRight size={18} />
              </Button>
            </div>
          </div>
        </div>
      </Card>
      <p className="mt-3 hidden text-center text-xs text-slate-400 lg:block">{tr('learnKeys')}</p>
    </div>
  );
}
