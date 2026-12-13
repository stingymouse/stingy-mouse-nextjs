import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  getIntlLocale,
  normalizeLocale,
  readCookieLocale,
  readDocumentLocale,
  readStoredLocale,
} from "./locale";

describe("locale", () => {
  describe("constants", () => {
    it("supports English, Spanish, Traditional Chinese, Simplified Chinese, and Japanese", () => {
      expect(SUPPORTED_LOCALES.map((entry) => entry.value)).toEqual([
        "en",
        "es",
        "zh-Hant",
        "zh-Hans",
        "ja",
      ]);
      expect(DEFAULT_LOCALE).toBe("en");
    });

    it("uses the same key for storage and cookie", () => {
      expect(LOCALE_STORAGE_KEY).toBe("stingymouse.locale");
      expect(LOCALE_COOKIE_KEY).toBe("stingymouse.locale");
    });

    it("resolves BCP-47 Intl locales cleanly", () => {
      expect(getIntlLocale("en")).toBe("en-US");
      expect(getIntlLocale("es")).toBe("es-ES");
      expect(getIntlLocale("zh-Hant")).toBe("zh-TW");
      expect(getIntlLocale("zh-Hans")).toBe("zh-CN");
      expect(getIntlLocale("ja")).toBe("ja-JP");
    });
  });

  describe("normalizeLocale", () => {
    it("returns null for empty or unsupported inputs", () => {
      expect(normalizeLocale(null)).toBeNull();
      expect(normalizeLocale(undefined)).toBeNull();
      expect(normalizeLocale("")).toBeNull();
      expect(normalizeLocale("fr")).toBeNull();
      expect(normalizeLocale("de-DE")).toBeNull();
    });

    it("normalizes English, Spanish, Traditional/Simplified Chinese, and Japanese variants", () => {
      expect(normalizeLocale("en")).toBe("en");
      expect(normalizeLocale("en-US")).toBe("en");
      expect(normalizeLocale("en-GB")).toBe("en");

      expect(normalizeLocale("es")).toBe("es");
      expect(normalizeLocale("es-MX")).toBe("es");
      expect(normalizeLocale("es-ES")).toBe("es");

      expect(normalizeLocale("zh-Hant")).toBe("zh-Hant");
      expect(normalizeLocale("zh-TW")).toBe("zh-Hant");
      expect(normalizeLocale("zh-HK")).toBe("zh-Hant");
      expect(normalizeLocale("zh-MO")).toBe("zh-Hant");

      expect(normalizeLocale("zh-Hans")).toBe("zh-Hans");
      expect(normalizeLocale("zh-CN")).toBe("zh-Hans");
      expect(normalizeLocale("zh-SG")).toBe("zh-Hans");
      expect(normalizeLocale("zh")).toBe("zh-Hans");

      expect(normalizeLocale("ja")).toBe("ja");
      expect(normalizeLocale("ja-JP")).toBe("ja");
    });
  });

  describe("readCookieLocale", () => {
    it("delegates to normalizeLocale", () => {
      expect(readCookieLocale("en")).toBe("en");
      expect(readCookieLocale("es-ES")).toBe("es");
      expect(readCookieLocale("zh-TW")).toBe("zh-Hant");
      expect(readCookieLocale("zh-CN")).toBe("zh-Hans");
      expect(readCookieLocale("ja-JP")).toBe("ja");
      expect(readCookieLocale(null)).toBeNull();
      expect(readCookieLocale("invalid")).toBeNull();
    });
  });

  describe("readStoredLocale", () => {
    it("returns null or a supported locale in jsdom", () => {
      const result = readStoredLocale();
      expect(
        result === null ||
          SUPPORTED_LOCALES.some((entry) => entry.value === result),
      ).toBe(true);
    });
  });

  describe("readDocumentLocale", () => {
    it("returns the normalized locale when documentElement.lang is set", () => {
      const originalLang = document.documentElement.lang;
      document.documentElement.lang = "en";
      expect(readDocumentLocale()).toBe("en");

      document.documentElement.lang = "zh-TW";
      expect(readDocumentLocale()).toBe("zh-Hant");

      document.documentElement.lang = "zh-CN";
      expect(readDocumentLocale()).toBe("zh-Hans");

      document.documentElement.lang = "es-MX";
      expect(readDocumentLocale()).toBe("es");

      document.documentElement.lang = "ja-JP";
      expect(readDocumentLocale()).toBe("ja");

      document.documentElement.lang = originalLang;
    });
  });
});
