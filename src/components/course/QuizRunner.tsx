/**
 * Универсальный тест курса: вопросы одного/нескольких ответов, ситуационные, с изображением.
 * mode='instant' — разбор сразу после каждого ответа (уроки, тесты модулей);
 * mode='exam' — ответы проверяются в конце (экзамен).
 */
import { useMemo, useState, type ReactNode } from 'react';
import { ArrowRight, Check, CircleCheck, CircleX, RotateCcw, Trophy } from 'lucide-react';
import { Button, ProgressBar } from '../ui';
import { SignImage } from '../SignImage';
import { RoadScene } from './RoadScene';
import { RefChips, useC } from './common';
import { isCorrect } from '../../course/progress';
import type { Question } from '../../course/types';
import { useStore } from '../../state/store';

export interface QuizOutcome {
  total: number;
  correct: number;
  wrong: string[];
  answers: Record<string, number[]>;
}

function kindLabel(q: Question): 'q_single' | 'q_multi' | 'q_situation' | 'q_image' {
  return q.kind === 'multi' ? 'q_multi' : q.kind === 'situation' ? 'q_situation' : q.kind === 'image' ? 'q_image' : 'q_single';
}

function QuestionMedia({ q }: { q: Question }) {
  const { tl } = useC();
  if (q.scene) return <div className="mx-auto w-full max-w-sm"><RoadScene scene={q.scene} label={tl(q.q)} /></div>;
  if (q.sign)
    return (
      <div className="mx-auto flex h-36 w-36 items-center justify-center rounded-2xl bg-slate-50 p-3 sm:h-40 sm:w-40">
        <SignImage id={q.sign} className="h-full w-full" />
      </div>
    );
  return null;
}

/** Блок разбора: правильно/неправильно, правильный ответ, пояснение, ссылки */
export function Feedback({ q, chosen }: { q: Question; chosen: number[] }) {
  const { c, tl } = useC();
  const ok = isCorrect(q, chosen);
  return (
    <div className={`mt-4 rounded-xl border p-4 ${ok ? 'border-emerald-200 bg-emerald-50' : 'border-rose-200 bg-rose-50'}`} data-testid="feedback" data-correct={ok}>
      <div className={`flex items-center gap-2 font-bold ${ok ? 'text-emerald-800' : 'text-rose-800'}`}>
        {ok ? <CircleCheck size={18} /> : <CircleX size={18} />} {ok ? c('correct') : c('wrong')}
      </div>
      {!ok && (
        <div className="mt-2 text-sm text-slate-800">
          <span className="font-semibold">{c('right_answer')}: </span>
          {q.correct.map((i) => tl(q.options[i])).join('; ')}
        </div>
      )}
      <div className="mt-2 text-sm text-slate-700">
        <span className="font-semibold">{c('explanation')}: </span>
        {tl(q.explain)}
      </div>
      <RefChips refs={q.refs} />
    </div>
  );
}

