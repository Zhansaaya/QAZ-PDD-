import { createContext, useContext, useState, type ReactNode } from 'react';
import type { QuizResult, QuizSettings } from '../types';

interface Ctx {
  pendingSettings: QuizSettings | null;
  setPendingSettings: (s: QuizSettings | null) => void;
  lastResult: QuizResult | null;
  setLastResult: (r: QuizResult | null) => void;
}

const SessionCtx = createContext<Ctx | null>(null);

/** Временное состояние текущей сессии (настройки запуска теста, последний результат) */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [pendingSettings, setPendingSettings] = useState<QuizSettings | null>(null);
  const [lastResult, setLastResult] = useState<QuizResult | null>(null);
  return (
    <SessionCtx.Provider value={{ pendingSettings, setPendingSettings, lastResult, setLastResult }}>{children}</SessionCtx.Provider>
  );
}

export function useSession(): Ctx {
  const c = useContext(SessionCtx);
  if (!c) throw new Error('SessionProvider missing');
  return c;
}

export const DEFAULT_QUIZ: QuizSettings = { count: 10, mode: 'mixed', scope: 'all' };
