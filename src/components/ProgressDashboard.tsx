import { useState } from 'react';
import { CATEGORIES } from '../data/catalog';
import { useStore } from '../state/store';
import { byCategory, formatDuration, hardest, overview, periodStats, strongest } from '../lib/stats';
import { LEVEL_LABEL, TYPE_KEY } from '../i18n';
import type { Level } from '../types';
import { Card, LevelDot, PageHeader, ProgressBar, ProgressRing, Segmented, categoryName, useT } from './ui';
import { SignImage } from './SignImage';
import { CourseProgress } from './course/OtherPages';
import { ct } from '../course/strings';

const LEVEL_ORDER: Level[] = ['new', 'learning', 'familiar', 'mastered', 'review'];

export function ProgressDashboard() {
  const { state } = useStore();
  const tr = useT();
  const [period, setPeriod] = useState<7 | 30>(7);
  const o = overview(state);
  const cats = byCategory(state);
  const hard = hardest(state);
  const strong = strongest(state);
  const ps = periodStats(state, period);
  const maxA = Math.max(1, ...ps.series.map((x) => x.answers));
  const locale = state.lang === 'kz' ? 'kk-KZ' : 'ru-RU';

  return (
    <div className="space-y-6">
      <PageHeader title={tr('nav_progress')} />
      <CourseProgress />
      <h2 className="pt-2 text-lg font-bold text-slate-900">{ct(state.lang, 'prog_signs')}</h2>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-slate-900">{tr('overall')}</h2>
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <ProgressRing value={o.percent} size={150} label={`${o.learned}/${o.total}`} />
            <ul className="w-full space-y-2.5" data-testid="levels">
              {LEVEL_ORDER.map((l) => (
                <li key={l} className="flex items-center gap-2 text-sm">
                  <LevelDot level={l} />
                  <span className="flex-1 text-slate-600">{LEVEL_LABEL[l][state.lang]}</span>
                  <b className="tabular-nums text-slate-900">{o.levels[l]}</b>
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-lg font-bold text-slate-900">{state.totalCorrect}</div>
              <div className="text-[11px] text-slate-500">{tr('correctAnswers')}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-lg font-bold text-slate-900">{state.currentStreak}</div>
              <div className="text-[11px] text-slate-500">{tr('currentStreak')}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3">
              <div className="text-lg font-bold text-slate-900">{state.bestStreak}</div>
              <div className="text-[11px] text-slate-500">{tr('bestStreak')}</div>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="font-semibold text-slate-900">{period === 7 ? tr('week') : tr('month')}</h2>
            <Segmented<7 | 30>
              value={period}
              onChange={setPeriod}
              options={[
                { value: 7, label: tr('week') },
                { value: 30, label: tr('month') },
              ]}
            />
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" data-testid="period-stats">
            {[
              [tr('answers'), ps.answers],
              [tr('accuracy'), ps.answers ? `${Math.round((ps.correct / ps.answers) * 100)}%` : '—'],
              [tr('tests'), ps.tests],
              [tr('activeDays'), ps.activeDays],
            ].map(([k, v]) => (
              <div key={String(k)} className="rounded-xl bg-slate-50 p-3">
                <div className="text-lg font-bold text-slate-900">{v}</div>
                <div className="text-[11px] text-slate-500">{k}</div>
              </div>
            ))}
          </div>
          <div className="mt-5 flex h-28 items-end gap-[3px]">
            {ps.series.map((d) => (
              <div key={d.key} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.key}: ${d.correct}/${d.answers}`}>
                <div className="flex w-full flex-col justify-end rounded-t bg-brand-100" style={{ height: `${Math.max(d.answers ? 4 : 0, (d.answers / maxA) * 100)}%` }}>
                  <div className="w-full rounded-t bg-brand-600" style={{ height: `${d.answers ? (d.correct / d.answers) * 100 : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[10px] text-slate-400">
            <span>{new Date(ps.series[0].key).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</span>
            <span>{new Date(ps.series[ps.series.length - 1].key).toLocaleDateString(locale, { day: 'numeric', month: 'short' })}</span>
          </div>
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-semibold text-slate-900">{tr('byCategory')}</h2>
        <div className="grid gap-x-8 gap-y-4 md:grid-cols-2">
          {CATEGORIES.map((c) => {
            const s = cats.find((x) => x.id === c.id)!;
            return (
              <a key={c.id} href={`#/cards?cat=${c.id}`} className="block rounded-lg p-1 hover:bg-slate-50">
                <div className="mb-1.5 flex justify-between text-sm">
                  <span className="font-medium text-slate-700">{categoryName(c.id, state.lang)}</span>
                  <span className="tabular-nums text-slate-500">
                    {s.learned}/{s.total} · {s.percent}%
                  </span>
                </div>
                <ProgressBar value={s.percent} />
              </a>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 [&>*]:min-w-0">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-slate-900">{tr('hardest')}</h2>
          {hard.length === 0 ? (
            <p className="text-sm text-slate-500">{tr('noData')}</p>
          ) : (
            <ul className="space-y-2" data-testid="hardest">
              {hard.map(({ sign, wrong, correct }) => (
                <li key={sign.id} className="flex items-center gap-3">
                  <SignImage id={sign.id} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <b>{sign.number}</b> {state.lang === 'kz' ? sign.nameKz : sign.nameRu}
                  </span>
                  <span className="shrink-0 text-xs text-red-600">
                    ✗{wrong} / ✓{correct}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-semibold text-slate-900">{tr('strongest')}</h2>
          {strong.length === 0 ? (
            <p className="text-sm text-slate-500">{tr('noData')}</p>
          ) : (
            <ul className="space-y-2">
              {strong.map(({ sign, streak }) => (
                <li key={sign.id} className="flex items-center gap-3">
                  <SignImage id={sign.id} className="h-10 w-10 shrink-0" />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    <b>{sign.number}</b> {state.lang === 'kz' ? sign.nameKz : sign.nameRu}
                  </span>
                  <span className="shrink-0 text-xs text-emerald-600">×{streak}</span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <Card className="p-6">
        <h2 className="mb-4 font-semibold text-slate-900">{tr('testHistory')}</h2>
        {state.quizHistory.length === 0 ? (
          <p className="text-sm text-slate-500">{tr('noTestsYet')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="history-table">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-slate-400">
                  <th className="pb-2 font-medium">{tr('date')}</th>
                  <th className="pb-2 font-medium">{tr('quizType')}</th>
                  <th className="pb-2 font-medium">{tr('result')}</th>
                  <th className="pb-2 font-medium">{tr('time')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.quizHistory.slice(0, 50).map((r) => {
                  const pct = Math.round((r.correct / Math.max(1, r.total)) * 100);
                  return (
                    <tr key={r.id}>
                      <td className="py-2.5 text-slate-600">{new Date(r.finishedAt).toLocaleString(locale, { dateStyle: 'short', timeStyle: 'short' })}</td>
                      <td className="py-2.5 text-slate-600">{tr(TYPE_KEY[r.settings.mode])}</td>
                      <td className="py-2.5">
                        <span className={`font-semibold ${pct >= 80 ? 'text-emerald-600' : pct >= 50 ? 'text-amber-600' : 'text-red-600'}`}>
                          {r.correct}/{r.total}
                        </span>{' '}
                        <span className="text-xs text-slate-400">({pct}%)</span>
                      </td>
                      <td className="py-2.5 tabular-nums text-slate-500">{formatDuration(r.finishedAt - r.startedAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
