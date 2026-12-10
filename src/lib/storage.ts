import type { AppState } from '../types';

/**
 * Слой хранения. Сейчас — LocalStorage. Чтобы подключить авторизацию и облачную БД,
 * достаточно реализовать этот интерфейс (например, CloudStorageAdapter с REST/Firebase)
 * и передать его в StoreProvider.
 */
export interface StorageAdapter {
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
  clear(): Promise<void>;
}

const KEY = 'qaz-pdd:state:v1';

export const localStorageAdapter: StorageAdapter = {
  async load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? (JSON.parse(raw) as AppState) : null;
    } catch {
      return null;
    }
  },
  async save(state) {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* квота/приватный режим — игнорируем */
    }
  },
  async clear() {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

export function initialState(): AppState {
  const nav = typeof navigator !== 'undefined' ? navigator.language : 'ru';
  return {
    version: 1,
    lang: nav.startsWith('kk') ? 'kz' : 'ru',
    showBoth: true,
    progress: {},
    favorites: [],
    quizHistory: [],
    daily: {},
    totalCorrect: 0,
    totalWrong: 0,
    currentStreak: 0,
    bestStreak: 0,
    lastQuizFingerprint: null,
    lastStudyAt: null,
  };
}

/** Приводит импортированный/загруженный объект к корректному AppState */
export function normalizeState(input: unknown): AppState {
  const base = initialState();
  if (!input || typeof input !== 'object') throw new Error('invalid');
  const s = input as Partial<AppState>;
  if (s.version !== 1) throw new Error('version');
  return {
    ...base,
    ...s,
    lang: s.lang === 'kz' ? 'kz' : 'ru',
    progress: s.progress && typeof s.progress === 'object' ? s.progress : {},
    favorites: Array.isArray(s.favorites) ? s.favorites : [],
    quizHistory: Array.isArray(s.quizHistory) ? s.quizHistory : [],
    daily: s.daily && typeof s.daily === 'object' ? s.daily : {},
  } as AppState;
}

export function exportState(state: AppState): string {
  return JSON.stringify({ app: 'QAZ PDD', exportedAt: new Date().toISOString(), ...state }, null, 2);
}

export function parseImport(text: string): AppState {
  const obj = JSON.parse(text) as Record<string, unknown>;
  delete obj.app;
  delete obj.exportedAt;
  return normalizeState(obj);
}
