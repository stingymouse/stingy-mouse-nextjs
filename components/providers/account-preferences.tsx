"use client";

import React from "react";

import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { fetchBackendWithAuth } from "@/lib/auth-backend-client";
import { normalizeThemePreference, type ThemePreference } from "@/lib/theme-tokens";
import { normalizeLocale, type SupportedLocale } from "@/i18n/locale";

/**
 * Keeps theme and language in sync with the signed-in account.
 *
 * Guests keep their preferences in localStorage (handled by the theme/locale
 * providers themselves). Signed-in users mirror them onto the account so every
 * device agrees: on sign-in the account values are applied (account wins over
 * local storage), and subsequent changes are pushed back via PUT /user/profile.
 *
 * This component renders nothing; it only runs effects.
 */
export function AccountPreferences() {
  const { user, profile } = useAuth();
  const { preference, setTheme } = useTheme();
  const { locale, setLocale } = useLocale();

  const identity = React.useMemo(() => {
    if (typeof profile?.pkey === "string") {
      return profile.pkey;
    }
    return user?.uid ?? null;
  }, [profile, user]);

  // Account values applied at sign-in, plus whether the provider state has
  // caught up to them yet. Without the synced gate, the push effect would
  // observe the stale pre-apply preference/locale and briefly push the local
  // values over the account ones before the re-render arrives.
  const appliedRef = React.useRef<{
    identity?: string;
    theme?: ThemePreference;
    language?: SupportedLocale;
    synced?: boolean;
  }>({});
  const lastPushedRef = React.useRef<{ theme?: ThemePreference; language?: SupportedLocale }>({});

  // Apply account preferences once per signed-in identity.
  React.useEffect(() => {
    if (!identity || !profile || appliedRef.current.identity === identity) {
      return;
    }

    const theme = normalizeThemePreference(
      typeof profile.theme === "string" ? profile.theme : null,
    );
    const language = normalizeLocale(
      typeof profile.language === "string" ? profile.language : null,
    );

    if (theme) {
      setTheme(theme);
    }
    if (language) {
      setLocale(language);
    }

    // Treat the account as holding the applied values (or the current local
    // values when the account had no override), so the catch-up check below
    // does not mistake the pre-apply state for a user change.
    appliedRef.current = {
      identity,
      theme: theme ?? preference,
      language: language ?? locale,
      synced: false,
    };
    lastPushedRef.current = { ...appliedRef.current };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- preference/locale are
    // intentionally read once at sign-in; re-running on every local change would
    // fight the user's choices.
  }, [identity, profile, setTheme, setLocale]);

  // Push local changes onto the account while signed in.
  React.useEffect(() => {
    const applied = appliedRef.current;
    if (!user || !identity || applied.identity !== identity) {
      return;
    }
    if (!applied.synced) {
      if (preference === applied.theme && locale === applied.language) {
        applied.synced = true;
      } else {
        // Provider state has not caught up to the applied account values yet.
        return;
      }
    }
    if (preference === lastPushedRef.current.theme && locale === lastPushedRef.current.language) {
      return;
    }
    lastPushedRef.current = { theme: preference, language: locale };
    void fetchBackendWithAuth("/user/profile", {
      method: "PUT",
      body: JSON.stringify({ theme: preference, language: locale }),
    });
  }, [user, identity, preference, locale]);

  return null;
}