function Options({ q, chosen, setChosen, locked }: { q: Question; chosen: number[]; setChosen: (v: number[]) => void; locked: boolean }) {
  const { tl } = useC();
  const multi = q.kind === 'multi';
  return (
    <div className="mt-4 grid gap-2" role={multi ? 'group' : 'radiogroup'}>
      {q.options.map((o, i) => {
        const sel = chosen.includes(i);
        const right = q.correct.includes(i);
        let cls = 'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/40';
        if (sel) cls = 'border-brand-500 bg-brand-50 ring-1 ring-brand-500';
        if (locked && right) cls = 'border-emerald-400 bg-emerald-50 ring-1 ring-emerald-400';
        if (locked && sel && !right) cls = 'border-rose-400 bg-rose-50 ring-1 ring-rose-400';
        return (
          <button
            key={i}
            type="button"
            disabled={locked}
            role={multi ? 'checkbox' : 'radio'}
            aria-checked={sel}
            data-testid="option"
            onClick={() => setChosen(multi ? (sel ? chosen.filter((x) => x !== i) : [...chosen, i]) : [i])}
            className={`flex w-full items-start gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition-colors disabled:cursor-default ${cls}`}
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center border-2 ${multi ? 'rounded-md' : 'rounded-full'} ${sel ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300'}`}
            >
              {sel && <Check size={12} strokeWidth={3} />}
            </span>
            <span className="text-slate-800">{tl(o)}</span>
          </button>
        );
      })}
    </div>
  );
}

export function QuizRunner({
  questions,
  mode = 'instant',
  passRatio,
  onFinish,
  onRestart,
  extraActions,
}: {
  questions: Question[];
  mode?: 'instant' | 'exam';
  passRatio: number;
  onFinish: (o: QuizOutcome) => void;
  onRestart: () => void;
  extraActions?: ReactNode;
}) {
  const { c, tl } = useC();
  const { dispatch } = useStore();
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number[]>>({});
  const [chosen, setChosen] = useState<number[]>([]);
  const [checked, setChecked] = useState(false);
  const [outcome, setOutcome] = useState<QuizOutcome | null>(null);

  const q = questions[i];
  const answeredCount = Object.keys(answers).length;

  const finish = (all: Record<string, number[]>) => {
    const wrong = questions.filter((x) => !isCorrect(x, all[x.id] ?? [])).map((x) => x.id);
    if (mode === 'exam') questions.forEach((x) => dispatch({ type: 'courseAnswer', correct: isCorrect(x, all[x.id] ?? []) }));
    const o = { total: questions.length, correct: questions.length - wrong.length, wrong, answers: all };
    setOutcome(o);
    onFinish(o);
  };

  const check = () => {
    if (!chosen.length) return;
    const all = { ...answers, [q.id]: chosen };
    setAnswers(all);
    if (mode === 'instant') {
      setChecked(true);
      dispatch({ type: 'courseAnswer', correct: isCorrect(q, chosen) });
    } else if (i + 1 < questions.length) {
      setI(i + 1);
      setChosen(all[questions[i + 1].id] ?? []);
    } else {
      finish(all);
    }
  };

  const next = () => {
    if (i + 1 < questions.length) {
      setI(i + 1);
      setChosen([]);
      setChecked(false);
    } else finish(answers);
  };

  const ratio = outcome ? outcome.correct / Math.max(1, outcome.total) : 0;
  const wrongQs = useMemo(() => (outcome ? questions.filter((x) => outcome.wrong.includes(x.id)) : []), [outcome, questions]);

  if (!questions.length) return <p className="text-sm text-slate-500">{c('not_found')}</p>;

  if (outcome) {
    const passed = ratio >= passRatio;
    return (
      <div data-testid="quiz-result" data-passed={passed}>
        <div className={`rounded-2xl p-5 text-center ${passed ? 'bg-emerald-50' : 'bg-amber-50'}`}>
          <Trophy className={`mx-auto ${passed ? 'text-emerald-600' : 'text-amber-500'}`} size={32} />
          <div className="mt-2 text-lg font-bold text-slate-900">{passed ? c('passed') : c('failed')}</div>
          <div className="mt-1 text-3xl font-bold text-slate-900" data-testid="score">
            {outcome.correct} / {outcome.total}
          </div>
          <div className="text-sm text-slate-500">{Math.round(ratio * 100)}%</div>
          <p className="mt-2 text-xs text-slate-500">{c('pass_rule', { p: Math.round(passRatio * 100) })}</p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <Button onClick={onRestart} data-testid="btn-retry">
              <RotateCcw size={16} /> {c('try_again')}
            </Button>
            {extraActions}
          </div>
        </div>
        <h3 className="mb-2 mt-6 font-bold text-slate-900">{c('review_wrong')}</h3>
        {wrongQs.length === 0 ? (
          <p className="text-sm text-emerald-700">{c('no_wrong')}</p>
        ) : (
          <div className="space-y-4">
            {wrongQs.map((x) => (
              <div key={x.id} className="rounded-2xl border border-slate-200 bg-white p-4" data-testid="review-item">
                <div className="text-sm font-semibold text-slate-900">{tl(x.q)}</div>
                {(x.scene || x.sign) && (
                  <div className="mt-3">
                    <QuestionMedia q={x} />
                  </div>
                )}
                <div className="mt-2 text-sm text-slate-600">
                  <span className="font-semibold">{c('your_answer')}: </span>
                  {(outcome.answers[x.id] ?? []).map((k) => tl(x.options[k])).join('; ') || '—'}
                </div>
                <Feedback q={x} chosen={outcome.answers[x.id] ?? []} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div data-testid="quiz" data-question={q.id}>
      <div className="mb-3 flex items-center justify-between gap-3 text-xs font-medium text-slate-500">
        <span>{c('q_of', { i: i + 1, n: questions.length })}</span>
        <span className="rounded-full bg-slate-100 px-2 py-0.5">{c(kindLabel(q))}</span>
      </div>
      <ProgressBar value={((mode === 'exam' ? answeredCount : i + (checked ? 1 : 0)) / questions.length) * 100} />
      <h3 className="mt-4 text-base font-semibold leading-snug text-slate-900 sm:text-lg" data-testid="question-text">
        {tl(q.q)}
      </h3>
      {(q.scene || q.sign) && (
        <div className="mt-3">
          <QuestionMedia q={q} />
        </div>
      )}
      <Options q={q} chosen={chosen} setChosen={setChosen} locked={checked} />
      {checked && <Feedback q={q} chosen={chosen} />}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
        {mode === 'exam' ? (
          <div className="flex gap-2">
            <Button
              variant="ghost"
              disabled={i === 0}
              onClick={() => {
                setI(i - 1);
                setChosen(answers[questions[i - 1].id] ?? []);
              }}
            >
              {c('back')}
            </Button>
            <span className="self-center text-xs text-slate-500">{c('answered', { a: answeredCount, n: questions.length })}</span>
          </div>
        ) : (
          <span />
        )}
        {!checked ? (
          <Button variant="primary" disabled={!chosen.length} onClick={check} data-testid="btn-check">
            {mode === 'exam' ? (i + 1 < questions.length ? c('next') : c('finish')) : c('check')} <ArrowRight size={16} />
          </Button>
        ) : (
          <Button variant="primary" onClick={next} data-testid="btn-next">
            {i + 1 < questions.length ? c('next') : c('finish')} <ArrowRight size={16} />
          </Button>
        )}
      </div>
    </div>
  );
}
