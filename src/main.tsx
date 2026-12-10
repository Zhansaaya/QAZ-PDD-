import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { StoreProvider } from './state/store';
import { SvgProvider } from './state/svg';
import { SessionProvider } from './state/session';
import { validateCatalog } from './data/catalog';
import './index.css';

const problems = validateCatalog();
if (problems.length) console.error('[QAZ PDD] catalog problems', problems);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <SvgProvider>
        <SessionProvider>
          <App />
        </SessionProvider>
      </SvgProvider>
    </StoreProvider>
  </StrictMode>,
);
