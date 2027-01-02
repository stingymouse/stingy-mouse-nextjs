"use client";

import React from "react";

import {
  applyThemeToDocument,
  persistTheme,
  readStoredTheme,
  resolveTheme,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme-tokens";

type ThemeContextValue = {
  preference: ThemePreference;
  resolvedTheme: ResolvedTheme;
  isDark: boolean;
  setTheme: (next: ThemePreference) => void;
  toggleTheme: () => void;
};

const ThemeContext = React.createContext<ThemeContextValue | null>(null);

function readSystemDark() {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function ThemeProvider({
  children,
  initialPreference = "system",
  initialResolved = "light",
}: {
  children: React.ReactNode;
  initialPreference?: ThemePreference;
  initialResolved?: ResolvedTheme;
}) {
  // Hydration renders must match the server exactly, so both initializers use
  // only the server-derived props. Reading localStorage / matchMedia here
  // would make the client tree diverge from the SSR tree for users whose OS
  // theme differs from the cookie-derived theme (React hydration mismatch),
  // so they are synced in the mount effect below instead.
  const [preference, setPreference] = React.useState<ThemePreference>(initialPreference);
  const [systemDark, setSystemDark] = React.useState<boolean>(initialResolved === "dark");

  const resolvedTheme = resolveTheme(preference, systemDark);

  /* eslint-disable react-hooks/set-state-in-effect --
     One-time post-mount sync of client-only sources (localStorage, matchMedia)
     into state. The single cascading render this causes is intentional: it
     keeps the hydration render identical to the server tree so OS-dark users
     don't trigger React hydration mismatches (see issue #53). */
  React.useEffect(() => {
    const stored = readStoredTheme();
    const nextPref = stored ?? initialPreference;
    const nextSystemDark = readSystemDark();
    if (stored) {
      setPreference((current) => (current === stored ? current : stored));
    }
    setSystemDark(nextSystemDark);
    applyThemeToDocument(resolveTheme(nextPref, nextSystemDark));
  }, [initialPreference]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const hasPersistedRef = React.useRef(false);
  React.useEffect(() => {
    if (!hasPersistedRef.current) {
      hasPersistedRef.current = true;
      return;
    }

    persistTheme(preference, resolvedTheme);
  }, [preference, resolvedTheme]);

  React.useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemDark(event.matches);
    };

    media.addEventListener("change", handleChange);
    return () => media.removeEventListener("change", handleChange);
  }, []);

  React.useEffect(() => {
    const onStorage = () => {
      const next = readStoredTheme();
      if (next) {
        setPreference(next);
      }
    };

    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = React.useCallback((next: ThemePreference) => {
    setPreference(next);
    persistTheme(next, resolveTheme(next, readSystemDark()));
  }, []);

  const toggleTheme = React.useCallback(() => {
    setPreference((current) => {
      const sysDark = readSystemDark();
      const currentResolved = resolveTheme(current, sysDark);
      const next: ThemePreference = currentResolved === "dark" ? "light" : "dark";
      persistTheme(next, next);
      return next;
    });
  }, []);

  const value = React.useMemo<ThemeContextValue>(
    () => ({
      preference,
      resolvedTheme,
      isDark: resolvedTheme === "dark",
      setTheme,
      toggleTheme,
    }),
    [preference, resolvedTheme, setTheme, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

const FALLBACK_THEME_VALUE: ThemeContextValue = {
  preference: "light",
  resolvedTheme: "light",
  isDark: false,
  setTheme: () => {},
  toggleTheme: () => {},
};

export function useTheme() {
  const context = React.useContext(ThemeContext);
  return context ?? FALLBACK_THEME_VALUE;
}
