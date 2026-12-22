/**
 * Официальные нормативные тексты (adilet.zan.kz, действующие редакции) и разрешение ссылок вида «pdd:47».
 * Тексты не переписываются: показывается дословный текст пункта/статьи.
 */
import pddRaw from '../data/law/pdd.json';
import koapRaw from '../data/law/koap.json';
import lawRaw from '../data/law/law194.json';
import { SIGN_BY_ID } from '../data/catalog';
import { explain } from '../lib/explain';
import type { Lang } from '../types';
import type { L10n, Ref } from './types';

interface PddLang {
  points: Record<string, string>;
  chapters: { n: number; title: string; from: number; to: number }[];
  markings: Record<string, string>;
  markingsIntro: string[];
  dopusk: Record<string, string>;
  defects: { n: number; title: string; text: string }[];
}
interface Article {
  n: string;
  title: string;
  text: string;
}

export const PDD = pddRaw as unknown as Record<Lang, PddLang>;
export const KOAP = koapRaw as unknown as Record<Lang, Article[]>;
export const LAW = lawRaw as unknown as Record<Lang, Article[]>;

export interface DocInfo {
  id: 'pdd' | 'dop' | 'koap' | 'law' | 'mrp' | 'egov112';
  category: 'pdd' | 'law' | 'admin' | 'drivers' | 'vehicles';
  title: L10n;
  number: L10n;
  edition: L10n;
  url: { ru: string; kz: string };
}

export const DOCS: DocInfo[] = [
  {
    id: 'pdd',
    category: 'pdd',
    title: L2('Правила дорожного движения Республики Казахстан', 'Қазақстан Республикасының Жол жүрісі қағидалары'),
    number: L2('Приказ Министра внутренних дел РК от 30 июня 2023 года № 534 (зарег. в МЮ РК 1 июля 2023 года № 33003)', 'ҚР Ішкі істер министрінің 2023 жылғы 30 маусымдағы № 534 бұйрығы (ҚР ӘМ 2023 жылғы 1 шілдеде № 33003 тіркелген)'),
    edition: L2('Действующая редакция, включая изменения приказом МВД РК от 03.11.2026 № 832', 'Қолданыстағы редакция, ҚР ІІМ 03.11.2026 № 832 бұйрығымен енгізілген өзгерістерді қоса'),
    url: { ru: 'https://adilet.zan.kz/rus/docs/V2300033003', kz: 'https://adilet.zan.kz/kaz/docs/V2300033003' },
  },
  {
    id: 'dop',
    category: 'vehicles',
    title: L2('Основные положения по допуску транспортных средств к эксплуатации и Перечень неисправностей', 'Көлік құралдарын пайдалануға рұқсат беру жөніндегі негізгі ережелер және ақаулар тізбесі'),
    number: L2('Утверждены тем же приказом МВД РК от 30 июня 2023 года № 534', 'Сол ҚР ІІМ 2023 жылғы 30 маусымдағы № 534 бұйрығымен бекітілген'),
    edition: L2('Действующая редакция', 'Қолданыстағы редакция'),
    url: { ru: 'https://adilet.zan.kz/rus/docs/V2300033003', kz: 'https://adilet.zan.kz/kaz/docs/V2300033003' },
  },
  {
    id: 'koap',
    category: 'admin',
    title: L2('Кодекс Республики Казахстан об административных правонарушениях (глава 30, ст. 590–620)', 'Әкімшілік құқық бұзушылық туралы Қазақстан Республикасының Кодексі (30-тарау, 590–620-баптар)'),
    number: L2('Кодекс РК от 5 июля 2014 года № 235-V', 'ҚР 2014 жылғы 5 шілдедегі № 235-V Кодексі'),
    edition: L2('Действующая редакция (adilet.zan.kz)', 'Қолданыстағы редакция (adilet.zan.kz)'),
    url: { ru: 'https://adilet.zan.kz/rus/docs/K1400000235', kz: 'https://adilet.zan.kz/kaz/docs/K1400000235' },
  },
  {
    id: 'law',
    category: 'law',
    title: L2('Закон Республики Казахстан «О дорожном движении»', '«Жол жүрісі туралы» Қазақстан Республикасының Заңы'),
    number: L2('Закон РК от 17 апреля 2014 года № 194-V', 'ҚР 2014 жылғы 17 сәуірдегі № 194-V Заңы'),
    edition: L2('Действующая редакция. В приложении — статьи об участниках движения, водителях и ТС; полный текст — по ссылке', 'Қолданыстағы редакция. Қосымшада — жол жүрісіне қатысушылар, жүргізушілер және көлік құралдары туралы баптар; толық мәтін — сілтеме бойынша'),
    url: { ru: 'https://adilet.zan.kz/rus/docs/Z1400000194', kz: 'https://adilet.zan.kz/kaz/docs/Z1400000194' },
  },
];

/** Размер МРП — штрафы КоАП указаны в МРП */
export const MRP = {
  y2026: 4325,
  y2027: 4693,
  source: L2('Закон РК «О республиканском бюджете на 2026–2028 годы» от 8 декабря 2025 года № 239-VIII, ст. 7', '«2026–2028 жылдарға арналған республикалық бюджет туралы» ҚР 2025 жылғы 8 желтоқсандағы № 239-VIII Заңы, 7-бап'),
  note2027: L2(
    'С 1 января 2027 года — 4 693 тенге (по данным о законе о республиканском бюджете на 2027 год; перед применением сверьте с официальным текстом закона).',
    '2027 жылғы 1 қаңтардан бастап — 4 693 теңге (2027 жылғы республикалық бюджет туралы заң деректері бойынша; қолданар алдында заңның ресми мәтінімен салыстырыңыз).',
  ),
};

