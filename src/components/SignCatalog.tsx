import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, LayoutGrid, Search, Shuffle, Square, Star, X } from 'lucide-react';
import { CATEGORIES, SIGNS } from '../data/catalog';
import { useStore } from '../state/store';
import { isLearned, levelOf } from '../lib/srs';
import { shuffle } from '../lib/random';
import { byCategory } from '../lib/stats';
import type { CategoryId, Sign } from '../types';
import { Button, Card, LevelDot, PageHeader, ProgressBar, Segmented, categoryName, useT } from './ui';
import { SignImage } from './SignImage';
import { SignCard } from './SignCard';
import { navigate, type Route } from '../router';

type Filter = 'all' | 'new' | 'learned' | 'review' | 'favorites';

export function SignCatalog({ route, favoritesOnly = false }: { route: Route; favoritesOnly?: boolean }) {
  const { state, dispatch } = useStore();
  const tr = useT();
  const cat = (route.query.get('cat') as CategoryId | null) ?? null;
  const [filter, setFilter] = useState<Filter>(favoritesOnly ? 'favorites' : 'all');
  const [q, setQ] = useState('');
  const [order, setOrder] = useState<string[] | null>(null); // перемешанный порядок
  const [viewer, setViewer] = useState<number | null>(null);
  const [flipped, setFlipped] = useState(false);
  const cats = byCategory(state);

  useEffect(() => setFilter(favoritesOnly ? 'favorites' : 'all'), [favoritesOnly]);

  const list: Sign[] = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let l = SIGNS.filter((s) => {
      if (cat && s.category !== cat) return false;
      const p = state.progress[s.id];
      if (filter === 'new' && levelOf(p) !== 'new') return false;
      if (filter === 'learned' && !isLearned(p)) return false;
      if (filter === 'review' && levelOf(p) !== 'review') return false;
      if (filter === 'favorites' && !state.favorites.includes(s.id)) return false;
      if (needle && !(s.number.toLowerCase().includes(needle) || s.nameRu.toLowerCase().includes(needle) || s.nameKz.toLowerCase().includes(needle))) return false;
      return true;
    });
    if (order) {
      const pos = new Map(order.map((id, i) => [id, i]));
      l = l.slice().sort((a, b) => (pos.get(a.id) ?? 0) - (pos.get(b.id) ?? 0));
    }
    return l;
    // фильтр "learned/review" не пересчитываем при оценке внутри просмотрщика, чтобы карточка не исчезала
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cat, filter, q, order, state.favorites, viewer === null ? state.progress : null]);

  const current = viewer !== null ? list[Math.min(viewer, list.length - 1)] : undefined;

  const go = useCallback(
    (d: number) => {
      if (!list.length) return;
      setFlipped(false);
      setViewer((v) => ((v ?? 0) + d + list.length) % list.length);
    },
    [list.length],
  );

  useEffect(() => {
    if (viewer === null) return;
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else if (e.key === ' ') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === 'Escape') setViewer(null);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [viewer, go]);

  const doShuffle = () => {
    setOrder(shuffle(SIGNS.map((s) => s.id)));
    setFlipped(false);
    if (viewer !== null) setViewer(0);
  };

  const grade = (g: 'know' | 'repeat') => {
    if (!current) return;
    dispatch({ type: 'grade', signId: current.id, grade: g, source: 'card' });
    go(1);
  };

  const title = favoritesOnly ? tr('nav_favorites') : tr('nav_cards');

  return (
    <div>
      <PageHeader
        title={title}
        subtitle={`${list.length} ${tr('signsCount')}`}
        actions={
          <>
            <Button onClick={doShuffle} data-testid="btn-shuffle">
              <Shuffle size={16} /> {tr('shuffle')}
            </Button>
            {list.length > 0 && (
              <Button
                variant={viewer === null ? 'primary' : 'secondary'}
                onClick={() => {
                  setFlipped(false);
                  setViewer(viewer === null ? 0 : null);
                }}
                data-testid="btn-toggle-view"
              >
                {viewer === null ? <Square size={16} /> : <LayoutGrid size={16} />}
                {viewer === null ? tr('cardView') : tr('grid')}
              </Button>
            )}
            {favoritesOnly && state.favorites.length > 0 && (
              <Button onClick={() => navigate('/quiz/run?scope=favorites')}>{tr('testFavorites')}</Button>
            )}
          </>
        }
      />

      {!favoritesOnly && viewer === null && (
        <div className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 [scrollbar-width:thin]">
          <a
            href="#/cards"
            className={`shrink-0 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${!cat ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
          >
            {tr('allCategories')} <span className="ml-1 text-xs opacity-70">{SIGNS.length}</span>
          </a>
          {CATEGORIES.map((c) => {
            const s = cats.find((x) => x.id === c.id)!;
            return (
              <a
                key={c.id}
                href={`#/cards?cat=${c.id}`}
                data-testid={`cat-${c.id}`}
                className={`shrink-0 rounded-xl border px-3 py-2 text-sm font-medium transition-colors ${cat === c.id ? 'border-brand-600 bg-brand-50 text-brand-800' : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'}`}
              >
                <span>{categoryName(c.id, state.lang)}</span>
                <span className="ml-1.5 text-xs opacity-70">
                  {s.learned}/{s.total}
                </span>
                <ProgressBar value={s.percent} className="mt-1.5 !h-1" />
              </a>
            );
          })}
        </div>
      )}

      {viewer === null && (
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        {!favoritesOnly ? (
          <Segmented<Filter>
            value={filter}
            onChange={(v) => {
              setFilter(v);
              setViewer(null);
            }}
            testId="filters"
            options={[
              { value: 'all', label: tr('filter_all') },
              { value: 'new', label: tr('filter_new') },
              { value: 'learned', label: tr('filter_learned') },
              { value: 'review', label: tr('filter_review') },
              { value: 'favorites', label: tr('filter_favorites') },
            ]}
          />
        ) : (
          <span />
        )}
        <label className="relative block md:w-72">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setViewer(null);
            }}
            placeholder={tr('search')}
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            data-testid="search"
          />
        </label>
      </div>
      )}

      {list.length === 0 ? (
        <Card className="p-10 text-center text-sm text-slate-500">{favoritesOnly ? tr('favoritesEmpty') : tr('nothingFound')}</Card>
      ) : viewer !== null && current ? (
        <div className="mx-auto grid max-w-5xl animate-page items-center gap-5 lg:grid-cols-[minmax(0,1fr)_17rem] xl:gap-8">
          <SignCard key={current.id} sign={current} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
          <div className="mx-auto w-full max-w-xl space-y-3 lg:max-w-none">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span data-testid="viewer-pos" className="font-medium tabular-nums text-slate-700">
                {Math.min(viewer, list.length - 1) + 1} / {list.length}
              </span>
              <button className="inline-flex items-center gap-1 hover:text-slate-800" onClick={() => setViewer(null)}>
                <X size={16} /> {tr('grid')}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 lg:grid-cols-1">
              <Button variant="success" onClick={() => grade('know')} data-testid="btn-learned" className="py-3">
                <Check size={18} /> {tr('markLearned')}
              </Button>
              <Button variant="warning" onClick={() => grade('repeat')} data-testid="btn-later" className="py-3">
                <Clock size={18} /> {tr('repeatLater')}
              </Button>
            </div>
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 lg:grid-cols-2">
              <Button onClick={() => go(-1)} data-testid="btn-prev" aria-label={tr('prev')} className="px-3">
                <ChevronLeft size={18} /> <span className="hidden sm:inline">{tr('prev')}</span>
              </Button>
              <Button
                onClick={() => dispatch({ type: 'toggleFavorite', signId: current.id })}
                className={`px-3 lg:order-last lg:col-span-2 ${state.favorites.includes(current.id) ? '!text-amber-600' : ''}`}
                aria-label={state.favorites.includes(current.id) ? tr('favoriteRemove') : tr('favoriteAdd')}
              >
                <Star size={18} fill={state.favorites.includes(current.id) ? 'currentColor' : 'none'} />
                <span className="hidden lg:inline">{state.favorites.includes(current.id) ? tr('favoriteRemove') : tr('favoriteAdd')}</span>
              </Button>
              <Button onClick={() => go(1)} data-testid="btn-next" aria-label={tr('next')} className="px-3">
                <span className="hidden sm:inline">{tr('next')}</span> <ChevronRight size={18} />
              </Button>
            </div>
            <p className="hidden rounded-xl bg-white p-3 text-xs leading-relaxed text-slate-400 ring-1 ring-slate-100 lg:block">
              {tr('viewerKeys')}
            </p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5" data-testid="sign-grid">
          {list.map((s, i) => {
            const p = state.progress[s.id];
            const fav = state.favorites.includes(s.id);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => {
                  setFlipped(false);
                  setViewer(i);
                }}
                className="group relative flex flex-col items-center rounded-2xl border border-slate-200/80 bg-white p-3 text-left shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-lg"
                data-testid="sign-tile"
              >
                <div className="flex w-full items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{s.number}</span>
                  <span className="flex items-center gap-1.5">
                    {fav && <Star size={13} className="text-amber-500" fill="currentColor" />}
                    <LevelDot level={levelOf(p)} />
                  </span>
                </div>
                <SignImage id={s.id} className="my-2 h-24 w-24 transition-transform group-hover:scale-105" />
                <div className="line-clamp-2 w-full text-center text-[13px] font-medium leading-snug text-slate-800">
                  {state.lang === 'kz' ? s.nameKz : s.nameRu}
                </div>
                {state.showBoth && (
                  <div className="line-clamp-2 w-full text-center text-[11px] leading-snug text-slate-400">
                    {state.lang === 'kz' ? s.nameRu : s.nameKz}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
