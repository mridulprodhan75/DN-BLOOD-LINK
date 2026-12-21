import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, MemoryRouter } from 'react-router-dom';

// Single-file demo build (opened from disk) needs hash routing; the Vercel build uses normal URLs.
const Router = import.meta.env.VITE_MEMORY ? MemoryRouter : import.meta.env.VITE_HASH ? HashRouter : BrowserRouter;
import App from './App.jsx';
import { LangProvider } from './i18n/index.jsx';
import { AuthProvider } from './lib/auth.jsx';
import './styles.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <Router>
      <LangProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </LangProvider>
    </Router>
  </React.StrictMode>
);
