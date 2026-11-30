import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {consoleLogger} from './utils/consoleLogger';
import App from './App.tsx';
import {ErrorBoundary} from './components/ErrorBoundary.tsx';
import './index.css';

consoleLogger.init();

function loadOptionalGoogleFonts(): void {
  if (typeof document === 'undefined' || typeof navigator === 'undefined') return;
  if (navigator.onLine === false) return;
  const href =
    'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap';
  if (document.querySelector(`link[href="${href}"]`)) return;

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = href;
  link.crossOrigin = 'anonymous';
  link.onerror = () => {
    link.remove();
  };
  document.head.appendChild(link);
}

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </StrictMode>
  );
  window.setTimeout(loadOptionalGoogleFonts, 0);
}
