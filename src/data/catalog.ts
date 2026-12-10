import raw from './signs.json';
import type { CategoryId, Sign, SignsFile } from '../types';

export const catalog = raw as SignsFile;
export const SIGNS: Sign[] = catalog.signs;
export const SIGN_BY_ID: Map<string, Sign> = new Map(SIGNS.map((s) => [s.id, s]));

export interface CategoryInfo {
  id: CategoryId;
  /** Оригинальное название раздела с исходной страницы */
  ru: string;
  /** Перевод названия раздела для казахского интерфейса */
  kz: string;
  color: string;
}

export const CATEGORIES: CategoryInfo[] = [
  { id: 'warning', ru: 'Предупреждающие знаки', kz: 'Ескерту белгілері', color: '#dc2626' },
  { id: 'priority', ru: 'Знаки приоритета', kz: 'Басымдық белгілері', color: '#d97706' },
  { id: 'prohibitory', ru: 'Запрещающие знаки', kz: 'Тыйым салу белгілері', color: '#b91c1c' },
  { id: 'mandatory', ru: 'Предписывающие знаки', kz: 'Нұсқама белгілері', color: '#1d4ed8' },
  { id: 'information', ru: 'Информационно-указательные знаки', kz: 'Ақпараттық-нұсқау белгілері', color: '#0f766e' },
  { id: 'service', ru: 'Знаки сервиса', kz: 'Сервис белгілері', color: '#0369a1' },
  { id: 'additional', ru: 'Знаки дополнительной информации', kz: 'Қосымша ақпарат белгілері', color: '#475569' },
  { id: 'temporary', ru: 'Временные знаки', kz: 'Уақытша белгілер', color: '#ca8a04' },
];

export const CATEGORY_BY_ID = new Map(CATEGORIES.map((c) => [c.id, c]));

export function signsOfCategory(id: CategoryId): Sign[] {
  return SIGNS.filter((s) => s.category === id);
}

/** Проверка целостности импортированного каталога */
export function validateCatalog(): string[] {
  const errors: string[] = [];
  if (SIGNS.length !== catalog.count) errors.push(`count mismatch ${SIGNS.length} != ${catalog.count}`);
  const ids = new Set<string>();
  for (const s of SIGNS) {
    if (ids.has(s.id)) errors.push(`duplicate id ${s.id}`);
    ids.add(s.id);
    if (!s.nameKz || !s.nameRu || !s.number) errors.push(`empty field in ${s.id}`);
    if (!CATEGORY_BY_ID.has(s.category)) errors.push(`bad category ${s.id}`);
  }
  return errors;
}
