import { CircleCheck, Clock, Flame, GraduationCap, Layers, Play, Target, Trophy } from 'lucide-react';
import { useStore } from '../state/store';
import { byCategory, overview, formatDuration } from '../lib/stats';
import { CATEGORIES, SIGNS } from '../data/catalog';
import { navigate } from '../router';
import { Button, Card, ProgressBar, ProgressRing, categoryName, useT } from './ui';
import { SignImage } from './SignImage';
import { HomeCourseCard } from './course/OtherPages';
import type { ReactNode } from 'react';

function Stat({ icon, label, value, testId, tone = 'text-brand-700 bg-brand-50', className = '' }: { icon: ReactNode; label: string; value: ReactNode; testId?: string; tone?: string; className?: string }) {
  return (
    <Card className={`p-4 sm:p-5 ${className}`}>
      <div className={`mb-3 inline-flex h-9 w-9 items-center justify-center rounded-lg ${tone}`}>{icon}</div>
      <div className="text-2xl font-bold tracking-tight text-slate-900" data-testid={testId}>
        {value}
      </div>
      <div className="mt-0.5 text-xs font-medium text-slate-500">{label}</div>
    </Card>
  );
}

export function Dashboard() {
  const { state } = useStore();
  const tr = useT();
  const o = overview(state);
  const cats = byCategory(state);

  return (
    <div className="space-y-6">
      <HomeCourseCard />
      <Card className="overflow-hidden">
        <div className="grid gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-brand-700">QAZ PDD</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">{tr('welcomeTitle')}</h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-500">{tr('welcomeSub', { n: SIGNS.length })}</p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button variant="primary" onClick={() => navigate('/study')} data-testid="btn-continue">
                <GraduationCap size={18} /> {tr('continueLearning')}
              </Button>
              <Button onClick={() => navigate('/flash')} data-testid="btn-flash">
                <Layers size={18} /> {tr('nav_flash')}
              </Button>
              <Button onClick={() => navigate('/quiz/run?quick=1')} data-testid="btn-random-test">
                <Play size={18} /> {tr('startRandomTest')}
              </Button>
            </div>
            {o.due > 0 && (
              <p className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800">
                <Clock size={14} /> {tr('dueNow')}: {o.due}
              </p>
            )}
          </div>
          <div className="flex justify-center">
            <ProgressRing value={o.percent} size={176} label={tr('progress')} />
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <Stat icon={<Layers size={18} />} label={tr('totalSigns')} value={o.total} testId="stat-total" />
        <Stat icon={<CircleCheck size={18} />} label={tr('learned')} value={o.learned} testId="stat-learned" tone="text-emerald-700 bg-emerald-50" />
        <Stat icon={<Target size={18} />} label={tr('notLearned')} value={o.notLearned} testId="stat-unlearned" tone="text-slate-600 bg-slate-100" />
        <Stat icon={<Trophy size={18} />} label={tr('correctAnswers')} value={state.totalCorrect} testId="stat-correct" tone="text-teal-700 bg-teal-50" />
        <Stat icon={<Flame size={18} />} label={tr('currentStreak')} value={state.currentStreak} testId="stat-streak" tone="text-orange-600 bg-orange-50" className="col-span-2 lg:col-span-1" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] [&>*]:min-w-0">
        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 font-semibold text-slate-900">{tr('categories')}</h2>
          <ul className="space-y-2">
            {CATEGORIES.map((c) => {
              const s = cats.find((x) => x.id === c.id)!;
              const first = SIGNS.find((x) => x.category === c.id)!;
              return (
                <li key={c.id}>
                  <a href={`#/cards?cat=${c.id}`} className="flex items-center gap-3 rounded-xl p-2 transition-colors hover:bg-slate-50">
                    <SignImage id={first.id} className="h-10 w-10 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="min-w-0 truncate text-sm font-medium text-slate-800">{categoryName(c.id, state.lang)}</span>
                        <span className="shrink-0 text-xs text-slate-500">
                          {s.learned}/{s.total}
                        </span>
                      </div>
                      <ProgressBar value={s.percent} className="mt-1.5" />
                    </div>
                  </a>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="p-5 sm:p-6">
          <h2 className="mb-4 font-semibold text-slate-900">{tr('recentTests')}</h2>
          {state.quizHistory.length === 0 ? (
            <p className="text-sm text-slate-500">{tr('noTestsYet')}</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {state.quizHistory.slice(0, 6).map((r) => {
                const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
                return (
                  <li key={r.id} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="text-slate-600">{new Date(r.finishedAt).toLocaleString(state.lang === 'kz' ? 'kk-KZ' : 'ru-RU', { dateStyle: 'short', timeStyle: 'short' })}</span>
                    <span className="flex items-center gap-3">
                      <span className="text-xs text-slate-400">{formatDuration(r.finishedAt - r.startedAt)}</span>
                      <span className={`font-semibold ${pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                        {r.correct}/{r.total}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
