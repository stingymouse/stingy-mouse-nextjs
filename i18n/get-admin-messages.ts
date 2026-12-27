import { adminEn } from "@/i18n/en/admin";
import { adminEs } from "@/i18n/es/admin";
import { adminJa } from "@/i18n/ja/admin";
import { adminZhHans } from "@/i18n/zh-Hans/admin";
import { adminZhHant } from "@/i18n/zh-Hant/admin";
import type { SupportedLocale } from "@/i18n/locale";

export function getAdminMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return adminEs;
    case "zh-Hant":
      return adminZhHant;
    case "zh-Hans":
      return adminZhHans;
    case "ja":
      return adminJa;
    default:
      return adminEn;
  }
}
