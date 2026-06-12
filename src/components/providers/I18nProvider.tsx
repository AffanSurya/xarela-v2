"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";

type Dictionary = Record<string, unknown>;
export type Locale = "en" | "id";

interface I18nContextType {
  dictionary: Dictionary;
  locale: Locale;
  setLocale: (newLocale: Locale) => void;
  t: (keyPath: string) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

export function I18nProvider({ 
  children, 
  initialDictionary, 
  initialLocale 
}: { 
  children: ReactNode; 
  initialDictionary: Dictionary; 
  initialLocale: Locale; 
}) {
  const [dictionary] = useState<Dictionary>(initialDictionary);
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = (newLocale: Locale) => {
    // Set cookie valid for 1 year
    document.cookie = `NEXT_LOCALE=${newLocale}; path=/; max-age=31536000`;
    setLocaleState(newLocale);
    
    // Refresh to let the server re-render with the new locale
    window.location.reload();
  };

  const t = (keyPath: string) => {
    const keys = keyPath.split(".");
    let current: unknown = dictionary;
    for (const key of keys) {
      if (current && typeof current === "object" && key in current) {
        current = (current as Record<string, unknown>)[key];
      } else {
        return keyPath; // fallback to key path if missing
      }
    }
    return typeof current === "string" ? current : keyPath;
  };

  return (
    <I18nContext.Provider value={{ dictionary, locale, setLocale, t }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error("useI18n must be used within an I18nProvider");
  }
  return context;
}
