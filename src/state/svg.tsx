import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { importSvgFromFile, loadSvgCatalog, type SvgCatalog } from '../lib/svgCatalog';

type Status = 'loading' | 'ready' | 'error';
interface Ctx {
  status: Status;
  catalog: SvgCatalog | null;
  reload: () => Promise<void>;
  importFile: (f: File) => Promise<SvgCatalog>;
}

const SvgCtx = createContext<Ctx | null>(null);

export function SvgProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>('loading');
  const [catalog, setCatalog] = useState<SvgCatalog | null>(null);

  const load = useCallback(async (force = false) => {
    setStatus('loading');
    const c = await loadSvgCatalog({ force });
    if (c) {
      setCatalog(c);
      setStatus('ready');
    } else {
      setStatus('error');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const importFile = useCallback(async (f: File) => {
    const c = await importSvgFromFile(f);
    setCatalog(c);
    setStatus('ready');
    return c;
  }, []);

  return (
    <SvgCtx.Provider value={{ status, catalog, reload: () => load(true), importFile }}>
      {/* Общая библиотека символов оригинальных знаков — должна быть в документе один раз */}
      {catalog?.library && (
        <svg
          aria-hidden="true"
          focusable="false"
          style={{ position: 'absolute', width: 0, height: 0, overflow: 'hidden' }}
          xmlns="http://www.w3.org/2000/svg"
          xmlnsXlink="http://www.w3.org/1999/xlink"
          dangerouslySetInnerHTML={{ __html: catalog.library }}
        />
      )}
      {children}
    </SvgCtx.Provider>
  );
}

export function useSvg(): Ctx {
  const c = useContext(SvgCtx);
  if (!c) throw new Error('SvgProvider missing');
  return c;
}
