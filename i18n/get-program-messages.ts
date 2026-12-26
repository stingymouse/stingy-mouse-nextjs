import { programsEn } from "@/i18n/en/programs";
import { programsEs } from "@/i18n/es/programs";
import { programsJa } from "@/i18n/ja/programs";
import { programsZhHans } from "@/i18n/zh-Hans/programs";
import { programsZhHant } from "@/i18n/zh-Hant/programs";
import type { SupportedLocale } from "@/i18n/locale";

export function getProgramMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return programsEs;
    case "zh-Hant":
      return programsZhHant;
    case "zh-Hans":
      return programsZhHans;
    case "ja":
      return programsJa;
    default:
      return programsEn;
  }
}
