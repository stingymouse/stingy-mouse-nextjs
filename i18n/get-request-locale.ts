import { cookies } from "next/headers";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_KEY,
  readCookieLocale,
  type SupportedLocale,
} from "@/i18n/locale";

export async function getRequestLocale(): Promise<SupportedLocale> {
  const cookieStore = await cookies();
  return readCookieLocale(cookieStore.get(LOCALE_COOKIE_KEY)?.value) ?? DEFAULT_LOCALE;
}
