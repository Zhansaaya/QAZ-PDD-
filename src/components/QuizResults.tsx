import { GraduationCap, Play, RotateCcw } from 'lucide-react';
import { SIGN_BY_ID } from '../data/catalog';
import { useSession } from '../state/session';
import { useStore } from '../state/store';
import { formatDuration } from '../lib/stats';
import { navigate } from '../router';
import { Button, Card, PageHeader, ProgressRing, useT } from './ui';
import { SignImage } from './SignImage';
import { TYPE_KEY } from '../i18n';

export function QuizResults() {
  const { lastResult: r } = useSession();
  const { state } = useStore();
  const tr = useT();

  if (!r) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-slate-600">{tr('noTestsYet')}</p>
        <Button className="mt-4" variant="primary" onClick={() => navigate('/quiz')}>
          <Play size={18} /> {tr('quiz_title')}
        </Button>
      </Card>
    );
  }
  const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
  const wrong = r.total - r.correct;
  const toRepeat = [...new Set(r.mistakes.map((m) => m.signId))];
  const nm = (id: string) => {
    const s = SIGN_BY_ID.get(id)!;
    return state.lang === 'kz' ? s.nameKz : s.nameRu;
  };

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={tr('results')} />
      <Card className="p-6 sm:p-8">
        <div className="grid items-center gap-6 sm:grid-cols-[auto_1fr]">
          <div className="flex justify-center">
            <ProgressRing value={pct} size={150} />
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-emerald-50 p-3">
              <div className="text-2xl font-bold text-emerald-700" data-testid="res-correct">{r.correct}</div>
              <div className="text-xs text-emerald-800">{tr('correctAnswers')}</div>
            </div>
            <div className="rounded-xl bg-red-50 p-3">
              <div className="text-2xl font-bold text-red-600" data-testid="res-wrong">{wrong}</div>
              <div className="text-xs text-red-800">{tr('errors')}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-2xl font-bold tabular-nums text-slate-800" data-testid="res-time">{formatDuration(r.finishedAt - r.startedAt)}</div>
              <div className="text-xs text-slate-600">{tr('time')}</div>
            </div>
          </div>
        </div>
        <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-6">
          <Button variant="primary" onClick={() => navigate(`/quiz/run?quick=1&t=${Date.now()}`)} data-testid="btn-new-test">
            <Play size={18} /> {tr('newRandomTest')}
          </Button>
          <Button onClick={() => navigate(`/quiz/run?ids=${encodeURIComponent(toRepeat.join(','))}&t=${Date.now()}`)} disabled={toRepeat.length === 0} data-testid="btn-repeat-mistakes">
            <RotateCcw size={18} /> {tr('repeatMistakes')}
          </Button>
          <Button onClick={() => navigate('/study')}>
            <GraduationCap size={18} /> {tr('backToStudy')}
          </Button>
        </div>
      </Card>

      {r.mistakes.length === 0 ? (
        <Card className="mt-6 p-6 text-center font-medium text-emerald-700">{tr('perfect')}</Card>
      ) : (
        <>
          <h2 className="mb-3 mt-8 font-semibold text-slate-900">{tr('mistakesList')}</h2>
          <div className="space-y-3" data-testid="mistakes-list">
            {r.mistakes.map((m, i) => {
              const s = SIGN_BY_ID.get(m.signId)!;
              return (
                <Card key={i} className="flex items-center gap-4 p-4">
                  <SignImage id={s.id} className="h-16 w-16 shrink-0" />
                  <div className="min-w-0 flex-1 text-sm">
                    <div className="text-xs text-slate-400">
                      {s.number} · {tr(TYPE_KEY[m.type])}
                    </div>
                    <div className="font-semibold text-slate-900" lang="kk">{s.nameKz}</div>
                    <div className="font-semibold text-slate-900" lang="ru">{s.nameRu}</div>
                    <div className="mt-1 text-xs text-red-600">
                      {tr('yourAnswer')}: {SIGN_BY_ID.get(m.chosenId)?.number} — {nm(m.chosenId)}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <h2 className="mb-3 mt-8 font-semibold text-slate-900">{tr('toRepeat')}</h2>
          <div className="flex flex-wrap gap-2">
            {toRepeat.map((id) => (
              <a key={id} href={`#/cards?cat=${SIGN_BY_ID.get(id)!.category}`} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm hover:border-brand-300">
                <SignImage id={id} className="h-8 w-8" />
                <span className="font-medium">{SIGN_BY_ID.get(id)!.number}</span>
              </a>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
