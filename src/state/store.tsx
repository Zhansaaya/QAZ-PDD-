import { createContext, useContext, useEffect, useMemo, useReducer, useState, type ReactNode } from 'react';
import type { AppState, CourseResult, Grade, Lang, QuizResult } from '../types';
import { applyGrade } from '../lib/srs';
import { emptyCourse, initialState, localStorageAdapter, normalizeState, type StorageAdapter } from '../lib/storage';
import { PASS_RATIO } from '../course/progress';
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
  | { type: 'courseOpen'; lessonId: string }
  | { type: 'courseAnswer'; correct: boolean }
  | { type: 'courseFinish'; result: CourseResult }
  | { type: 'courseResetLesson'; lessonId: string }
  | { type: 'courseReset' }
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
    case 'courseOpen': {
      const c = state.course ?? emptyCourse();
      const now = Date.now();
      const lp = c.lessons[a.lessonId] ?? { opened: now, done: false, best: 0, attempts: 0, at: now };
      return { ...state, course: { ...c, last: a.lessonId, lessons: { ...c.lessons, [a.lessonId]: { ...lp, at: now } } } };
    }
    case 'courseAnswer': {
      const c = state.course ?? emptyCourse();
      return {
        ...state,
        course: { ...c, correct: c.correct + (a.correct ? 1 : 0), wrong: c.wrong + (a.correct ? 0 : 1) },
        lastStudyAt: Date.now(),
        daily: bumpDay(state, { answers: 1, correct: a.correct ? 1 : 0 }),
      };
    }
    case 'courseFinish': {
      const c = state.course ?? emptyCourse();
      const r = a.result;
      let lessons = c.lessons;
      if (r.kind === 'lesson') {
        const now = Date.now();
        const lp = c.lessons[r.ref] ?? { opened: now, done: false, best: 0, attempts: 0, at: now };
        const ratio = r.total ? r.correct / r.total : 0;
        lessons = {
          ...c.lessons,
          [r.ref]: { ...lp, attempts: lp.attempts + 1, best: Math.max(lp.best, ratio), done: lp.done || ratio >= PASS_RATIO, at: now },
        };
      }
      return { ...state, course: { ...c, lessons, results: [r, ...c.results].slice(0, 300) }, daily: bumpDay(state, { tests: 1 }) };
    }
    case 'courseResetLesson': {
      const c = state.course ?? emptyCourse();
      const lp = c.lessons[a.lessonId];
      if (!lp) return state;
      return { ...state, course: { ...c, lessons: { ...c.lessons, [a.lessonId]: { ...lp, done: false, best: 0 } } } };
    }
    case 'courseReset':
      return { ...state, course: emptyCourse() };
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
      if (s) {
        let next: AppState;
        try {
          next = normalizeState(s);
        } catch {
          next = { ...initialState(), ...s };
        }
        dispatch({ type: 'hydrate', state: next });
      }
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
