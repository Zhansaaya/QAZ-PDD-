import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import type { AppState, Grade, Lang, QuizResult } from '../types';
import { applyGrade } from '../lib/srs';
import { initialState, localStorageAdapter, type StorageAdapter } from '../lib/storage';
import { dayKey } from '../lib/stats';

type Action =
  | { type: 'hydrate'; state: AppState }
  | { type: 'grade'; signId: string; grade: Grade; source: 'study' | 'card' | 'quiz' }
  | { type: 'finishQuiz'; result: QuizResult }
  | { type: 'setFingerprint'; fp: string }
  | { type: 'toggleFavorite'; signId: string }
  | { type: 'setLang'; lang: Lang }
  | { type: 'setShowBoth'; value: boolean }
  | { type: 'setLearnPos'; key: string; index: number }
  | { type: 'setLearnPool'; pool: string }
  | { type: 'reset' };

function bumpDay(state: AppState, patch: Partial<Record<'answers' | 'correct' | 'studied' | 'tests', number>>) {
  const k = dayKey(Date.now());
  const d = state.daily[k] ?? { answers: 0, correct: 0, studied: 0, tests: 0 };
  return {
    ...state.daily,
    [k]: {
      answers: d.answers + (patch.answers ?? 0),
      correct: d.correct + (patch.correct ?? 0),
      studied: d.studied + (patch.studied ?? 0),
      tests: d.tests + (patch.tests ?? 0),
    },
  };
}

function reducer(state: AppState, a: Action): AppState {
  switch (a.type) {
    case 'hydrate':
      return a.state;
    case 'grade': {
      const progress = { ...state.progress, [a.signId]: applyGrade(state.progress[a.signId], a.grade) };
      const good = a.grade === 'know';
      const bad = a.grade === 'dontknow';
      const currentStreak = good ? state.currentStreak + 1 : 0;
      return {
        ...state,
        progress,
        totalCorrect: state.totalCorrect + (good ? 1 : 0),
        totalWrong: state.totalWrong + (bad ? 1 : 0),
        currentStreak,
        bestStreak: Math.max(state.bestStreak, currentStreak),
        lastStudyAt: Date.now(),
        daily: bumpDay(state, {
          answers: a.grade === 'repeat' ? 0 : 1,
          correct: good ? 1 : 0,
          studied: a.source === 'quiz' ? 0 : 1,
        }),
      };
    }
    case 'finishQuiz':
      return {
        ...state,
        quizHistory: [a.result, ...state.quizHistory].slice(0, 200),
        daily: bumpDay(state, { tests: 1 }),
      };
    case 'setFingerprint':
      return { ...state, lastQuizFingerprint: a.fp };
    case 'toggleFavorite': {
      const has = state.favorites.includes(a.signId);
      return { ...state, favorites: has ? state.favorites.filter((x) => x !== a.signId) : [...state.favorites, a.signId] };
    }
    case 'setLang':
      return { ...state, lang: a.lang };
    case 'setShowBoth':
      return { ...state, showBoth: a.value };
    case 'setLearnPool':
      return { ...state, learnPool: a.pool };
    case 'setLearnPos':
      return { ...state, learnPos: { ...(state.learnPos ?? {}), [a.key]: a.index } };
    case 'reset':
      return { ...initialState(), lang: state.lang, showBoth: state.showBoth };
  }
}

interface Ctx {
  state: AppState;
  dispatch: (a: Action) => void;
  ready: boolean;
}

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children, adapter = localStorageAdapter }: { children: ReactNode; adapter?: StorageAdapter }) {
  const [state, dispatch] = useReducer(reducer, undefined, initialState);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    adapter.load().then((s) => {
      if (s) dispatch({ type: 'hydrate', state: { ...initialState(), ...s } });
      setReady(true);
    });
  }, [adapter]);

  useEffect(() => {
    if (ready) void adapter.save(state);
  }, [state, adapter, ready]);

  useEffect(() => {
    document.documentElement.lang = state.lang === 'kz' ? 'kk' : 'ru';
  }, [state.lang]);

  const value = useMemo(() => ({ state, dispatch, ready }), [state, ready]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore(): Ctx {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
