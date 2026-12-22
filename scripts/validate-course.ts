/**
 * Проверка данных курса: npm run validate:course
 * — все ссылки на пункты/статьи находятся в официальных текстах (ru и kz);
 * — индексы правильных ответов в пределах вариантов; у single/situation/image ровно один ответ;
 * — идентификаторы уникальны; нет пустых текстов.
 */
import { MODULES } from '../src/course';
import { resolveRef } from '../src/course/sources';
import { SIGN_BY_ID } from '../src/data/catalog';
import type { L10n } from '../src/course/types';

const errors: string[] = [];
const warn: string[] = [];
const ids = new Set<string>();
const empty = (t: L10n | undefined, where: string) => {
  if (!t || !t.ru?.trim() || !t.kz?.trim()) errors.push(`пустой текст: ${where}`);
};
let nRef = 0, nQ = 0, nL = 0;

for (const m of MODULES) {
  empty(m.title, m.id); empty(m.desc, m.id);
  if (!m.lessons.length) errors.push(`${m.id}: нет уроков`);
  for (const l of m.lessons) {
    nL++;
    if (ids.has(l.id)) errors.push(`дубликат id ${l.id}`); ids.add(l.id);
    empty(l.title, l.id); empty(l.summary, l.id);
    if (!l.theory.length) errors.push(`${l.id}: нет теории`);
    l.theory.forEach((t, i) => empty(t, `${l.id} theory ${i}`));
    l.remember.forEach((t, i) => empty(t, `${l.id} remember ${i}`));
    l.mistakes.forEach((t, i) => empty(t, `${l.id} mistakes ${i}`));
    l.examples.forEach((t, i) => empty(t, `${l.id} examples ${i}`));
    l.scenes?.forEach((s, i) => empty(s.caption, `${l.id} scene ${i}`));
    if (l.quiz.length < 3) warn.push(`${l.id}: в тесте меньше 3 вопросов (${l.quiz.length})`);
    const refs = [...l.refs, ...l.quiz.flatMap((q) => q.refs)];
    for (const r of refs) {
      nRef++;
      for (const lang of ['ru', 'kz'] as const) {
        const res = resolveRef(r, lang);
        if (!res.ok) errors.push(`${l.id}: ссылка ${r} не найдена (${lang})`);
      }
    }
    for (const q of l.quiz) {
      nQ++;
      if (ids.has(q.id)) errors.push(`дубликат id ${q.id}`); ids.add(q.id);
      empty(q.q, q.id); empty(q.explain, q.id);
      q.options.forEach((o, i) => empty(o, `${q.id} option ${i}`));
      if (q.options.length < 2) errors.push(`${q.id}: меньше 2 вариантов`);
      if (!q.correct.length) errors.push(`${q.id}: нет правильного ответа`);
      if (q.correct.some((c) => c < 0 || c >= q.options.length)) errors.push(`${q.id}: индекс ответа вне диапазона`);
      if (q.kind !== 'multi' && q.correct.length !== 1) errors.push(`${q.id}: у ${q.kind} должен быть 1 ответ`);
      if (q.kind === 'multi' && q.correct.length < 2) warn.push(`${q.id}: multi с одним ответом`);
      if (q.kind === 'situation' && !q.scene) warn.push(`${q.id}: situation без схемы`);
      if (q.kind === 'image' && !q.sign && !q.scene) errors.push(`${q.id}: image без картинки`);
      if (q.sign && !SIGN_BY_ID.has(q.sign)) errors.push(`${q.id}: нет знака ${q.sign}`);
      const opts = q.options.map((o) => o.ru);
      if (new Set(opts).size !== opts.length) errors.push(`${q.id}: повторяющиеся варианты`);
      if (!q.refs.length) warn.push(`${q.id}: нет ссылки на норму`);
    }
  }
}

console.log(`Модулей: ${MODULES.length}, уроков: ${nL}, вопросов: ${nQ}, ссылок: ${nRef}`);
warn.forEach((w) => console.log('  ⚠ ' + w));
if (errors.length) {
  errors.forEach((e) => console.log('  ✗ ' + e));
  console.log(`Ошибок: ${errors.length}`);
  process.exit(1);
}
console.log('OK — все ссылки и ответы корректны');
