/**
 * Небольшой «язык» для описания уроков. Новый урок = новый объект в файле модуля
 * (src/course/modules/mNN.ts) — код приложения менять не нужно.
 */
import type { CourseModule, L10n, Lesson, Question, QuestionKind, Ref, Scene } from './types';

/** Текст на двух языках: L('русский', 'қазақша') */
export const L = (ru: string, kz: string): L10n => ({ ru, kz });

/** Вопрос теста. correct — индексы правильных вариантов (с нуля). */
export function q(
  kind: QuestionKind,
  text: L10n,
  options: L10n[],
  correct: number | number[],
  explain: L10n,
  refs: Ref[],
  extra: { scene?: Scene; sign?: string } = {},
): Omit<Question, 'id'> {
  return { kind, q: text, options, correct: Array.isArray(correct) ? correct : [correct], explain, refs, ...extra };
}

type LessonInput = Omit<Lesson, 'id' | 'quiz' | 'examples' | 'mistakes'> & {
  examples?: L10n[];
  mistakes?: L10n[];
  quiz: Omit<Question, 'id'>[];
};

export function lesson(input: LessonInput): Omit<Lesson, 'id'> {
  return { examples: [], mistakes: [], ...input, quiz: input.quiz as Question[] };
}

/** Модуль: идентификаторы уроков и вопросов проставляются автоматически */
export function module(n: number, title: L10n, desc: L10n, lessons: Omit<Lesson, 'id'>[]): CourseModule {
  const id = `m${String(n).padStart(2, '0')}`;
  return {
    id,
    n,
    title,
    desc,
    lessons: lessons.map((l, i) => {
      const lid = `${id}-l${i + 1}`;
      return { ...l, id: lid, quiz: l.quiz.map((qq, j) => ({ ...qq, id: `${lid}-q${j + 1}` })) };
    }),
  };
}
