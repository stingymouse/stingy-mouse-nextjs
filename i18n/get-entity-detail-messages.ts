import { entityDetailEn } from "@/i18n/en/entity-detail";
import { entityDetailZhHant } from "@/i18n/zh-Hant/entity-detail";
import type { SupportedLocale } from "@/i18n/locale";

export function getEntityDetailMessages(locale: SupportedLocale) {
  return locale === "zh-Hant" ? entityDetailZhHant : entityDetailEn;
}
