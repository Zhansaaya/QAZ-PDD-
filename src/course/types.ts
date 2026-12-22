import type { CategoryId, Lang } from '../types';

/** Текст на двух языках */
export interface L10n {
  ru: string;
  kz: string;
}

/**
 * Ссылка на официальный источник. Формат строки «тип:номер»:
 *  pdd:47      — пункт 47 Правил дорожного движения РК
 *  mark:1.1    — линия разметки 1.1 (Приложение 2 к ПДД)
 *  dop:5       — пункт 5 Основных положений по допуску ТС к эксплуатации
 *  def:5       — глава 5 Перечня неисправностей (к Основным положениям)
 *  koap:592    — статья 592 КоАП РК
 *  law:74      — статья 74 Закона РК «О дорожном движении»
 *  sign:2.1    — дорожный знак 2.1 (Приложение 1 к ПДД)
 *  ext:egov112 — внешний официальный источник из списка EXTERNAL
 */
export type Ref = string;

export type QuestionKind = 'single' | 'multi' | 'situation' | 'image';

export interface Question {
  id: string;
  kind: QuestionKind;
  q: L10n;
  options: L10n[];
  /** индексы правильных вариантов */
  correct: number[];
  explain: L10n;
  refs: Ref[];
  scene?: Scene;
  /** изображение дорожного знака из каталога */
  sign?: string;
}

export interface Lesson {
  id: string;
  title: L10n;
  summary: L10n;
  theory: L10n[];
  refs: Ref[];
  examples: L10n[];
  scenes?: { scene: Scene; caption: L10n }[];
  remember: L10n[];
  mistakes: L10n[];
  quiz: Question[];
  /** урок модуля «Дорожные знаки»: показать знаки категории */
  signsCategory?: CategoryId;
  /** содержание помечено как требующее проверки (нет нормативного источника) */
  unverified?: L10n;
}

export interface CourseModule {
  id: string;
  n: number;
  title: L10n;
  desc: L10n;
  lessons: Lesson[];
}

/* ---------- Схемы дорожных ситуаций (рисуются компонентом RoadScene) ---------- */

export type Dir = 'N' | 'S' | 'E' | 'W';
export type Turn = 'straight' | 'left' | 'right' | 'u';
export type Light = 'red' | 'yellow' | 'green' | 'redyellow' | 'flash' | 'off';

export interface SceneCar {
  from: Dir;
  turn?: Turn;
  label?: string;
  color?: string;
  kind?: 'car' | 'tram' | 'bus' | 'police' | 'truck';
}

export type Scene =
  | {
      kind: 'cross';
      cars: SceneCar[];
      /** главная дорога: направления, которые к ней относятся */
      main?: Dir[];
      lights?: Partial<Record<Dir, Light>>;
      signs?: { at: Dir; id: string }[];
      peds?: Dir[];
      tjunction?: Dir; // отсутствующая ветка для Т-образного перекрёстка
    }
  | {
      kind: 'road';
      center: 'solid' | 'dashed' | 'double' | 'approach' | 'none';
      cars: { x: number; lane: 0 | 1; label?: string; color?: string; arrow?: 'overtake' | 'stop' | 'straight' | 'uturn' | 'left'; kind?: SceneCar['kind'] }[];
      crosswalk?: number;
      signs?: { x: number; id: string; top?: boolean }[];
      marks?: { x: number; text: string }[];
      triangle?: number;
      busStop?: number;
    }
  | { kind: 'roundabout'; cars: { from: Dir; exit: Dir; label?: string; color?: string; inside?: boolean }[] }
  | { kind: 'rail'; barrier?: 'up' | 'down'; light?: 'red' | 'off' | 'white'; car?: boolean; train?: boolean }
  | { kind: 'light'; main: Light; arrow?: 'right' | 'left' | null; label?: L10n }
  | { kind: 'regulator'; pose: 'side' | 'forward' | 'up'; facing: 'chest' | 'back' | 'left' | 'right' };

export type { Lang };
