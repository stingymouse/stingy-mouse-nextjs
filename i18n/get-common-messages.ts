import { commonEn } from "@/i18n/en/common";
import { commonEs } from "@/i18n/es/common";
import { commonJa } from "@/i18n/ja/common";
import { commonZhHans } from "@/i18n/zh-Hans/common";
import { commonZhHant } from "@/i18n/zh-Hant/common";
import type { SupportedLocale } from "@/i18n/locale";

export function getCommonMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return commonEs;
    case "zh-Hant":
      return commonZhHant;
    case "zh-Hans":
      return commonZhHans;
    case "ja":
      return commonJa;
    default:
      return commonEn;
  }
}
