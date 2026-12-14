import { entityDetailEn } from "@/i18n/en/entity-detail";
import { entityDetailEs } from "@/i18n/es/entity-detail";
import { entityDetailJa } from "@/i18n/ja/entity-detail";
import { entityDetailZhHans } from "@/i18n/zh-Hans/entity-detail";
import { entityDetailZhHant } from "@/i18n/zh-Hant/entity-detail";
import type { SupportedLocale } from "@/i18n/locale";

export function getEntityDetailMessages(locale: SupportedLocale) {
  switch (locale) {
    case "es":
      return entityDetailEs;
    case "zh-Hant":
      return entityDetailZhHant;
    case "zh-Hans":
      return entityDetailZhHans;
    case "ja":
      return entityDetailJa;
    default:
      return entityDetailEn;
  }
}
