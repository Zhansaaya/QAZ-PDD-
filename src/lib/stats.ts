import { CATEGORIES, SIGNS } from '../data/catalog';
import type { AppState, CategoryId, Level, Sign } from '../types';
import { isDue, isLearned, levelOf } from './srs';

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export interface Overview {
  total: number;
  learned: number;
  notLearned: number;
  percent: number;
  due: number;
  levels: Record<Level, number>;
}

export function overview(state: AppState, signs: Sign[] = SIGNS): Overview {
  const levels: Record<Level, number> = { new: 0, learning: 0, familiar: 0, mastered: 0, review: 0 };
  let learned = 0;
  let due = 0;
  const now = Date.now();
  for (const s of signs) {
    const p = state.progress[s.id];
    levels[levelOf(p)]++;
    if (isLearned(p)) learned++;
    if (isDue(p, now)) due++;
  }
  const total = signs.length;
  return { total, learned, notLearned: total - learned, percent: total ? Math.round((learned / total) * 100) : 0, due, levels };
}

export function byCategory(state: AppState): { id: CategoryId; total: number; learned: number; percent: number }[] {
  return CATEGORIES.map((c) => {
    const o = overview(state, SIGNS.filter((s) => s.category === c.id));
    return { id: c.id, total: o.total, learned: o.learned, percent: o.percent };
  });
}

export function hardest(state: AppState, n = 8): { sign: Sign; wrong: number; correct: number }[] {
  return SIGNS.map((s) => ({ sign: s, wrong: state.progress[s.id]?.wrong ?? 0, correct: state.progress[s.id]?.correct ?? 0 }))
    .filter((x) => x.wrong > 0)
    .sort((a, b) => b.wrong / (b.wrong + b.correct) - a.wrong / (a.wrong + a.correct) || b.wrong - a.wrong)
    .slice(0, n);
}

export function strongest(state: AppState, n = 8): { sign: Sign; streak: number; correct: number }[] {
  return SIGNS.map((s) => ({ sign: s, streak: state.progress[s.id]?.streak ?? 0, correct: state.progress[s.id]?.correct ?? 0 }))
    .filter((x) => x.correct > 0 && x.streak > 0)
    .sort((a, b) => b.streak - a.streak || b.correct - a.correct)
    .slice(0, n);
}

export function periodStats(state: AppState, days: number) {
  const out = { answers: 0, correct: 0, studied: 0, tests: 0, activeDays: 0, series: [] as { key: string; answers: number; correct: number }[] };
  const now = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const k = dayKey(d.getTime());
    const s = state.daily[k];
    out.series.push({ key: k, answers: s?.answers ?? 0, correct: s?.correct ?? 0 });
    if (s) {
      out.answers += s.answers;
      out.correct += s.correct;
      out.studied += s.studied;
      out.tests += s.tests;
      if (s.answers + s.studied + s.tests > 0) out.activeDays++;
    }
  }
  return out;
}

export function formatDuration(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}
