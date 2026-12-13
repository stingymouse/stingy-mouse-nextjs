"use client";

import React from "react";

import {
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
  const [preference, setPreference] = React.useState<ThemePreference>(() => {
    return readStoredTheme() ?? initialPreference;
  });
  const [systemDark, setSystemDark] = React.useState<boolean>(() => {
    if (typeof window === "undefined") {
      return initialResolved === "dark";
    }

    return readSystemDark();
  });

  const resolvedTheme = resolveTheme(preference, systemDark);

  React.useEffect(() => {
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
  }, []);

  const toggleTheme = React.useCallback(() => {
    setPreference((current) => {
      const currentResolved = resolveTheme(current, readSystemDark());
      return currentResolved === "dark" ? "light" : "dark";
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
