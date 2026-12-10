import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowRight, CircleCheck, CircleX, Timer, X } from 'lucide-react';
import { SIGN_BY_ID } from '../data/catalog';
import { useStore } from '../state/store';
import { DEFAULT_QUIZ, useSession } from '../state/session';
import { fingerprint, generateQuiz, isCorrect } from '../lib/quiz';
import { uid } from '../lib/random';
import { formatDuration } from '../lib/stats';
import { navigate, type Route } from '../router';
import type { QuizMistake, QuizQuestion, QuizSettings, Sign } from '../types';
import { Button, Card, ConfirmDialog, ProgressBar, categoryName, useT } from './ui';
import { SignImage } from './SignImage';
import { QUESTION_KEY } from '../i18n';

function settingsFromRoute(route: Route, pending: QuizSettings | null, favorites: string[]): QuizSettings {
  const scope = route.query.get('scope');
  if (scope === 'favorites') return { count: 'all', mode: 'mixed', scope: 'custom', customIds: favorites };
  const ids = route.query.get('ids');
  if (ids) return { count: 'all', mode: 'mixed', scope: 'custom', customIds: ids.split(',') };
  if (route.query.get('quick')) return DEFAULT_QUIZ;
  return pending ?? DEFAULT_QUIZ;
}

export function QuizMode({ route }: { route: Route }) {
  const { state, dispatch } = useStore();
  const { pendingSettings, setLastResult } = useSession();
  const tr = useT();

  const [settings] = useState(() => settingsFromRoute(route, pendingSettings, state.favorites));
  const [questions] = useState<QuizQuestion[]>(() => generateQuiz(settings, state.progress, state.lastQuizFingerprint));
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState<QuizMistake[]>([]);
  const [correctCount, setCorrectCount] = useState(0);
  const [startedAt] = useState(() => Date.now());
  const [now, setNow] = useState(Date.now());
  const [confirmQuit, setConfirmQuit] = useState(false);

  useEffect(() => {
    if (questions.length) dispatch({ type: 'setFingerprint', fp: fingerprint(questions) });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const q = questions[index];
  const right = q ? SIGN_BY_ID.get(q.signId)! : undefined;
  const answered = chosen !== null;
  const wasCorrect = q && chosen ? isCorrect(q, chosen) : false;

  const choose = useCallback(
    (optionId: string) => {
      if (!q || chosen !== null) return;
      setChosen(optionId);
      const ok = isCorrect(q, optionId);
      dispatch({ type: 'grade', signId: q.signId, grade: ok ? 'know' : 'dontknow', source: 'quiz' });
      if (ok) setCorrectCount((c) => c + 1);
      else setMistakes((m) => [...m, { signId: q.signId, type: q.type, chosenId: optionId }]);
    },
    [q, chosen, dispatch],
  );

  const nextQ = useCallback(() => {
    if (!answered) return;
    if (index + 1 < questions.length) {
      setIndex((i) => i + 1);
      setChosen(null);
      return;
    }
    const result = {
      id: uid(),
      startedAt,
      finishedAt: Date.now(),
      settings,
      total: questions.length,
      correct: correctCount,
      mistakes,
      signIds: questions.map((x) => x.signId),
    };
    dispatch({ type: 'finishQuiz', result });
    setLastResult(result);
    navigate('/results');
  }, [answered, index, questions, startedAt, settings, correctCount, mistakes, dispatch, setLastResult]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (confirmQuit) return;
      if (!answered && q && ['1', '2', '3', '4'].includes(e.key)) {
        const opt = q.options[Number(e.key) - 1];
        if (opt) choose(opt);
      } else if (answered && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight')) {
        e.preventDefault();
        nextQ();
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [answered, q, choose, nextQ, confirmQuit]);

  const optionText = useMemo(
    () => (s: Sign) => {
      if (!q) return null;
      if (q.type === 'image-kz') return <span lang="kk">{s.nameKz}</span>;
      if (q.type === 'image-ru') return <span lang="ru">{s.nameRu}</span>;
      const primary = state.lang === 'kz' ? s.nameKz : s.nameRu;
      const secondary = state.lang === 'kz' ? s.nameRu : s.nameKz;
      return (
        <span>
          <span className="block">{primary}</span>
          <span className="mt-0.5 block text-xs font-normal opacity-70">{secondary}</span>
        </span>
      );
    },
    [q, state.lang],
  );

  if (!q || !right) {
    return (
      <Card className="mx-auto max-w-xl p-8 text-center">
        <p className="text-slate-600">{tr('emptyPool')}</p>
        <Button className="mt-4" onClick={() => navigate('/quiz')}>
          {tr('quiz_title')}
        </Button>
      </Card>
    );
  }

  const stateClass = (id: string) => {
    if (!answered) return 'border-slate-200 bg-white hover:border-brand-400 hover:bg-brand-50/40';
    const correctOpt = isCorrect(q, id);
    if (correctOpt) return 'border-emerald-500 bg-emerald-50 ring-2 ring-emerald-200';
    if (id === chosen) return 'border-red-400 bg-red-50 ring-2 ring-red-100';
    return 'border-slate-200 bg-white opacity-60';
  };

  const imageOptions = q.type === 'meaning-image';

  return (
    <div className="mx-auto max-w-3xl lg:max-w-5xl">
      {/* Шапка теста */}
      <div className="mb-3 flex items-center justify-between gap-4">
        <div className="text-sm text-slate-500">
          {tr('question')} <b className="text-slate-900" data-testid="quiz-pos">{index + 1}</b> / {questions.length}
          <span className="ml-3 hidden sm:inline">
            {tr('remaining')}: <span data-testid="quiz-remaining">{questions.length - index - (answered ? 1 : 0)}</span>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-sm tabular-nums text-slate-500">
            <Timer size={15} /> {formatDuration(now - startedAt)}
          </span>
          <button className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={tr('quit')} onClick={() => setConfirmQuit(true)}>
            <X size={18} />
          </button>
        </div>
      </div>
      <ProgressBar value={((index + (answered ? 1 : 0)) / questions.length) * 100} className="mb-4" />

      <Card className="p-5 sm:p-6" key={q.id}>
        <div className="grid animate-page gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-8">
          {/* Вопрос */}
          <div className="flex flex-col items-center justify-center">
            <h2 className="text-center text-lg font-semibold text-slate-900" data-testid="quiz-question" data-type={q.type}>
              {tr(QUESTION_KEY[q.type])}
            </h2>
            {imageOptions ? (
              <div className="mt-4 w-full max-w-lg rounded-2xl bg-slate-50 p-5 text-center" data-testid="quiz-prompt-text">
                <div className="text-lg font-semibold text-slate-900 lg:text-xl">{state.lang === 'kz' ? right.nameKz : right.nameRu}</div>
                <div className="mt-1 text-sm text-slate-500">{state.lang === 'kz' ? right.nameRu : right.nameKz}</div>
              </div>
            ) : (
              <div className="mt-4 flex justify-center">
                <SignImage id={right.id} className="h-[min(14rem,32dvh)] w-[min(14rem,32dvh)] min-h-32 min-w-32" label="?" />
              </div>
            )}
            <p className="mt-4 hidden text-xs text-slate-400 lg:block">{tr('quizKeys')}</p>
          </div>

          {/* Варианты и результат */}
          <div className="flex flex-col justify-center gap-3">
            <div className={`grid gap-2.5 ${imageOptions ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-1'}`} data-testid="quiz-options">
              {q.options.map((id, i) => {
                const s = SIGN_BY_ID.get(id)!;
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={answered}
                    onClick={() => choose(id)}
                    data-testid="quiz-option"
                    data-correct={isCorrect(q, id) && answered ? 'true' : undefined}
                    className={`relative flex items-center gap-3 rounded-xl border px-3 py-2.5 pr-9 text-left text-sm font-medium text-slate-800 transition-all ${stateClass(id)} ${imageOptions ? 'flex-col justify-center pr-3' : ''}`}
                  >
                    <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 text-xs font-bold text-slate-500 ${imageOptions ? 'self-start' : ''}`}>
                      {i + 1}
                    </span>
                    {imageOptions ? (
                      <SignImage id={id} className="h-[min(7.5rem,16dvh)] w-[min(7.5rem,16dvh)] min-h-20 min-w-20" label={`${i + 1}`} />
                    ) : (
                      <span className="flex-1">{optionText(s)}</span>
                    )}
                    {answered && isCorrect(q, id) && <CircleCheck size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-emerald-600" />}
                    {answered && id === chosen && !isCorrect(q, id) && <CircleX size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-red-500" />}
                  </button>
                );
              })}
            </div>

            {answered && (
              <div className={`animate-page rounded-xl p-3 ${wasCorrect ? 'bg-emerald-50' : 'bg-red-50'}`} data-testid="quiz-feedback">
                <div className="flex items-center justify-between gap-3">
                  <div className={`flex items-center gap-2 font-semibold ${wasCorrect ? 'text-emerald-700' : 'text-red-700'}`}>
                    {wasCorrect ? <CircleCheck size={18} /> : <CircleX size={18} />}
                    {wasCorrect ? tr('correct') : tr('incorrect')}
                  </div>
                  <Button variant="primary" onClick={nextQ} data-testid="btn-next-question" className="whitespace-nowrap py-2">
                    {index + 1 < questions.length ? tr('nextQuestion') : tr('finish')} <ArrowRight size={16} />
                  </Button>
                </div>
                {!wasCorrect && (
                  <div className="mt-2 flex items-start gap-3">
                    <SignImage id={right.id} className="h-12 w-12 shrink-0" />
                    <div className="min-w-0 text-sm">
                      <div className="text-[11px] uppercase tracking-wide text-slate-500">
                        {tr('correctAnswerIs')} · {tr('signNo')} {right.number}
                      </div>
                      <div className="font-semibold leading-snug text-slate-900" lang="kk">{right.nameKz}</div>
                      <div className="font-semibold leading-snug text-slate-900" lang="ru">{right.nameRu}</div>
                      <div className="text-xs text-slate-500">
                        {categoryName(right.category, state.lang)} · {tr('sizeLabel')}: {right.size}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Card>

      <ConfirmDialog open={confirmQuit} text={tr('quitConfirm')} onCancel={() => setConfirmQuit(false)} onConfirm={() => navigate('/quiz')} danger />
    </div>
  );
}
