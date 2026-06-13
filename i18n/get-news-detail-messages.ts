import { newsDetailEn } from "@/i18n/en/news-detail";
import { newsDetailZhHant } from "@/i18n/zh-Hant/news-detail";
import type { SupportedLocale } from "@/i18n/locale";

export function getNewsDetailMessages(locale: SupportedLocale) {
  return locale === "zh-Hant" ? newsDetailZhHant : newsDetailEn;
}
