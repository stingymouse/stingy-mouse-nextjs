import { describe, expect, it } from "vitest";

import { getAppMessages } from "./get-app-messages";
import { getCommonMessages } from "./get-common-messages";
import { getEntityDetailMessages } from "./get-entity-detail-messages";
import { getNewsDetailMessages } from "./get-news-detail-messages";
import { SUPPORTED_LOCALES } from "./locale";

function collectShapeKeys(value: unknown, prefix = ""): string[] {
  if (Array.isArray(value)) {
    return [`${prefix}[len=${value.length}]`];
  }

  if (typeof value === "function") {
    return [`${prefix}(fn:${value.length})`];
  }

  if (value && typeof value === "object") {
    return Object.keys(value as Record<string, unknown>)
      .sort()
      .flatMap((key) =>
        collectShapeKeys(
          (value as Record<string, unknown>)[key],
          prefix ? `${prefix}.${key}` : key,
        ),
      );
  }

  return [prefix];
}

describe("i18n dictionary parity across all 5 locales", () => {
  const enCommon = collectShapeKeys(getCommonMessages("en"));
  const enApp = collectShapeKeys(getAppMessages("en"));
  const enEntity = collectShapeKeys(getEntityDetailMessages("en"));
  const enNews = collectShapeKeys(getNewsDetailMessages("en"));

  for (const { value: locale } of SUPPORTED_LOCALES) {
    it(`matches English key structure for ${locale}`, () => {
      expect(collectShapeKeys(getCommonMessages(locale))).toEqual(enCommon);
      expect(collectShapeKeys(getAppMessages(locale))).toEqual(enApp);
      expect(collectShapeKeys(getEntityDetailMessages(locale))).toEqual(enEntity);
      expect(collectShapeKeys(getNewsDetailMessages(locale))).toEqual(enNews);
    });
  }
});
