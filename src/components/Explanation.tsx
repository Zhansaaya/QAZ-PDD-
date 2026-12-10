import { ChevronDown } from 'lucide-react';
import type { Sign } from '../types';
import { useStore } from '../state/store';
import { explain } from '../lib/explain';
import { useT } from './ui';

/** Официальное значение знака по ПДД РК (без пересказа) */
export function Explanation({ sign, compact = false }: { sign: Sign; compact?: boolean }) {
  const { state } = useStore();
  const tr = useT();
  const ex = explain(sign, state.lang);
  const langAttr = state.lang === 'kz' ? 'kk' : 'ru';
  const otherAttr = state.lang === 'kz' ? 'ru' : 'kk';

  return (
    <div className="space-y-3" data-testid="explanation">
      {ex.temporary && (
        <span className="inline-flex rounded-md bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{tr('temporaryNote')}</span>
      )}

      {ex.text ? (
        <div>
          <p className={`${compact ? 'text-sm' : 'text-base'} leading-relaxed text-slate-800`} lang={langAttr} data-testid="explanation-text">
            {ex.text}
          </p>
          {state.showBoth && ex.other && (
            <p className="mt-2 border-l-2 border-slate-200 pl-3 text-sm leading-relaxed text-slate-500" lang={otherAttr}>
              <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-400">{tr('otherLang')}</span>
              {ex.other}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {ex.categoryIntro ? (
            <>
              <p className="text-xs text-slate-500">{tr('nameOnlyNote')}</p>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="mb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{tr('categoryMeaning')}</div>
                <p className="text-sm leading-relaxed text-slate-700" lang={langAttr}>
                  {ex.categoryIntro}
                </p>
              </div>
            </>
          ) : (
            <p className="text-sm text-slate-500">{tr('noPddNote')}</p>
          )}
        </div>
      )}

      {ex.pdd && <p className="text-xs text-slate-400">{tr('pddNumber', { n: ex.pdd })}</p>}

      {ex.notes.length > 0 && (
        <details className="group rounded-xl border border-slate-200 bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900">
            {tr('moreFromPdd')}
            <ChevronDown size={16} className="transition-transform group-open:rotate-180" />
          </summary>
          <ul className="space-y-2 border-t border-slate-100 px-3 py-2.5 text-[13px] leading-relaxed text-slate-600" lang={langAttr}>
            {ex.notes.map((n, i) => (
              <li key={i}>{n}</li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
