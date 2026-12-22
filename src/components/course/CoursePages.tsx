import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight, CircleAlert, GraduationCap, Lightbulb, ListChecks, Play, RotateCcw, TriangleAlert } from 'lucide-react';
import { Button, Card, PageHeader, ProgressBar } from '../ui';
import { SignImage } from '../SignImage';
import { RoadScene } from './RoadScene';
import { QuizRunner, type QuizOutcome } from './QuizRunner';
import { Breadcrumbs, RefCard, Section, StatusBadge, Unverified, useC } from './common';
import { LESSON_BY_ID, MODULES, MODULE_BY_ID, moduleOfLesson, nextLesson, prevLesson } from '../../course';
import { EXAM_PASS_RATIO, PASS_RATIO, lessonStatus, moduleStats, overallStats, shuffle } from '../../course/progress';
import { SIGNS } from '../../data/catalog';
import { navigate, type Route } from '../../router';
import { useStore } from '../../state/store';
import type { CourseModule } from '../../course/types';

function NotFound() {
  const { c } = useC();
  return (
    <Card className="p-6 text-center">
      <CircleAlert className="mx-auto text-amber-500" />
      <p className="mt-2 text-slate-700">{c('not_found')}</p>
      <Button className="mt-4" onClick={() => navigate('/course')}>
        {c('all_modules')}
      </Button>
    </Card>
  );
}

/** Кнопка «Продолжить с места остановки» */
export function ContinueCourse({ compact = false }: { compact?: boolean }) {
  const { state } = useStore();
  const { c, tl } = useC();
  const last = state.course?.last ? LESSON_BY_ID.get(state.course.last) : undefined;
  const target = last ?? MODULES[0].lessons[0];
  const m = moduleOfLesson(target.id)!;
  return (
    <Button variant="primary" onClick={() => navigate(`/course/lesson?id=${target.id}`)} data-testid="btn-continue-course" className={compact ? 'whitespace-nowrap' : 'w-full sm:w-auto'}>
      <Play size={16} /> {last ? c('continue_course') : c('start_course')}
      {!compact && <span className="hidden font-normal opacity-80 md:inline">· {c('module')} {m.n}: {tl(target.title)}</span>}
    </Button>
  );
}

export function ModuleCard({ m }: { m: CourseModule }) {
  const { state } = useStore();
  const { c, tl } = useC();
  const st = moduleStats(state.course, m);
  return (
    <a
      href={`#/course/module?id=${m.id}`}
      className="group flex flex-col rounded-2xl border border-slate-200/80 bg-white p-4 shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-md"
      data-testid="module-card"
      data-module={m.id}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white">{m.n}</span>
        <StatusBadge status={st.status} />
      </div>
      <h3 className="mt-3 font-bold leading-snug text-slate-900 group-hover:text-brand-800">{tl(m.title)}</h3>
      <p className="mt-1 line-clamp-3 text-sm text-slate-500">{tl(m.desc)}</p>
      <div className="flex-1" />
      <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
        <span>{c('lessons_n', { n: m.lessons.length })}</span>
        <span className="font-semibold text-slate-700" data-testid="module-percent">{st.percent}%</span>
      </div>
      <ProgressBar value={st.percent} className="mt-1.5" />
    </a>
  );
}

export function CourseHome() {
  const { state } = useStore();
  const { c } = useC();
  const all = overallStats(state.course, MODULES);
  return (
    <div>
      <PageHeader title={c('course_title')} subtitle={c('course_sub')} actions={<ContinueCourse compact />} />
      <Card className="mb-5 flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
        <div className="flex-1">
          <div className="flex justify-between text-sm">
            <span className="font-medium text-slate-700">{c('prog_lessons')}</span>
            <span className="font-semibold text-slate-900" data-testid="course-overall">
              {all.done} / {all.total} · {all.percent}%
            </span>
          </div>
          <ProgressBar value={all.percent} className="mt-2" />
        </div>
      </Card>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
        {MODULES.map((m) => (
          <ModuleCard key={m.id} m={m} />
        ))}
      </div>
    </div>
  );
}

