/**
 * Интервальное повторение.
 *  - «Не знаю» / ошибка в тесте  → повторить через 5 минут, серия сбрасывается;
 *  - «Нужно повторить»            → повторить завтра (1 день);
 *  - «Знаю» / верный ответ        → 3 дня, далее интервал растёт ×2.5 с каждым успехом подряд (до 90 дней).
 */
import type { Grade, Level, Sign, SignProgress } from '../types';
import { weightedPick } from './random';

export const MIN = 60_000;
export const DAY = 86_400_000;
const MAX_INTERVAL = 90 * DAY;

export function emptyProgress(): SignProgress {
  return {
    correct: 0,
    wrong: 0,
    reviews: 0,
    firstStudied: null,
    lastReviewed: null,
    due: null,
    interval: 0,
    streak: 0,
    lastResult: null,
  };
}

export function applyGrade(prev: SignProgress | undefined, grade: Grade, now = Date.now()): SignProgress {
  const p = { ...(prev ?? emptyProgress()) };
  p.reviews += 1;
  p.firstStudied ??= now;
  p.lastReviewed = now;
  p.lastResult = grade;
  if (grade === 'dontknow') {
    p.wrong += 1;
    p.streak = 0;
    p.interval = 5 * MIN;
  } else if (grade === 'repeat') {
    p.streak = 0;
    p.interval = DAY;
  } else {
    p.correct += 1;
    p.streak += 1;
    p.interval = p.streak <= 1 ? 3 * DAY : Math.min(MAX_INTERVAL, Math.round(Math.max(p.interval, 3 * DAY) * 2.5));
  }
  p.due = now + p.interval;
  return p;
}

/** Уровень знания */
export function levelOf(p: SignProgress | undefined): Level {
  if (!p || p.reviews === 0) return 'new';
  const errorRate = p.wrong / Math.max(1, p.correct + p.wrong);
  if (p.lastResult === 'dontknow' || p.lastResult === 'repeat' || (p.wrong >= 3 && errorRate > 0.5)) return 'review';
  if (p.streak >= 3) return 'mastered';
  if (p.streak >= 1) return 'familiar';
  return 'learning';
}

/** Знак считается изученным на уровнях «Знаком» и «Хорошо усвоен» */
export function isLearned(p: SignProgress | undefined): boolean {
  const l = levelOf(p);
  return l === 'familiar' || l === 'mastered';
}

export function isDue(p: SignProgress | undefined, now = Date.now()): boolean {
  return !!p && p.due !== null && p.due <= now;
}

/** Вес знака при выборе следующей карточки: ошибочные и просроченные — чаще */
export function studyWeight(p: SignProgress | undefined, now = Date.now()): number {
  const level = levelOf(p);
  const due = isDue(p, now);
  switch (level) {
    case 'review':
      return due ? 12 : 4;
    case 'learning':
      return due ? 8 : 3;
    case 'new':
      return 2.5;
    case 'familiar':
      return due ? 6 : 0.4;
    case 'mastered':
      return due ? 4 : 0.1;
  }
}

/** Следующий знак для режима обучения (не повторяя недавно показанные) */
export function pickNextSign(
  pool: Sign[],
  progress: Record<string, SignProgress>,
  recent: string[],
  now = Date.now(),
): Sign | undefined {
  if (pool.length === 0) return undefined;
  const avoid = new Set(recent.slice(-Math.min(5, pool.length - 1)));
  const candidates = pool.filter((s) => !avoid.has(s.id));
  return weightedPick(candidates.length ? candidates : pool, (s) => studyWeight(progress[s.id], now));
}
