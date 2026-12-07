import React from 'react';
import ReactDOM from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { ToastProvider } from './components/ui';
import { initStore } from './api/store';
import { applyTheme } from './lib/theme';
import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/cinzel/700.css';
import '@fontsource/cinzel/900.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/600-italic.css';
import './styles.css';

applyTheme();

const withTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);

// Connect to the shared Turso database first (waits at most 8 s), then show the app.
withTimeout(initStore().catch(() => {}), 8000).finally(() => {
  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <HashRouter>
        <ToastProvider>
          <App />
        </ToastProvider>
      </HashRouter>
    </React.StrictMode>
  );
});
