import { Info, Star } from 'lucide-react';
import type { Sign } from '../types';
import { useStore } from '../state/store';
import { levelOf } from '../lib/srs';
import { SignImage } from './SignImage';
import { LevelBadge, SignNames, categoryName, formatInterval, useT } from './ui';
import { Explanation } from './Explanation';

/** Карточка знака с анимацией переворота */
export function SignCard({ sign, flipped, onFlip }: { sign: Sign; flipped: boolean; onFlip: () => void }) {
  const { state, dispatch } = useStore();
  const tr = useT();
  const p = state.progress[sign.id];
  const fav = state.favorites.includes(sign.id);

  return (
    <div className="flip-scene mx-auto w-full max-w-xl">
      <div
        className={`flip-card relative h-[min(460px,calc(100dvh-20rem))] min-h-[340px] w-full cursor-pointer lg:h-[min(500px,calc(100dvh-11.5rem))] lg:min-h-[360px] ${flipped ? 'is-flipped' : ''}`}
        onClick={onFlip}
        data-testid="sign-card"
        role="button"
        tabIndex={0}
        aria-label={tr('flip')}
        onKeyDown={(e) => {
          if (e.key === 'Enter') onFlip();
        }}
      >
        {/* Лицевая сторона */}
        <div className="flip-face absolute inset-0 flex flex-col rounded-3xl border border-slate-200 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-start justify-between">
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-700" data-testid="card-number">
              {sign.number}
            </span>
            <button
              type="button"
              aria-pressed={fav}
              aria-label={fav ? tr('favoriteRemove') : tr('favoriteAdd')}
              onClick={(e) => {
                e.stopPropagation();
                dispatch({ type: 'toggleFavorite', signId: sign.id });
              }}
              className={`rounded-full p-2 transition-colors ${fav ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400'}`}
              data-testid="card-fav"
            >
              <Star size={22} fill={fav ? 'currentColor' : 'none'} />
            </button>
          </div>
          <div className="flex min-h-0 flex-1 items-center justify-center py-3">
            <SignImage id={sign.id} className="aspect-square h-full max-h-64 max-w-full" />
          </div>
          <SignNames sign={sign} size="lg" center />
          <p className="mt-3 text-center text-xs text-slate-400">{tr('flipHint')}</p>
        </div>

        {/* Обратная сторона */}
        <div className="flip-face flip-back absolute inset-0 flex flex-col overflow-y-auto rounded-3xl border border-brand-100 bg-white p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-4">
            <SignImage id={sign.id} className="h-20 w-20 shrink-0" />
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-brand-700">
                {tr('signNo')} {sign.number}
              </div>
              <div className="mt-1">
                <LevelBadge level={levelOf(p)} />
              </div>
            </div>
          </div>
          <dl className="mt-4 space-y-3">
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('nameKz')}</dt>
              <dd className="mt-0.5 text-base font-semibold leading-snug text-slate-900" lang="kk" data-testid="back-kz">
                {sign.nameKz}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('nameRu')}</dt>
              <dd className="mt-0.5 text-base font-semibold leading-snug text-slate-900" lang="ru" data-testid="back-ru">
                {sign.nameRu}
              </dd>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('category')}</dt>
                <dd className="mt-0.5 text-sm text-slate-700">{categoryName(sign.category, state.lang)}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('sizeLabel')}</dt>
                <dd className="mt-0.5 text-sm text-slate-700">{sign.size}</dd>
              </div>
            </div>
            {p && p.reviews > 0 && (
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                <span>✓ {p.correct}</span>
                <span>✗ {p.wrong}</span>
                {p.due && p.due > Date.now() && (
                  <span>
                    {tr('nextReview')}: {formatInterval(p.due - Date.now(), state.lang)}
                  </span>
                )}
              </div>
            )}
          </dl>
          <div className="mt-4 border-t border-slate-100 pt-3" onClick={(e) => e.stopPropagation()}>
            <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-brand-700">{tr('meaning')}</div>
            <Explanation sign={sign} compact />
            <p className="mt-3 flex items-center gap-1 text-[11px] text-slate-400">
              <Info size={12} /> {tr('explainSource')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
