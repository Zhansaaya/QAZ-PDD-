import { useRef, useState } from 'react';
import { Download, FileUp, Keyboard, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useStore } from '../state/store';
import { useSvg } from '../state/svg';
import { exportState, parseImport } from '../lib/storage';
import { SIGNS, catalog } from '../data/catalog';
import { SOURCE_URL } from '../lib/svgCatalog';
import { Button, Card, ConfirmDialog, PageHeader, Segmented, useT } from './ui';
import type { Lang } from '../types';

export function Settings() {
  const { state, dispatch } = useStore();
  const svg = useSvg();
  const tr = useT();
  const fileRef = useRef<HTMLInputElement>(null);
  const catRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const doExport = () => {
    const blob = new Blob([exportState(state)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `qaz-pdd-progress-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const doImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const s = parseImport(await f.text());
      dispatch({ type: 'hydrate', state: s });
      setMsg({ ok: true, text: tr('importOk') });
    } catch {
      setMsg({ ok: false, text: tr('importFail') });
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const doImportCatalog = async (f: File | undefined) => {
    if (!f) return;
    try {
      const c = await svg.importFile(f);
      setMsg({ ok: true, text: `${tr('catalogImages')}: ${Object.keys(c.svgs).length}/${SIGNS.length}` });
    } catch {
      setMsg({ ok: false, text: tr('imagesError') });
    }
    if (catRef.current) catRef.current.value = '';
  };

  const imgCount = svg.catalog ? Object.keys(svg.catalog.svgs).length : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={tr('nav_settings')} />

      {msg && (
        <div className={`rounded-xl px-4 py-3 text-sm ${msg.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-red-50 text-red-800'}`} data-testid="settings-msg">
          {msg.text}
        </div>
      )}

      <Card className="space-y-5 p-6">
        <div>
          <h2 className="mb-3 text-sm font-semibold text-slate-900">{tr('language')}</h2>
          <Segmented<Lang>
            value={state.lang}
            onChange={(l) => dispatch({ type: 'setLang', lang: l })}
            options={[
              { value: 'kz', label: 'Қазақша' },
              { value: 'ru', label: 'Русский' },
            ]}
          />
        </div>
        <label className="flex cursor-pointer items-center justify-between gap-4">
          <span className="text-sm font-medium text-slate-700">{tr('showBoth')}</span>
          <input
            type="checkbox"
            className="h-5 w-5 accent-brand-700"
            checked={state.showBoth}
            onChange={(e) => dispatch({ type: 'setShowBoth', value: e.target.checked })}
            data-testid="toggle-both"
          />
        </label>
        <div className="flex gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
          <Keyboard size={16} className="shrink-0" /> {tr('keysHelp')}
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-sm font-semibold text-slate-900">{tr('data')}</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={doExport} data-testid="btn-export">
            <Download size={16} /> {tr('exportJson')}
          </Button>
          <Button onClick={() => fileRef.current?.click()}>
            <Upload size={16} /> {tr('importJson')}
          </Button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" data-testid="import-input" onChange={(e) => void doImport(e.target.files?.[0])} />
          <Button variant="danger" onClick={() => setConfirmReset(true)} data-testid="btn-reset">
            <Trash2 size={16} /> {tr('reset')}
          </Button>
        </div>
      </Card>

      <Card className="space-y-4 p-6">
        <h2 className="text-sm font-semibold text-slate-900">{tr('catalogTitle')}</h2>
        <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{tr('catalogSigns')}</dt>
            <dd className="text-lg font-bold text-slate-900">{SIGNS.length}</dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{tr('catalogImages')}</dt>
            <dd className="text-lg font-bold text-slate-900" data-testid="img-count">
              {imgCount}/{SIGNS.length}
            </dd>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <dt className="text-xs text-slate-500">{tr('catalogSource')}</dt>
            <dd className="text-sm font-semibold text-slate-900">{svg.catalog ? tr(`src_${svg.catalog.source}` as const) : '—'}</dd>
          </div>
        </dl>
        <p className="text-xs leading-relaxed text-slate-500">
          {tr('sourceLabel')}:{' '}
          <a href={SOURCE_URL} target="_blank" rel="noreferrer" className="text-brand-700 underline">
            {SOURCE_URL}
          </a>{' '}
          · {catalog.sourceNote} · {catalog.importedAt}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => void svg.reload()} disabled={svg.status === 'loading'}>
            <RefreshCw size={16} className={svg.status === 'loading' ? 'animate-spin' : ''} /> {tr('reloadCatalog')}
          </Button>
          <Button onClick={() => catRef.current?.click()}>
            <FileUp size={16} /> {tr('importCatalog')}
          </Button>
          <input ref={catRef} type="file" accept=".html,.htm,.json,text/html" className="hidden" data-testid="catalog-input" onChange={(e) => void doImportCatalog(e.target.files?.[0])} />
        </div>
        <p className="text-xs text-slate-500">{tr('importCatalogHint')}</p>
      </Card>

      <ConfirmDialog
        open={confirmReset}
        danger
        text={tr('resetConfirm')}
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          dispatch({ type: 'reset' });
          setConfirmReset(false);
          setMsg({ ok: true, text: tr('resetDone') });
        }}
      />
    </div>
  );
}
