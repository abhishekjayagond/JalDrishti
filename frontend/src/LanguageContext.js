import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  TRANSLATIONS,
  NAV_TRANSLATIONS,
  OVERVIEW_TRANSLATIONS,
  MAP_TRANSLATIONS,
  FORECAST_TRANSLATIONS,
} from './translations';

export const STORAGE_KEY = 'jaldrishti_forecast_lang';

/**
 * Localizes observation dates and month names when Kannada mode is active.
 * Converts 'May 2025' -> 'ಮೇ 2025', '2025-05' -> 'ಮೇ 2025', etc.
 */
export function formatLocalizedDate(dateStr, lang = 'en') {
  if (!dateStr) return '';
  if (lang !== 'kn') return String(dateStr);

  const monthMap = {
    January: 'ಜನವರಿ', Jan: 'ಜನವರಿ',
    February: 'ಫೆಬ್ರವರಿ', Feb: 'ಫೆಬ್ರವರಿ',
    March: 'ಮಾರ್ಚ್', Mar: 'ಮಾರ್ಚ್',
    April: 'ಏಪ್ರಿಲ್', Apr: 'ಏಪ್ರಿಲ್',
    May: 'ಮೇ',
    June: 'ಜೂನ್', Jun: 'ಜೂನ್',
    July: 'ಜುಲೈ', Jul: 'ಜುಲೈ',
    August: 'ಆಗಸ್ಟ್', Aug: 'ಆಗಸ್ಟ್',
    September: 'ಸೆಪ್ಟೆಂಬರ್', Sep: 'ಸೆಪ್ಟೆಂಬರ್',
    October: 'ಅಕ್ಟೋಬರ್', Oct: 'ಅಕ್ಟೋಬರ್',
    November: 'ನವೆಂಬರ್', Nov: 'ನವೆಂಬರ್',
    December: 'ಡಿಸೆಂಬರ್', Dec: 'ಡಿಸೆಂಬರ್'
  };

  let result = String(dateStr);
  Object.keys(monthMap).forEach(m => {
    result = result.replace(new RegExp(`\\b${m}\\b`, 'g'), monthMap[m]);
  });

  const isoMatch = result.match(/^(\d{4})-(\d{2})(?:-(\d{2}))?$/);
  if (isoMatch) {
    const yr = isoMatch[1];
    const mo = parseInt(isoMatch[2], 10);
    const months = ['', 'ಜನವರಿ', 'ಫೆಬ್ರವರಿ', 'ಮಾರ್ಚ್', 'ಏಪ್ರಿಲ್', 'ಮೇ', 'ಜೂನ್', 'ಜುಲೈ', 'ಆಗಸ್ಟ್', 'ಸೆಪ್ಟೆಂಬರ್', 'ಅಕ್ಟೋಬರ್', 'ನವೆಂಬರ್', 'ಡಿಸೆಂಬರ್'];
    if (mo >= 1 && mo <= 12) {
      return `${months[mo]} ${yr}`;
    }
  }
  return result;
}

export const LanguageContext = createContext({
  lang: 'en',
  setLang: () => {},
  t: TRANSLATIONS.en,
  formatDate: (d) => formatLocalizedDate(d, 'en'),
});

export function LanguageProvider({ children, initialLang = null }) {
  const [lang, setLangState] = useState(() => {
    if (initialLang && (initialLang === 'en' || initialLang === 'kn')) {
      return initialLang;
    }
    try {
      if (typeof window !== 'undefined' && window.location && window.location.search) {
        const params = new URLSearchParams(window.location.search);
        const urlLang = params.get('lang');
        if (urlLang === 'kn' || urlLang === 'en') {
          return urlLang;
        }
      }
    } catch (e) {
      // URL parsing fallback
    }
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === 'kn' || saved === 'en') {
        return saved;
      }
    } catch (e) {
      // LocalStorage restricted or unavailable
    }
    return 'en';
  });

  const setLang = useCallback((newLang) => {
    const valid = newLang === 'kn' ? 'kn' : 'en';
    setLangState(valid);
    try {
      localStorage.setItem(STORAGE_KEY, valid);
    } catch (e) {
      // LocalStorage restricted or unavailable
    }
  }, []);

  // Sync external changes across tabs if any
  useEffect(() => {
    const handleStorage = (e) => {
      if (e.key === STORAGE_KEY && (e.newValue === 'en' || e.newValue === 'kn')) {
        setLangState(e.newValue);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const value = useMemo(() => ({
    lang,
    setLang,
    t: TRANSLATIONS[lang] || TRANSLATIONS.en,
    formatDate: (d) => formatLocalizedDate(d, lang),
  }), [lang, setLang]);

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: 'en',
      setLang: () => {},
      t: TRANSLATIONS.en,
      formatDate: (d) => formatLocalizedDate(d, 'en'),
    };
  }
  return ctx;
}

export {
  TRANSLATIONS,
  NAV_TRANSLATIONS,
  OVERVIEW_TRANSLATIONS,
  MAP_TRANSLATIONS,
  FORECAST_TRANSLATIONS,
};
