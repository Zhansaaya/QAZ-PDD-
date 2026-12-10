import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useStore } from '../state/store';
import { t as translate, LEVEL_LABEL, type TKey } from '../i18n';
import type { Level, Sign } from '../types';
import { CATEGORY_BY_ID } from '../data/catalog';

export function useT() {
  const { state } = useStore();
  return (key: TKey, vars?: Record<string, string | number>) => translate(state.lang, key, vars);
}

export function categoryName(id: Sign['category'], lang: 'kz' | 'ru') {
  const c = CATEGORY_BY_ID.get(id)!;
  return lang === 'kz' ? c.kz : c.ru;
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'warning';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand-700 text-white hover:bg-brand-800 shadow-sm',
  secondary: 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:border-slate-300',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700',
  warning: 'bg-amber-500 text-white hover:bg-amber-600',
};

export function Button({
  variant = 'secondary',
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      type="button"
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 focus-visible:ring-offset-2 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-40 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl border border-slate-200/80 bg-white shadow-card ${className}`}>{children}</div>;
}

export function ProgressRing({ value, size = 160, stroke = 14, label }: { value: number; size?: number; stroke?: number; label?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-100" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (v / 100) * c}
          className="text-brand-600 transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-3xl font-bold tracking-tight text-slate-900">{v}%</span>
        {label && <span className="mt-0.5 text-xs text-slate-500">{label}</span>}
      </div>
    </div>
  );
}

export function ProgressBar({ value, className = '', color }: { value: number; className?: string; color?: string }) {
  return (
    <div className={`h-2 w-full overflow-hidden rounded-full bg-slate-100 ${className}`}>
      <div
        className="h-full rounded-full bg-brand-600 transition-all duration-500"
        style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }}
      />
    </div>
  );
}

const LEVEL_STYLE: Record<Level, string> = {
  new: 'bg-slate-100 text-slate-600',
  learning: 'bg-sky-50 text-sky-700',
  familiar: 'bg-teal-50 text-teal-700',
  mastered: 'bg-emerald-50 text-emerald-700',
  review: 'bg-amber-50 text-amber-700',
};

export function LevelBadge({ level }: { level: Level }) {
  const { state } = useStore();
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${LEVEL_STYLE[level]}`}>
      {LEVEL_LABEL[level][state.lang]}
    </span>
  );
}

export function LevelDot({ level }: { level: Level }) {
  const colors: Record<Level, string> = {
    new: 'bg-slate-300',
    learning: 'bg-sky-500',
    familiar: 'bg-teal-500',
    mastered: 'bg-emerald-500',
    review: 'bg-amber-500',
  };
  return <span className={`inline-block h-2 w-2 rounded-full ${colors[level]}`} />;
}

/** Названия знака: в зависимости от языка интерфейса и настройки «оба языка» */
export function SignNames({ sign, size = 'md', center = false }: { sign: Sign; size?: 'sm' | 'md' | 'lg'; center?: boolean }) {
  const { state } = useStore();
  const primary = state.lang === 'kz' ? sign.nameKz : sign.nameRu;
  const secondary = state.lang === 'kz' ? sign.nameRu : sign.nameKz;
  const p = { sm: 'text-sm', md: 'text-base', lg: 'text-xl' }[size];
  const s = { sm: 'text-xs', md: 'text-sm', lg: 'text-base' }[size];
  return (
    <div className={center ? 'text-center' : ''}>
      <div className={`${p} font-semibold leading-snug text-slate-900`} lang={state.lang === 'kz' ? 'kk' : 'ru'}>
        {primary}
      </div>
      {state.showBoth && (
        <div className={`${s} mt-0.5 leading-snug text-slate-500`} lang={state.lang === 'kz' ? 'ru' : 'kk'}>
          {secondary}
        </div>
      )}
    </div>
  );
}

export function Modal({ open, onClose, children }: { open: boolean; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm animate-fade" onClick={onClose} />
      <div role="dialog" aria-modal="true" className="relative w-full max-w-md animate-pop rounded-2xl bg-white p-6 shadow-xl">
        {children}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  text,
  onCancel,
  onConfirm,
  danger,
}: {
  open: boolean;
  text: string;
  onCancel: () => void;
  onConfirm: () => void;
  danger?: boolean;
}) {
  const tr = useT();
  return (
    <Modal open={open} onClose={onCancel}>
      <p className="text-slate-700">{text}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onCancel}>{tr('cancel')}</Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} data-testid="confirm-ok">
          {tr('confirm')}
        </Button>
      </div>
    </Modal>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 xl:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Segmented<T extends string | number>({
  value,
  options,
  onChange,
  testId,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  testId?: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" data-testid={testId}>
      {options.map((o) => (
        <button
          key={String(o.value)}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            o.value === value ? 'bg-brand-700 text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function formatInterval(ms: number, lang: 'kz' | 'ru'): string {
  const min = Math.round(ms / 60000);
  if (min < 60) return `${min} ${translate(lang, 'minutes')}`;
  const d = Math.round(ms / 86400000);
  if (d <= 1) return translate(lang, 'tomorrow');
  return `${d} ${translate(lang, 'days')}`;
}
