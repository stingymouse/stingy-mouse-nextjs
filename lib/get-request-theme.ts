import { cookies } from "next/headers";

import {
  THEME_COOKIE_KEY,
  normalizeThemePreference,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme-tokens";

export async function getRequestTheme(): Promise<{
  preference: ThemePreference;
  initialResolved: ResolvedTheme;
}> {
  const cookieStore = await cookies();
  const preference =
    normalizeThemePreference(cookieStore.get(THEME_COOKIE_KEY)?.value) ?? "system";
  const initialResolved: ResolvedTheme = preference === "dark" ? "dark" : "light";

  return { preference, initialResolved };
}
