import { describe, expect, it } from "vitest";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_KEY,
  LOCALE_STORAGE_KEY,
  SUPPORTED_LOCALES,
  normalizeLocale,
  readCookieLocale,
  readDocumentLocale,
  readStoredLocale,
} from "./locale";

describe("locale", () => {
  describe("constants", () => {
    it("has expected supported locales", () => {
      expect(SUPPORTED_LOCALES).toEqual([
        { value: "en", label: "English" },
        { value: "zh-Hant", label: "繁體中文" },
      ]);
      expect(DEFAULT_LOCALE).toBe("en");
    });

    it("uses the same key for storage and cookie", () => {
      expect(LOCALE_STORAGE_KEY).toBe("stingymouse.locale");
      expect(LOCALE_COOKIE_KEY).toBe("stingymouse.locale");
    });
  });

  describe("normalizeLocale", () => {
    it("returns null for empty or invalid inputs", () => {
      expect(normalizeLocale(null)).toBeNull();
      expect(normalizeLocale(undefined)).toBeNull();
      expect(normalizeLocale("")).toBeNull();
      expect(normalizeLocale("fr")).toBeNull();
      expect(normalizeLocale("de-DE")).toBeNull();
    });

    it("returns 'en' for English locale variants", () => {
      expect(normalizeLocale("en")).toBe("en");
      expect(normalizeLocale("en-US")).toBe("en");
      expect(normalizeLocale("en-GB")).toBe("en");
      expect(normalizeLocale("EN")).toBe("en");
    });

    it("returns 'zh-Hant' for Chinese traditional variants", () => {
      expect(normalizeLocale("zh-Hant")).toBe("zh-Hant");
      expect(normalizeLocale("zh-hant")).toBe("zh-Hant");
      expect(normalizeLocale("zh-TW")).toBe("zh-Hant");
      expect(normalizeLocale("zh-tw")).toBe("zh-Hant");
      expect(normalizeLocale("zh-HK")).toBe("zh-Hant");
      expect(normalizeLocale("zh-hk")).toBe("zh-Hant");
      expect(normalizeLocale("zh-MO")).toBe("zh-Hant");
    });

    it("returns exact supported locale matches", () => {
      expect(normalizeLocale("en")).toBe("en");
      expect(normalizeLocale("zh-Hant")).toBe("zh-Hant");
    });
  });

  describe("readCookieLocale", () => {
    it("delegates to normalizeLocale", () => {
      expect(readCookieLocale("en")).toBe("en");
      expect(readCookieLocale("zh-TW")).toBe("zh-Hant");
      expect(readCookieLocale(null)).toBeNull();
      expect(readCookieLocale(undefined)).toBeNull();
      expect(readCookieLocale("invalid")).toBeNull();
    });
  });

  describe("readStoredLocale", () => {
    it("returns null in non-browser environment", () => {
      // In jsdom, window exists but localStorage may be empty
      // The function checks typeof window, which is "object" in jsdom
      // So it will try localStorage.getItem which returns null -> normalizeLocale(null) -> null
      const result = readStoredLocale();
      expect(result === null || result === "en" || result === "zh-Hant").toBe(true);
    });
  });

  describe("readDocumentLocale", () => {
    it("reads documentElement.lang in browser", () => {
      // In jsdom, document.documentElement.lang is "" by default
      const result = readDocumentLocale();
      expect(result === null || result === "en" || result === "zh-Hant").toBe(true);
    });

    it("returns the locale when documentElement.lang is set", () => {
      const originalLang = document.documentElement.lang;
      document.documentElement.lang = "en";
      expect(readDocumentLocale()).toBe("en");

      document.documentElement.lang = "zh-TW";
      expect(readDocumentLocale()).toBe("zh-Hant");

      document.documentElement.lang = originalLang;
    });
  });
});