export const EXTERNAL: Record<string, { title: L10n; text: L10n; url: string }> = {
  egov112: {
    title: L2('Портал egov.kz: экстренный номер 112', 'egov.kz порталы: 112 шұғыл нөмірі'),
    text: L2(
      '112 — единая дежурно-диспетчерская служба (круглосуточно, бесплатно). Также работают номера: 101 — служба пожаротушения, 102 — полиция, 103 — скорая медицинская помощь, 104 — аварийная служба газа.',
      '112 — бірыңғай кезекші-диспетчерлік қызмет (тәулік бойы, тегін). Сондай-ақ нөмірлер жұмыс істейді: 101 — өрт сөндіру қызметі, 102 — полиция, 103 — жедел медициналық жәрдем, 104 — газдың авариялық қызметі.',
    ),
    url: 'https://egov.kz/cms/ru/articles/emergency_number_112',
  },
};

function L2(ru: string, kz: string): L10n {
  return { ru, kz };
}

const koapIndex = (lang: Lang) => new Map(KOAP[lang].map((a) => [a.n, a]));
const lawIndex = (lang: Lang) => new Map(LAW[lang].map((a) => [a.n, a]));
const cacheK: Partial<Record<Lang, Map<string, Article>>> = {};
const cacheZ: Partial<Record<Lang, Map<string, Article>>> = {};

export interface ResolvedRef {
  ref: Ref;
  label: string;
  title?: string;
  text: string;
  url: string;
  ok: boolean;
}

const LBL = {
  pdd: { ru: 'ПДД РК, п. ', kz: 'ҚР ЖЖҚ, ' },
  mark: { ru: 'ПДД РК, прил. 2, разметка ', kz: 'ҚР ЖЖҚ, 2-қосымша, таңба ' },
  dop: { ru: 'Основные положения по допуску ТС, п. ', kz: 'КҚ рұқсат беру жөніндегі негізгі ережелер, ' },
  def: { ru: 'Перечень неисправностей, гл. ', kz: 'Ақаулар тізбесі, ' },
  koap: { ru: 'КоАП РК, ст. ', kz: 'ӘҚБтК, ' },
  law: { ru: 'Закон «О дорожном движении», ст. ', kz: '«Жол жүрісі туралы» Заң, ' },
  sign: { ru: 'ПДД РК, прил. 1, знак ', kz: 'ҚР ЖЖҚ, 1-қосымша, белгі ' },
};

export function resolveRef(ref: Ref, lang: Lang): ResolvedRef {
  const [type, id] = ref.split(':');
  const docUrl = (d: DocInfo['id']) => DOCS.find((x) => x.id === d)?.url[lang] ?? '';
  const kzSuffix = (kind: 'pdd' | 'dop' | 'def' | 'koap' | 'law') =>
    lang === 'kz' ? { pdd: '-тармақ', dop: '-тармақ', def: '-тарау', koap: '-бап', law: '-бап' }[kind] : '';
  switch (type) {
    case 'pdd': {
      const t = PDD[lang].points[id];
      return { ref, label: LBL.pdd[lang] + id + kzSuffix('pdd'), text: t ?? '', url: docUrl('pdd'), ok: !!t };
    }
    case 'mark': {
      const t = PDD[lang].markings[id];
      return { ref, label: LBL.mark[lang] + id, text: t ?? '', url: docUrl('pdd'), ok: !!t };
    }
    case 'dop': {
      const t = PDD[lang].dopusk[id];
      return { ref, label: LBL.dop[lang] + id + kzSuffix('dop'), text: t ?? '', url: docUrl('dop'), ok: !!t };
    }
    case 'def': {
      const d = PDD[lang].defects.find((x) => String(x.n) === id);
      return { ref, label: LBL.def[lang] + id + kzSuffix('def'), title: d?.title, text: d?.text ?? '', url: docUrl('dop'), ok: !!d };
    }
    case 'koap': {
      const a = (cacheK[lang] ??= koapIndex(lang)).get(id);
      return { ref, label: LBL.koap[lang] + id + kzSuffix('koap'), title: a?.title, text: a?.text ?? '', url: docUrl('koap'), ok: !!a };
    }
    case 'law': {
      const a = (cacheZ[lang] ??= lawIndex(lang)).get(id);
      return { ref, label: LBL.law[lang] + id + kzSuffix('law'), title: a?.title, text: a?.text ?? '', url: docUrl('law'), ok: !!a };
    }
    case 'sign': {
      const s = SIGN_BY_ID.get(id);
      const ex = s ? explain(s, lang) : null;
      const name = s ? (lang === 'kz' ? s.nameKz : s.nameRu) : '';
      return { ref, label: LBL.sign[lang] + id, title: name, text: ex?.text ?? ex?.categoryIntro ?? '', url: docUrl('pdd'), ok: !!s };
    }
    case 'ext': {
      const e = EXTERNAL[id];
      return { ref, label: e ? e.title[lang] : id, text: e ? e.text[lang] : '', url: e?.url ?? '', ok: !!e };
    }
    default:
      return { ref, label: ref, text: '', url: '', ok: false };
  }
}
