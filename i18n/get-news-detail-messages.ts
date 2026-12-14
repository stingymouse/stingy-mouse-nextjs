import { newsDetailEn } from "@/i18n/en/news-detail";
import { newsDetailEs } from "@/i18n/es/news-detail";
import { newsDetailJa } from "@/i18n/ja/news-detail";
import { newsDetailZhHans } from "@/i18n/zh-Hans/news-detail";
import { newsDetailZhHant } from "@/i18n/zh-Hant/news-detail";
import type { SupportedLocale } from "@/i18n/locale";

export function getNewsDetailMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return newsDetailEs;
    case "zh-Hant":
      return newsDetailZhHant;
    case "zh-Hans":
      return newsDetailZhHans;
    case "ja":
      return newsDetailJa;
    default:
      return newsDetailEn;
  }
}
