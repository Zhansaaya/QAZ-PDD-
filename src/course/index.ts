/**
 * Все модули курса «Обучение ПДД». Чтобы добавить модуль — создайте файл в ./modules
 * и добавьте его в массив ниже. Чтобы добавить урок — допишите lesson({...}) в файл модуля.
 */
import m01 from './modules/m01';
import m02 from './modules/m02';
import m03 from './modules/m03';
import m04 from './modules/m04';
import m05 from './modules/m05';
import m06 from './modules/m06';
import m07 from './modules/m07';
import m08 from './modules/m08';
import m09 from './modules/m09';
import m10 from './modules/m10';
import m11 from './modules/m11';
import m12 from './modules/m12';
import type { CourseModule, Lesson, Question } from './types';

export const MODULES: CourseModule[] = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10, m11, m12];

export const LESSONS: Lesson[] = MODULES.flatMap((m) => m.lessons);
export const LESSON_BY_ID = new Map(LESSONS.map((l) => [l.id, l]));
export const MODULE_BY_ID = new Map(MODULES.map((m) => [m.id, m]));
export const QUESTIONS: Question[] = LESSONS.flatMap((l) => l.quiz);

export function moduleOfLesson(lessonId: string): CourseModule | undefined {
  return MODULE_BY_ID.get(lessonId.split('-')[0]);
}

/** Следующий урок по порядку курса (через границу модуля) */
export function nextLesson(lessonId: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === lessonId);
  return i >= 0 ? LESSONS[i + 1] : undefined;
}

export function prevLesson(lessonId: string): Lesson | undefined {
  const i = LESSONS.findIndex((l) => l.id === lessonId);
  return i > 0 ? LESSONS[i - 1] : undefined;
}
