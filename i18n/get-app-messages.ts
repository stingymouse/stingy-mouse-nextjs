import { appEn } from "@/i18n/en/app";
import { appZhHant } from "@/i18n/zh-Hant/app";
import type { SupportedLocale } from "@/i18n/locale";

export function getAppMessages(locale: SupportedLocale) {
  return locale === "zh-Hant" ? appZhHant : appEn;
}
