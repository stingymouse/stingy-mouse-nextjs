"use client";

import React from "react";

import {
  DEFAULT_LOCALE,
  persistLocale,
  readDocumentLocale,
  readStoredLocale,
  type SupportedLocale,
} from "@/i18n/locale";

type LocaleContextValue = {
  locale: SupportedLocale;
  setLocale: (locale: SupportedLocale) => void;
};

const LocaleContext = React.createContext<LocaleContextValue | null>(null);

export function LocaleProvider({
  children,
  initialLocale,
}: {
  children: React.ReactNode;
  initialLocale?: SupportedLocale;
}) {
  // Keep hydration identical to SSR; sync client-only storage/browser locale post-mount.
  const [locale, setLocaleState] = React.useState<SupportedLocale>(
    initialLocale ?? DEFAULT_LOCALE,
  );

  /* eslint-disable react-hooks/set-state-in-effect --
     One-time post-mount sync of client-only storage into state so hydration
     matches the server-rendered tree. Browser-language auto-detection is
     intentionally absent: English is the default until the visitor picks a
     language, and their explicit choice (stored locale) always wins. */
  React.useEffect(() => {
    const clientLocale =
      readStoredLocale() ?? readDocumentLocale() ?? initialLocale ?? DEFAULT_LOCALE;
    setLocaleState((current) => (current === clientLocale ? current : clientLocale));
  }, [initialLocale]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const hasPersistedRef = React.useRef(false);
  React.useEffect(() => {
    if (!hasPersistedRef.current) {
      hasPersistedRef.current = true;
      return;
    }

    persistLocale(locale);
  }, [locale]);

  React.useEffect(() => {
    const onStorage = () => {
      const nextLocale = readStoredLocale();
      if (nextLocale) {
        setLocaleState(nextLocale);
      }
    };

    const onCustom = (event: Event) => {
      const detail = (event as CustomEvent<{ locale?: SupportedLocale }>).detail;
      if (detail?.locale) {
        setLocaleState(detail.locale);
      }
    };

    window.addEventListener("storage", onStorage);
    window.addEventListener("stingymouse:locale-change", onCustom as EventListener);

    return () => {
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("stingymouse:locale-change", onCustom as EventListener);
    };
  }, []);

  const setLocale = React.useCallback((nextLocale: SupportedLocale) => {
    setLocaleState(nextLocale);
    persistLocale(nextLocale);
  }, []);

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = React.useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used within LocaleProvider.");
  }

  return context;
}

export function useLocaleOrDefault() {
  return React.useContext(LocaleContext)?.locale ?? DEFAULT_LOCALE;
}
