import type { ReactNode } from 'react';
import { BookOpen, ChartColumn, GraduationCap, Layers, LayoutDashboard, BookMarked, ListChecks, Settings, Star, TriangleAlert, RefreshCw, Signpost, Trophy, Scale, Ellipsis } from 'lucide-react';
import { useStore } from '../state/store';
import { useSvg } from '../state/svg';
import { navigate } from '../router';
import { useT } from './ui';
import { ct, type CKey } from '../course/strings';

/** Разделы «Дорожных знаков» — прежние режимы, адреса не изменились */
export const SIGN_PATHS = ['/signs', '/study', '/flash', '/cards', '/favorites', '/quiz', '/quiz/run', '/results'];

const NAV: { to: string; key: CKey; short?: CKey; icon: typeof Layers; match: string[]; mobile?: boolean }[] = [
  { to: '/', key: 'nav_home', icon: LayoutDashboard, match: ['/'] },
  { to: '/study', key: 'nav_signs', short: 'nav_signs_short', icon: Signpost, match: SIGN_PATHS },
  { to: '/course', key: 'nav_course', icon: GraduationCap, match: ['/course', '/course/module', '/course/lesson'] },
  { to: '/tests', key: 'nav_tests', icon: ListChecks, match: ['/tests', '/course/test'] },
  { to: '/exam', key: 'nav_exam', icon: Trophy, match: ['/exam'], mobile: false },
  { to: '/laws', key: 'nav_laws', icon: Scale, match: ['/laws'], mobile: false },
  { to: '/progress', key: 'nav_progress', icon: ChartColumn, match: ['/progress'], mobile: false },
  { to: '/more', key: 'nav_more', icon: Ellipsis, match: ['/more', '/exam', '/laws', '/progress', '/settings'], mobile: true },
];

const SIGN_TABS: { to: string; key: CKey; icon: typeof Layers; match: string[] }[] = [
  { to: '/study', key: 'tab_explain', icon: GraduationCap, match: ['/study'] },
  { to: '/flash', key: 'tab_flash', icon: Layers, match: ['/flash'] },
  { to: '/cards', key: 'tab_catalog', icon: BookMarked, match: ['/cards', '/signs'] },
  { to: '/favorites', key: 'tab_fav', icon: Star, match: ['/favorites'] },
  { to: '/quiz', key: 'tab_quiz', icon: ListChecks, match: ['/quiz', '/quiz/run', '/results'] },
];

function SignTabs({ path }: { path: string }) {
  const { state } = useStore();
  return (
    <div className="-mx-4 mb-5 overflow-x-auto px-4 sm:mx-0 sm:px-0" data-testid="sign-tabs">
      <div className="inline-flex min-w-max gap-1 rounded-xl bg-white p-1 shadow-card ring-1 ring-slate-200/80">
        {SIGN_TABS.map((t) => {
          const on = t.match.includes(path);
          return (
            <a
              key={t.to}
              href={`#${t.to}`}
              aria-current={on ? 'page' : undefined}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${on ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-50'}`}
            >
              <t.icon size={15} />
              {ct(state.lang, t.key)}
            </a>
          );
        })}
      </div>
    </div>
  );
}

function LangSwitch() {
  const { state, dispatch } = useStore();
  return (
    <div className="inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-semibold" role="group" aria-label="Language">
      {(['kz', 'ru'] as const).map((l) => (
        <button
          key={l}
          type="button"
          data-testid={`lang-${l}`}
          onClick={() => dispatch({ type: 'setLang', lang: l })}
          aria-pressed={state.lang === l}
          className={`rounded-md px-2.5 py-1 transition-colors ${state.lang === l ? 'bg-white text-brand-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}
        >
          {l === 'kz' ? 'Қазақша' : 'Русский'}
        </button>
      ))}
    </div>
  );
}

function ImagesBanner() {
  const { status, reload } = useSvg();
  const tr = useT();
  if (status === 'ready') return null;
  if (status === 'loading')
    return (
      <div className="mb-4 flex items-center gap-2 rounded-xl bg-brand-50 px-4 py-2.5 text-sm text-brand-800">
        <RefreshCw size={16} className="animate-spin" /> {tr('imagesLoading')}
      </div>
    );
  return (
    <div className="mb-4 flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center">
      <TriangleAlert size={18} className="shrink-0" />
      <span className="flex-1">{tr('imagesError')}</span>
      <div className="flex gap-2">
        <button className="font-semibold underline" onClick={() => void reload()}>
          {tr('retry')}
        </button>
        <button className="font-semibold underline" onClick={() => navigate('/settings')}>
          {tr('openSettings')}
        </button>
      </div>
    </div>
  );
}

export function Layout({ path, children }: { path: string; children: ReactNode }) {
  const tr = useT();
  const { state } = useStore();
  const c = (k: CKey) => ct(state.lang, k);
  const active = (m: string[]) => m.includes(path);
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Боковая панель */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <a href="#/" className="flex items-center gap-3 px-5 py-5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
            <BookOpen size={20} />
          </span>
          <span>
            <span className="block text-lg font-bold tracking-tight text-slate-900">QAZ PDD</span>
            <span className="block text-[11px] leading-tight text-slate-500">{c('course_title')} · {c('nav_signs')}</span>
          </span>
        </a>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.filter((n) => n.mobile !== true).map((n) => (
            <a
              key={n.to}
              href={`#${n.to}`}
              aria-current={active(n.match) ? 'page' : undefined}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active(n.match) ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <n.icon size={18} />
              {c(n.key)}
            </a>
          ))}
          <a
            href="#/settings"
            className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
              path === '/settings' ? 'bg-brand-50 text-brand-800' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            <Settings size={18} />
            {tr('nav_settings')}
          </a>
        </nav>
        <div className="border-t border-slate-100 p-4">
          <LangSwitch />
        </div>
      </aside>

      {/* Верхняя панель на мобильных */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <a href="#/" className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-700 text-white">
            <BookOpen size={16} />
          </span>
          <span className="font-bold text-slate-900">QAZ PDD</span>
        </a>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <a href="#/settings" aria-label={tr('nav_settings')} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
            <Settings size={18} />
          </a>
        </div>
      </header>

      <main className="lg:pl-60">
        <div key={path} className="mx-auto max-w-6xl animate-page px-4 pb-28 pt-6 sm:px-6 lg:px-8 lg:pb-8 lg:pt-6 xl:px-10">
          {SIGN_PATHS.includes(path) && <SignTabs path={path} />}
          <ImagesBanner />
          {children}
        </div>
      </main>

      {/* Нижняя навигация на мобильных */}
      <nav className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {NAV.filter((n) => n.mobile !== false).map((n) => (
          <a
            key={n.to}
            href={`#${n.to}`}
            className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium ${active(n.match) ? 'text-brand-700' : 'text-slate-500'}`}
          >
            <n.icon size={20} />
            <span className="max-w-full truncate px-0.5">{c(n.short ?? n.key)}</span>
          </a>
        ))}
      </nav>
    </div>
  );
}
