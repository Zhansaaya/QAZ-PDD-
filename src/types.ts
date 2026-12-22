export type Lang = 'kz' | 'ru';

export type CategoryId =
  | 'warning'
  | 'priority'
  | 'prohibitory'
  | 'mandatory'
  | 'information'
  | 'service'
  | 'additional'
  | 'temporary';

/** Один дорожный знак — данные перенесены с исходной страницы без изменений. */
export interface Sign {
  id: string; // идентификатор из исходного каталога (атрибут id), напр. "1.1", "1.8 временный"
  number: string; // номер знака
  nameKz: string; // оригинальное название на казахском
  nameRu: string; // оригинальное название на русском
  category: CategoryId;
  categorySource: string; // оригинальное название раздела на исходной странице
  standardCategory: string; // "ДЗ"
  size: string; // типоразмер из исходного каталога
  order: number;
}

export interface SignsFile {
  source: string;
  sourceNote: string;
  importedAt: string;
  count: number;
  signs: Sign[];
}

export type Level = 'new' | 'learning' | 'familiar' | 'mastered' | 'review';

export type Grade = 'know' | 'repeat' | 'dontknow';

export interface SignProgress {
  correct: number;
  wrong: number;
  reviews: number;
  firstStudied: number | null;
  lastReviewed: number | null;
  due: number | null; // когда показать снова (ms)
  interval: number; // текущий интервал (ms)
  streak: number; // правильных подряд
  lastResult: Grade | null;
}

export type QuestionType = 'image-meaning' | 'meaning-image' | 'image-kz' | 'image-ru';
export type QuizMode = QuestionType | 'mixed';
export type QuizScope = 'all' | 'category' | 'unlearned' | 'mistakes' | 'custom';

export interface QuizSettings {
  count: number | 'all';
  mode: QuizMode;
  scope: QuizScope;
  category?: CategoryId;
  customIds?: string[];
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  signId: string; // правильный знак
  options: string[]; // id знаков-вариантов (уже перемешаны)
}

export interface QuizMistake {
  signId: string;
  type: QuestionType;
  chosenId: string;
}

export interface QuizResult {
  id: string;
  startedAt: number;
  finishedAt: number;
  settings: QuizSettings;
  total: number;
  correct: number;
  mistakes: QuizMistake[];
  signIds: string[];
}

export interface DayStat {
  answers: number;
  correct: number;
  studied: number; // карточек в режиме обучения
  tests: number;
}

export interface AppState {
  version: 1;
  lang: Lang;
  showBoth: boolean;
  progress: Record<string, SignProgress>;
  favorites: string[];
  quizHistory: QuizResult[];
  daily: Record<string, DayStat>; // ключ YYYY-MM-DD
  totalCorrect: number;
  totalWrong: number;
  currentStreak: number;
  bestStreak: number;
  lastQuizFingerprint: string | null;
  lastStudyAt: number | null;
  learnPos?: Record<string, number>; // позиция в режиме «Обучение» по категориям
  learnPool?: string; // выбранная категория в режиме «Обучение»
  course?: CourseState; // прогресс курса «Обучение ПДД»
}

/* ---------- Курс «Обучение ПДД» ---------- */

export interface LessonProgress {
  opened: number; // когда открыт впервые
  done: boolean; // тест урока сдан (≥ 2/3)
  best: number; // лучший результат, доля 0..1
  attempts: number;
  at: number; // последнее действие
}

export interface CourseResult {
  id: string;
  kind: 'lesson' | 'module' | 'exam';
  ref: string; // id урока / модуля / 'exam'
  at: number;
  total: number;
  correct: number;
  passed: boolean;
  wrong: string[]; // id вопросов с ошибкой
}

export interface CourseState {
  lessons: Record<string, LessonProgress>;
  last: string | null; // последний открытый урок
  results: CourseResult[]; // история тестов, новые первыми
  correct: number;
  wrong: number;
}
