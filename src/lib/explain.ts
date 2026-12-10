import raw from '../data/explanations.json';
import type { Lang, Sign } from '../types';

/**
 * Официальные пояснения к знакам из Правил дорожного движения РК
 * (Приложение 1 «Дорожные знаки», приказ МВД РК от 30.06.2023 № 534), на русском и казахском.
 * Тексты не переписывались и не сокращались.
 */
interface Entry {
  ru?: string;
  kz?: string;
  pdd?: string; // номер знака в тексте ПДД, если отличается от номера в каталоге
  notesRu?: number[];
  notesKz?: number[];
  temporary?: boolean;
}
interface ExplanationsFile {
  source: string;
  sourceKz: string;
  url: string;
  urlKz: string;
  fetchedAt: string;
  categoryIntro: Record<string, { ru: string | null; kz: string | null }>;
  signs: Record<string, Entry>;
  notes: string[];
}

const data = raw as unknown as ExplanationsFile;

export const EXPLAIN_SOURCE = data;

export interface Explanation {
  /** Описание знака на языке интерфейса */
  text: string | null;
  /** Описание на втором языке */
  other: string | null;
  /** Общий смысл категории знаков (официальный текст) */
  categoryIntro: string | null;
  /** Дополнительные положения ПДД, где упоминается знак */
  notes: string[];
  /** Номер знака в тексте ПДД, если он отличается */
  pdd?: string;
  temporary: boolean;
}

export function explain(sign: Sign, lang: Lang): Explanation {
  const e = data.signs[sign.id] ?? {};
  const other: Lang = lang === 'kz' ? 'ru' : 'kz';
  const intro = data.categoryIntro[sign.category] ?? { ru: null, kz: null };
  const noteIds = (lang === 'kz' ? e.notesKz : e.notesRu) ?? [];
  return {
    text: e[lang] ?? null,
    other: e[other] ?? null,
    categoryIntro: intro[lang] ?? intro[other] ?? null,
    notes: noteIds.map((i) => data.notes[i]).filter(Boolean),
    pdd: e.pdd,
    temporary: !!e.temporary,
  };
}

export function hasOfficialText(sign: Sign): boolean {
  const e = data.signs[sign.id];
  return !!(e && (e.ru || e.kz));
}
