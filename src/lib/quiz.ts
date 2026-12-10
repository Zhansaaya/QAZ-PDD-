import { SIGNS, SIGN_BY_ID } from '../data/catalog';
import type { QuestionType, QuizQuestion, QuizSettings, Sign, SignProgress } from '../types';
import { randInt, sample, shuffle, uid } from './random';
import { isLearned } from './srs';

export const QUESTION_TYPES: QuestionType[] = ['image-meaning', 'meaning-image', 'image-kz', 'image-ru'];

const norm = (s: string) => s.toLowerCase().replace(/ё/g, 'е').replace(/\s+/g, ' ').trim();

/** Текст, по которому проверяется ответ для данного типа вопроса */
export function answerKey(sign: Sign, type: QuestionType): string {
  if (type === 'image-kz') return norm(sign.nameKz);
  if (type === 'image-ru') return norm(sign.nameRu);
  // значение = пара оригинальных названий; варианты с одинаковым смыслом недопустимы
  return norm(sign.nameRu) + '|' + norm(sign.nameKz);
}

/** Два знака неразличимы в рамках вопроса (одинаковое название) */
function conflicts(a: Sign, b: Sign, type: QuestionType): boolean {
  if (type === 'image-kz') return norm(a.nameKz) === norm(b.nameKz);
  if (type === 'image-ru') return norm(a.nameRu) === norm(b.nameRu);
  return norm(a.nameRu) === norm(b.nameRu) || norm(a.nameKz) === norm(b.nameKz);
}

/** Подбор 3 неверных вариантов: сначала из той же категории, потом из остальных */
export function pickDistractors(correct: Sign, type: QuestionType, n = 3): Sign[] {
  const chosen: Sign[] = [];
  const ok = (s: Sign) => s.id !== correct.id && !conflicts(s, correct, type) && chosen.every((c) => !conflicts(c, s, type));
  const same = shuffle(SIGNS.filter((s) => s.category === correct.category));
  const other = shuffle(SIGNS.filter((s) => s.category !== correct.category));
  for (const s of [...same, ...other]) {
    if (chosen.length >= n) break;
    if (ok(s)) chosen.push(s);
  }
  return chosen;
}

export function buildQuestion(sign: Sign, type: QuestionType): QuizQuestion {
  const options = shuffle([sign, ...pickDistractors(sign, type)]).map((s) => s.id);
  return { id: uid(), type, signId: sign.id, options };
}

export function isCorrect(q: QuizQuestion, chosenId: string): boolean {
  const right = SIGN_BY_ID.get(q.signId);
  const chosen = SIGN_BY_ID.get(chosenId);
  if (!right || !chosen) return false;
  return answerKey(right, q.type) === answerKey(chosen, q.type);
}

export function poolFor(settings: QuizSettings, progress: Record<string, SignProgress>): Sign[] {
  switch (settings.scope) {
    case 'category':
      return SIGNS.filter((s) => s.category === settings.category);
    case 'unlearned':
      return SIGNS.filter((s) => !isLearned(progress[s.id]));
    case 'mistakes':
      return SIGNS.filter((s) => (progress[s.id]?.wrong ?? 0) > 0);
    case 'custom': {
      const set = new Set(settings.customIds ?? []);
      return SIGNS.filter((s) => set.has(s.id));
    }
    default:
      return SIGNS;
  }
}

export function fingerprint(qs: QuizQuestion[]): string {
  return qs.map((q) => q.signId + ':' + q.type).join(',');
}

/**
 * Генерация теста. Знаки не повторяются внутри теста, пока хватает пула;
 * если результат совпал с предыдущим тестом — перегенерация.
 */
export function generateQuiz(
  settings: QuizSettings,
  progress: Record<string, SignProgress>,
  lastFingerprint: string | null,
): QuizQuestion[] {
  const pool = poolFor(settings, progress);
  if (pool.length === 0) return [];
  // знаки внутри теста не повторяются: если пул меньше запрошенного числа, тест укорачивается до размера пула
  const count = settings.count === 'all' ? pool.length : Math.min(settings.count, pool.length);
  let questions: QuizQuestion[] = [];
  for (let attempt = 0; attempt < 6; attempt++) {
    const picked: Sign[] = sample(pool, count);
    questions = picked.map((s) => {
      const type = settings.mode === 'mixed' ? QUESTION_TYPES[randInt(QUESTION_TYPES.length)] : settings.mode;
      return buildQuestion(s, type);
    });
    if (fingerprint(questions) !== lastFingerprint) break;
  }
  return questions;
}
