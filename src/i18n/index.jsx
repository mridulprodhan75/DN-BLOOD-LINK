import { createContext, useContext, useState, useEffect } from 'react';
import { bn } from './bn.js';
import { en } from './en.js';

const dict = { bn, en };
const LangCtx = createContext(null);
export const useLang = () => useContext(LangCtx);

export function LangProvider({ children }) {
  const [lang, setLang] = useState(() => {
    try { return localStorage.getItem('lang') || 'bn'; } catch { return 'bn'; }
  });
  useEffect(() => {
    document.documentElement.lang = lang;
    try { localStorage.setItem('lang', lang); } catch { /* ignore */ }
  }, [lang]);
  const t = (key) => dict[lang][key] ?? dict.en[key] ?? key;
  return <LangCtx.Provider value={{ lang, setLang, t }}>{children}</LangCtx.Provider>;
}
