import { describe, expect, it } from "vitest";

import { formatMessage } from "./format";
import { getAdminMessages } from "./get-admin-messages";
import { getAppMessages } from "./get-app-messages";
import { getCommonMessages } from "./get-common-messages";
import { getEntityDetailMessages } from "./get-entity-detail-messages";
import { getNewsDetailMessages } from "./get-news-detail-messages";
import { getProgramMessages } from "./get-program-messages";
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

function collectPlaceholderMap(
  value: unknown,
  prefix = "",
  acc: Record<string, string[]> = {},
): Record<string, string[]> {
  if (typeof value === "string") {
    const matches = Array.from(value.matchAll(/\{(\w+)\}/g), (match) => match[1]);
    if (matches.length > 0) {
      acc[prefix] = Array.from(new Set(matches)).sort();
    }
    return acc;
  }

  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      collectPlaceholderMap(entry, `${prefix}[${index}]`, acc);
    });
    return acc;
  }

  if (value && typeof value === "object") {
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      collectPlaceholderMap(
        (value as Record<string, unknown>)[key],
        prefix ? `${prefix}.${key}` : key,
        acc,
      );
    }
  }

  return acc;
}

describe("i18n dictionary parity across all 5 locales", () => {
  const enCommon = collectShapeKeys(getCommonMessages("en"));
  const enApp = collectShapeKeys(getAppMessages("en"));
  const enEntity = collectShapeKeys(getEntityDetailMessages("en"));
  const enNews = collectShapeKeys(getNewsDetailMessages("en"));
  const enPrograms = collectShapeKeys(getProgramMessages("en"));
  const enAdmin = collectShapeKeys(getAdminMessages("en"));

  const enCommonPlaceholders = collectPlaceholderMap(getCommonMessages("en"));
  const enAppPlaceholders = collectPlaceholderMap(getAppMessages("en"));
  const enEntityPlaceholders = collectPlaceholderMap(getEntityDetailMessages("en"));
  const enProgramsPlaceholders = collectPlaceholderMap(getProgramMessages("en"));
  const enAdminPlaceholders = collectPlaceholderMap(getAdminMessages("en"));

  for (const { value: locale } of SUPPORTED_LOCALES) {
    it(`matches English key structure and placeholders for ${locale}`, () => {
      const common = getCommonMessages(locale);
      const app = getAppMessages(locale);
      const entity = getEntityDetailMessages(locale);
      const news = getNewsDetailMessages(locale);
      const programs = getProgramMessages(locale);
      const admin = getAdminMessages(locale);

      expect(collectShapeKeys(common)).toEqual(enCommon);
      expect(collectShapeKeys(app)).toEqual(enApp);
      expect(collectShapeKeys(entity)).toEqual(enEntity);
      expect(collectShapeKeys(news)).toEqual(enNews);
      expect(collectShapeKeys(programs)).toEqual(enPrograms);
      expect(collectShapeKeys(admin)).toEqual(enAdmin);

      expect(collectPlaceholderMap(common)).toEqual(enCommonPlaceholders);
      expect(collectPlaceholderMap(app)).toEqual(enAppPlaceholders);
      expect(collectPlaceholderMap(entity)).toEqual(enEntityPlaceholders);
      expect(collectPlaceholderMap(programs)).toEqual(enProgramsPlaceholders);
      expect(collectPlaceholderMap(admin)).toEqual(enAdminPlaceholders);
    });
  }
});

describe("formatMessage", () => {
  it("replaces provided placeholders and preserves unmatched tokens", () => {
    expect(
      formatMessage("Save {amount} on {count} items ({missing})", {
        amount: "$15.00",
        count: 2,
      }),
    ).toBe("Save $15.00 on 2 items ({missing})");
  });
});
