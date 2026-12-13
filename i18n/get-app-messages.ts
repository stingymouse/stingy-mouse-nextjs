import { appEn } from "@/i18n/en/app";
import { appEs } from "@/i18n/es/app";
import { appJa } from "@/i18n/ja/app";
import { appZhHans } from "@/i18n/zh-Hans/app";
import { appZhHant } from "@/i18n/zh-Hant/app";
import type { SupportedLocale } from "@/i18n/locale";

export function getAppMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return appEs;
    case "zh-Hant":
      return appZhHant;
    case "zh-Hans":
      return appZhHans;
    case "ja":
      return appJa;
    default:
      return appEn;
  }
}