export function ModulePage({ route }: { route: Route }) {
  const m = MODULE_BY_ID.get(route.query.get('id') ?? '');
  const { state } = useStore();
  const { c, tl } = useC();
  if (!m) return <NotFound />;
  const st = moduleStats(state.course, m);
  return (
    <div>
      <Breadcrumbs items={[{ label: c('course_title'), to: '/course' }, { label: `${c('module')} ${m.n}` }]} />
      <PageHeader
        title={`${m.n}. ${tl(m.title)}`}
        subtitle={tl(m.desc)}
        actions={
          <Button variant="primary" onClick={() => navigate(`/course/test?id=${m.id}`)} data-testid="btn-module-test">
            <ListChecks size={16} /> {c('module_test')}
          </Button>
        }
      />
      <Card className="mb-5 p-4">
        <div className="flex items-center justify-between gap-3 text-sm">
          <StatusBadge status={st.status} />
          <span className="font-semibold text-slate-800">
            {st.done} / {st.total} · {st.percent}%
          </span>
        </div>
        <ProgressBar value={st.percent} className="mt-2" />
      </Card>
      <ol className="space-y-2">
        {m.lessons.map((l, i) => {
          const s = lessonStatus(state.course, l);
          const best = state.course?.lessons[l.id]?.best;
          return (
            <li key={l.id}>
              <a
                href={`#/course/lesson?id=${l.id}`}
                className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-card transition-colors hover:border-brand-200 hover:bg-brand-50/30"
                data-testid="lesson-row"
              >
                <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${s === 'done' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                  {i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-slate-900">{tl(l.title)}</span>
                  <span className="block truncate text-xs text-slate-500">{tl(l.summary)}</span>
                </span>
                {best !== undefined && best > 0 && <span className="hidden text-xs text-slate-500 sm:inline">{Math.round(best * 100)}%</span>}
                <StatusBadge status={s} />
                <ChevronRight size={16} className="shrink-0 text-slate-300" />
              </a>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function LessonPage({ route }: { route: Route }) {
  const id = route.query.get('id') ?? '';
  const l = LESSON_BY_ID.get(id);
  const { state, dispatch } = useStore();
  const { c, tl, lang } = useC();
  const [quizKey, setQuizKey] = useState(0);
  const [lastOutcome, setLastOutcome] = useState<QuizOutcome | null>(null);

  useEffect(() => {
    if (l) dispatch({ type: 'courseOpen', lessonId: l.id });
  }, [l, dispatch]);

  if (!l) return <NotFound />;
  const m = moduleOfLesson(l.id)!;
  const idx = m.lessons.findIndex((x) => x.id === l.id);
  const next = nextLesson(l.id);
  const prev = prevLesson(l.id);
  const status = lessonStatus(state.course, l);
  const signs = l.signsCategory ? SIGNS.filter((s) => s.category === l.signsCategory) : [];

  const onFinish = (o: QuizOutcome) => {
    setLastOutcome(o);
    dispatch({
      type: 'courseFinish',
      result: { id: `${Date.now()}`, kind: 'lesson', ref: l.id, at: Date.now(), total: o.total, correct: o.correct, passed: o.correct / o.total >= PASS_RATIO, wrong: o.wrong },
    });
  };

  return (
    <div className="mx-auto max-w-3xl" data-testid="lesson" data-lesson={l.id}>
      <Breadcrumbs
        items={[
          { label: c('course_title'), to: '/course' },
          { label: `${c('module')} ${m.n}`, to: `/course/module?id=${m.id}` },
          { label: `${c('lesson')} ${idx + 1}` },
        ]}
      />
      <div className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-700">
          <span>
            {c('lesson')} {m.n}.{idx + 1}
          </span>
          <StatusBadge status={status} />
        </div>
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 xl:text-3xl">{tl(l.title)}</h1>
        <p className="mt-1 text-slate-500">{tl(l.summary)}</p>
      </div>

      <div className="space-y-4">
        {l.unverified && <Unverified text={l.unverified} />}

        <Section title={c('theory')} icon={<BookOpen size={18} className="text-brand-700" />} testId="sec-theory">
          <div className="space-y-3 text-[15px] leading-relaxed text-slate-700" lang={lang === 'kz' ? 'kk' : 'ru'}>
            {l.theory.map((p, i) => (
              <p key={i}>{tl(p)}</p>
            ))}
          </div>
        </Section>

        <Section title={c('official')} icon={<span className="text-brand-700">§</span>} testId="sec-official">
          <p className="mb-3 text-xs text-slate-500">{c('official_hint')}</p>
          <div className="space-y-2">
            {l.refs.map((r) => (
              <RefCard key={r} refId={r} />
            ))}
          </div>
        </Section>

        {l.examples.length > 0 && (
          <Section title={c('examples')} icon={<Lightbulb size={18} className="text-amber-500" />} testId="sec-examples">
            <ul className="space-y-2 text-sm text-slate-700">
              {l.examples.map((e, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
                  {tl(e)}
                </li>
              ))}
            </ul>
          </Section>
        )}

        {(l.scenes?.length || signs.length > 0) && (
          <Section title={c('schemes')} icon={<GraduationCap size={18} className="text-brand-700" />} testId="sec-schemes">
            {l.scenes && l.scenes.length > 0 && (
              <div className="grid gap-4 sm:grid-cols-2">
                {l.scenes.map((s, i) => (
                  <figure key={i}>
                    <RoadScene scene={s.scene} label={tl(s.caption)} />
                    <figcaption className="mt-2 text-sm text-slate-600">{tl(s.caption)}</figcaption>
                  </figure>
                ))}
              </div>
            )}
            {signs.length > 0 && (
              <div className={l.scenes?.length ? 'mt-4' : ''}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-700">
                    {c('signs_of_cat')} · {signs.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      dispatch({ type: 'setLearnPool', pool: l.signsCategory! });
                      navigate('/study');
                    }}
                    className="text-sm font-semibold text-brand-700 hover:underline"
                  >
                    {c('study_signs')} →
                  </button>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 md:grid-cols-8">
                  {signs.slice(0, 24).map((s) => (
                    <a key={s.id} href={`#/cards?cat=${s.category}`} title={`${s.number} ${lang === 'kz' ? s.nameKz : s.nameRu}`} className="rounded-lg bg-slate-50 p-1.5 hover:bg-brand-50">
                      <SignImage id={s.id} className="aspect-square w-full" />
                      <div className="mt-0.5 truncate text-center text-[10px] text-slate-500">{s.number}</div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </Section>
        )}

        <Section title={c('remember')} icon={<Lightbulb size={18} className="text-emerald-600" />} tone="green" testId="sec-remember">
          <ul className="space-y-1.5 text-sm text-slate-800">
            {l.remember.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-emerald-600">✔</span>
                {tl(r)}
              </li>
            ))}
          </ul>
        </Section>

        {l.mistakes.length > 0 && (
          <Section title={c('mistakes')} icon={<TriangleAlert size={18} className="text-rose-600" />} tone="red" testId="sec-mistakes">
            <ul className="space-y-1.5 text-sm text-slate-800">
              {l.mistakes.map((r, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-rose-500">✘</span>
                  {tl(r)}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title={c('practice')} icon={<ListChecks size={18} className="text-brand-700" />} tone="blue" testId="sec-quiz">
          <QuizRunner
            key={quizKey}
            questions={l.quiz}
            passRatio={PASS_RATIO}
            onFinish={onFinish}
            onRestart={() => {
              setLastOutcome(null);
              setQuizKey((k) => k + 1);
            }}
            extraActions={
              next && (
                <Button variant="primary" onClick={() => navigate(`/course/lesson?id=${next.id}`)}>
                  {c('next_lesson')} <ArrowRight size={16} />
                </Button>
              )
            }
          />
        </Section>
      </div>

      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          {prev && (
            <Button onClick={() => navigate(`/course/lesson?id=${prev.id}`)} data-testid="btn-prev-lesson">
              <ChevronLeft size={16} /> {c('prev_lesson')}
            </Button>
          )}
          {status === 'done' && !lastOutcome && (
            <Button
              variant="ghost"
              onClick={() => {
                dispatch({ type: 'courseResetLesson', lessonId: l.id });
                setQuizKey((k) => k + 1);
                window.scrollTo({ top: 0 });
              }}
              data-testid="btn-retake"
            >
              <RotateCcw size={16} /> {c('retake')}
            </Button>
          )}
        </div>
        {next ? (
          <Button variant="primary" onClick={() => navigate(`/course/lesson?id=${next.id}`)} data-testid="btn-next-lesson">
            {c('next_lesson')}: {tl(next.title)} <ChevronRight size={16} />
          </Button>
        ) : (
          <Button variant="primary" onClick={() => navigate('/exam')}>
            {c('exam_title')} <ChevronRight size={16} />
          </Button>
        )}
      </div>
    </div>
  );
}

export function ModuleTestPage({ route }: { route: Route }) {
  const m = MODULE_BY_ID.get(route.query.get('id') ?? '');
  const { dispatch } = useStore();
  const { c, tl } = useC();
  const [seed, setSeed] = useState(() => Date.now());
  const questions = useMemo(() => (m ? shuffle(m.lessons.flatMap((l) => l.quiz), seed) : []), [m, seed]);
  if (!m) return <NotFound />;
  const nextModule = MODULES.find((x) => x.n === m.n + 1);
  return (
    <div className="mx-auto max-w-3xl">
      <Breadcrumbs
        items={[
          { label: c('course_title'), to: '/course' },
          { label: `${c('module')} ${m.n}`, to: `/course/module?id=${m.id}` },
          { label: c('module_test') },
        ]}
      />
      <PageHeader title={`${c('module_test')}: ${tl(m.title)}`} subtitle={c('questions_n', { n: questions.length })} />
      <Card className="p-4 sm:p-6">
        <QuizRunner
          key={seed}
          questions={questions}
          passRatio={EXAM_PASS_RATIO}
          onFinish={(o) =>
            dispatch({
              type: 'courseFinish',
              result: { id: `${Date.now()}`, kind: 'module', ref: m.id, at: Date.now(), total: o.total, correct: o.correct, passed: o.correct / o.total >= EXAM_PASS_RATIO, wrong: o.wrong },
            })
          }
          onRestart={() => setSeed(Date.now())}
          extraActions={
            nextModule && (
              <Button variant="primary" onClick={() => navigate(`/course/module?id=${nextModule.id}`)}>
                {c('module')} {nextModule.n} <ArrowRight size={16} />
              </Button>
            )
          }
        />
      </Card>
    </div>
  );
}
