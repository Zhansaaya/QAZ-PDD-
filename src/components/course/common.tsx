import { useState, type ReactNode } from 'react';
import { ChevronDown, CircleCheck, Clock, ExternalLink, TriangleAlert } from 'lucide-react';
import { useStore } from '../../state/store';
import { ct, type CKey } from '../../course/strings';
import { resolveRef } from '../../course/sources';
import type { L10n, Ref } from '../../course/types';
import type { Status } from '../../course/progress';

/** Переводчик курса + выбор текста L10n по языку интерфейса */
export function useC() {
  const { state } = useStore();
  const lang = state.lang;
  return {
    lang,
    c: (key: CKey, vars?: Record<string, string | number>) => ct(lang, key, vars),
    tl: (t: L10n) => t[lang] || t.ru,
  };
}

const STATUS_STYLE: Record<Status, string> = {
  new: 'bg-slate-100 text-slate-600',
  progress: 'bg-amber-50 text-amber-700',
  done: 'bg-emerald-50 text-emerald-700',
};

export function StatusBadge({ status }: { status: Status }) {
  const { c } = useC();
  const Icon = status === 'done' ? CircleCheck : status === 'progress' ? Clock : null;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_STYLE[status]}`} data-status={status}>
      {Icon && <Icon size={12} />}
      {c(status === 'new' ? 'st_new' : status === 'progress' ? 'st_progress' : 'st_done')}
    </span>
  );
}

/** Первые слова текста без номера пункта — для свёрнутой карточки */
function preview(text: string): string {
  return text.replace(/^\s*[\d.]+\s*[-.–]?\s*/, '').slice(0, 140);
}

/** Карточка ссылки на официальный пункт/статью: заголовок + раскрываемый дословный текст + ссылка на источник */
export function RefCard({ refId, defaultOpen = false }: { refId: Ref; defaultOpen?: boolean }) {
  const { lang, c } = useC();
  const [open, setOpen] = useState(defaultOpen);
  const r = resolveRef(refId, lang);
  if (!r.ok) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        <TriangleAlert size={16} /> {refId} — {c('unverified')}
      </div>
    );
  }
  return (
    <div className="rounded-xl border border-slate-200 bg-white" data-testid="ref-card" data-ref={refId}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-start gap-2 px-3 py-2.5 text-left text-sm"
      >
        <span className="mt-0.5 shrink-0 rounded-md bg-brand-50 px-1.5 py-0.5 text-[11px] font-bold text-brand-800">§</span>
        <span className="min-w-0 flex-1">
          <span className="font-semibold text-slate-900">{r.label}</span>
          {r.title ? (
            <span className="text-slate-500"> — {r.title}</span>
          ) : (
            !open && <span className="mt-0.5 block truncate text-xs text-slate-500">{preview(r.text)}</span>
          )}
        </span>
        <ChevronDown size={16} className={`mt-0.5 shrink-0 text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="border-t border-slate-100 px-3 pb-3 pt-2">
          <div className="max-h-72 overflow-y-auto whitespace-pre-line text-sm leading-relaxed text-slate-700" lang={lang === 'kz' ? 'kk' : 'ru'}>
            {r.text}
          </div>
          {r.url && (
            <a href={r.url} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
              <ExternalLink size={12} /> {c('open_source')}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

/** Короткие ссылки-чипы (в объяснении к вопросу) */
export function RefChips({ refs }: { refs: Ref[] }) {
  const [openRef, setOpenRef] = useState<Ref | null>(null);
  const { lang } = useC();
  if (!refs.length) return null;
  return (
    <div className="mt-2">
      <div className="flex flex-wrap gap-1.5">
        {refs.map((r) => {
          const res = resolveRef(r, lang);
          return (
            <button
              key={r}
              type="button"
              onClick={() => setOpenRef(openRef === r ? null : r)}
              className={`rounded-lg px-2 py-1 text-xs font-semibold ring-1 transition-colors ${openRef === r ? 'bg-brand-700 text-white ring-brand-700' : 'bg-white text-brand-800 ring-brand-200 hover:bg-brand-50'}`}
              data-testid="ref-chip"
            >
              § {res.label}
            </button>
          );
        })}
      </div>
      {openRef && (
        <div className="mt-2">
          <RefCard key={openRef} refId={openRef} defaultOpen />
        </div>
      )}
    </div>
  );
}

export function Unverified({ text }: { text: L10n }) {
  const { tl, c } = useC();
  return (
    <div className="flex gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900" data-testid="unverified">
      <TriangleAlert size={16} className="mt-0.5 shrink-0" />
      <div>
        <span className="font-semibold">{c('unverified')}: </span>
        {tl(text)}
      </div>
    </div>
  );
}

export function Section({ title, icon, children, tone = 'plain', testId }: { title: string; icon?: ReactNode; children: ReactNode; tone?: 'plain' | 'green' | 'red' | 'blue'; testId?: string }) {
  const tones = {
    plain: 'border-slate-200/80 bg-white',
    green: 'border-emerald-200 bg-emerald-50/60',
    red: 'border-rose-200 bg-rose-50/60',
    blue: 'border-brand-100 bg-brand-50/50',
  };
  return (
    <section className={`rounded-2xl border p-4 shadow-card sm:p-5 ${tones[tone]}`} data-testid={testId}>
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-slate-900">
        {icon}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function Breadcrumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className="mb-3 flex flex-wrap items-center gap-1 text-xs text-slate-500" aria-label="breadcrumbs">
      {items.map((it, i) => (
        <span key={i} className="flex items-center gap-1">
          {i > 0 && <span className="text-slate-300">/</span>}
          {it.to ? (
            <a href={`#${it.to}`} className="hover:text-brand-700 hover:underline">
              {it.label}
            </a>
          ) : (
            <span className="text-slate-700">{it.label}</span>
          )}
        </span>
      ))}
    </nav>
  );
}
