import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Info } from 'lucide-react';
import { CATEGORIES, SIGNS, SIGN_BY_ID } from '../data/catalog';
import { useStore } from '../state/store';
import { levelOf, pickNextSign, applyGrade } from '../lib/srs';
import type { CategoryId, Grade } from '../types';
import { Button, Card, LevelBadge, PageHeader, categoryName, formatInterval, useT } from './ui';
import { SignImage } from './SignImage';

type Pool = 'all' | CategoryId;

export function StudyMode() {
  const { state, dispatch } = useStore();
  const tr = useT();
  const [pool, setPool] = useState<Pool>('all');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const [session, setSession] = useState({ know: 0, repeat: 0, dontknow: 0 });
  const [lastInfo, setLastInfo] = useState<string | null>(null);

  const signs = useMemo(() => (pool === 'all' ? SIGNS : SIGNS.filter((s) => s.category === pool)), [pool]);

  const next = useCallback(
    (rec: string[]) => {
      const s = pickNextSign(signs, state.progress, rec);
      setCurrentId(s?.id ?? null);
      setRevealed(false);
    },
    [signs, state.progress],
  );

  // при смене набора — новый знак
  useEffect(() => {
    next(recent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pool]);

  const sign = currentId ? SIGN_BY_ID.get(currentId) : undefined;

  const grade = useCallback(
    (g: Grade) => {
      if (!sign) return;
      const after = applyGrade(state.progress[sign.id], g);
      dispatch({ type: 'grade', signId: sign.id, grade: g, source: 'study' });
      setSession((s) => ({ ...s, [g]: s[g] + 1 }));
      setLastInfo(`${sign.number}: ${tr('nextReview')} — ${formatInterval(after.interval, state.lang)}`);
      const rec = [...recent, sign.id].slice(-10);
      setRecent(rec);
      // выбираем следующий с учётом только что обновлённого прогресса
      const s2 = pickNextSign(signs, { ...state.progress, [sign.id]: after }, rec);
      setCurrentId(s2?.id ?? null);
      setRevealed(false);
    },
    [sign, state.progress, state.lang, dispatch, recent, signs, tr],
  );

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === 'SELECT') return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) {
        e.preventDefault();
        setRevealed(true);
      } else if (revealed) {
        if (e.key === '1') grade('know');
        if (e.key === '2') grade('repeat');
        if (e.key === '3') grade('dontknow');
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [revealed, grade]);

  const total = session.know + session.repeat + session.dontknow;

  return (
    <div>
      <PageHeader
        title={tr('study_title')}
        subtitle={tr('study_hint')}
        actions={
          <select
            value={pool}
            onChange={(e) => setPool(e.target.value as Pool)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500"
            aria-label={tr('studyPool')}
            data-testid="study-pool"
          >
            <option value="all">{tr('allCategories')}</option>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {categoryName(c.id, state.lang)}
              </option>
            ))}
          </select>
        }
      />

      {sign && (
        <Card className="mx-auto max-w-xl overflow-hidden lg:max-w-5xl" key={sign.id}>
          <div className="grid animate-page lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            {/* Знак */}
            <div className="flex flex-col p-5 sm:p-6 lg:border-r lg:border-slate-100">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-sm font-bold text-slate-700">{sign.number}</span>
                <LevelBadge level={levelOf(state.progress[sign.id])} />
              </div>
              <div className="flex flex-1 items-center justify-center py-5">
                <SignImage id={sign.id} className="h-[min(15rem,38dvh)] w-[min(15rem,38dvh)] min-h-36 min-w-36" />
              </div>
            </div>

            {/* Ответ и оценка */}
            <div className="flex flex-col justify-center gap-4 border-t border-slate-100 p-5 sm:p-6 lg:border-t-0">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>
                  {tr('sessionCount')}: <b className="text-slate-800" data-testid="study-count">{total}</b>
                </span>
                <span className="flex gap-3">
                  <span className="text-emerald-600">✓ {session.know}</span>
                  <span className="text-amber-600">↻ {session.repeat}</span>
                  <span className="text-red-600">✗ {session.dontknow}</span>
                </span>
              </div>

              {!revealed ? (
                <div className="flex flex-col gap-3 lg:py-6">
                  <p className="hidden text-center text-sm text-slate-500 lg:block">{tr('study_hint')}</p>
                  <Button variant="primary" className="w-full py-3" onClick={() => setRevealed(true)} data-testid="btn-reveal">
                    <Eye size={18} /> {tr('showAnswer')}
                  </Button>
                </div>
              ) : (
                <div className="animate-page space-y-4" data-testid="study-answer">
                  <div className="space-y-3 rounded-2xl bg-slate-50 p-4">
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('nameKz')}</div>
                      <div className="text-lg font-semibold leading-snug text-slate-900" lang="kk">
                        {sign.nameKz}
                      </div>
                    </div>
                    <div>
                      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">{tr('nameRu')}</div>
                      <div className="text-lg font-semibold leading-snug text-slate-900" lang="ru">
                        {sign.nameRu}
                      </div>
                    </div>
                    <div className="text-xs text-slate-500">
                      {categoryName(sign.category, state.lang)} · {tr('sizeLabel')}: {sign.size}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Button variant="success" onClick={() => grade('know')} data-testid="btn-know" className="px-2">
                      {tr('know')} <kbd className="hidden text-[10px] opacity-70 sm:inline">1</kbd>
                    </Button>
                    <Button variant="warning" onClick={() => grade('repeat')} data-testid="btn-repeat" className="px-2">
                      {tr('needRepeat')} <kbd className="hidden text-[10px] opacity-70 sm:inline">2</kbd>
                    </Button>
                    <Button variant="danger" onClick={() => grade('dontknow')} data-testid="btn-dontknow" className="px-2">
                      {tr('dontKnow')} <kbd className="hidden text-[10px] opacity-70 sm:inline">3</kbd>
                    </Button>
                  </div>
                </div>
              )}

              <div className="space-y-1 text-center text-xs text-slate-400">
                {lastInfo && (
                  <p className="flex items-center justify-center gap-1.5 text-slate-500" data-testid="study-last">
                    <Info size={13} /> {lastInfo}
                  </p>
                )}
                <p className="hidden lg:block">{tr('studyKeys')}</p>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
