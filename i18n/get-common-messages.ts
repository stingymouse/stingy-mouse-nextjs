import { commonEn } from "@/i18n/en/common";
import { commonZhHant } from "@/i18n/zh-Hant/common";
import type { SupportedLocale } from "@/i18n/locale";

export function getCommonMessages(locale: SupportedLocale) {
  return locale === "zh-Hant" ? commonZhHant : commonEn;
}
