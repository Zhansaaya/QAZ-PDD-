/** Расчёт прогресса курса — чистые функции без React */
import type { CourseState } from '../types';
import type { CourseModule, Lesson, Question } from './types';

/** Урок считается пройденным, если в тесте ≥ 2/3 правильных ответов (правило платформы) */
export const PASS_RATIO = 2 / 3;
/** Порог итогового теста модуля и общего экзамена (правило платформы, не официальная норма) */
export const EXAM_PASS_RATIO = 0.8;
export const EXAM_SIZE = 20;

export type Status = 'new' | 'progress' | 'done';

export function lessonStatus(c: CourseState | undefined, l: Lesson): Status {
  const p = c?.lessons[l.id];
  if (!p) return 'new';
  return p.done ? 'done' : 'progress';
}

export function moduleStats(c: CourseState | undefined, m: CourseModule) {
  const done = m.lessons.filter((l) => c?.lessons[l.id]?.done).length;
  const started = m.lessons.some((l) => c?.lessons[l.id]);
  const percent = Math.round((done / m.lessons.length) * 100);
  const status: Status = done === m.lessons.length ? 'done' : started ? 'progress' : 'new';
  const bestTest = Math.max(0, ...(c?.results ?? []).filter((r) => r.kind === 'module' && r.ref === m.id).map((r) => r.correct / r.total));
  return { done, total: m.lessons.length, percent, status, bestTest };
}

export function overallStats(c: CourseState | undefined, modules: CourseModule[]) {
  const total = modules.reduce((s, m) => s + m.lessons.length, 0);
  const done = modules.reduce((s, m) => s + m.lessons.filter((l) => c?.lessons[l.id]?.done).length, 0);
  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** Детерминированный генератор для повторяемого перемешивания */
function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

export function shuffle<T>(arr: T[], seed = Date.now()): T[] {
  const r = rng(seed);
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Экзамен: вопросы из всех модулей, равномерно */
export function pickExam(modules: CourseModule[], size = EXAM_SIZE, seed = Date.now()): Question[] {
  const per = modules.map((m, i) => shuffle(m.lessons.flatMap((l) => l.quiz), seed + i));
  const out: Question[] = [];
  for (let round = 0; out.length < size; round++) {
    let added = false;
    for (const list of shuffle(per, seed + round)) {
      if (list[round] && out.length < size) {
        out.push(list[round]);
        added = true;
      }
    }
    if (!added) break;
  }
  return shuffle(out, seed + 99);
}

export function isCorrect(q: Question, chosen: number[]): boolean {
  return chosen.length === q.correct.length && q.correct.every((c) => chosen.includes(c));
}
