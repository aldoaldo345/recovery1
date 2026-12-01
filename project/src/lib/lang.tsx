import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { type Lang, translate } from './i18n';

type LanguageContextType = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string, vars?: Record<string, string>) => string;
};

const LanguageContext = createContext<LanguageContextType | null>(null);

const STORAGE_KEY = 'btc-recovery-lang';

function detectInitialLang(): Lang {
  const stored = localStorage.getItem(STORAGE_KEY) as Lang | null;
  if (stored === 'it' || stored === 'en' || stored === 'fr' || stored === 'es') return stored;
  const browser = navigator.language.slice(0, 2).toLowerCase();
  if (browser === 'en' || browser === 'fr' || browser === 'es') return browser as Lang;
  return 'it';
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => detectInitialLang());

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, lang);
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = (l: Lang) => setLangState(l);

  const t = (key: string, vars?: Record<string, string>) => translate(lang, key, vars);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLang must be used within LanguageProvider');
  return ctx;
}
