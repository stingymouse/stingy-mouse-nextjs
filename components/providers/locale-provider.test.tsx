import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { LocaleProvider, useLocale } from "./locale-provider";

const LOCALE_STORAGE_KEY = "stingymouse.locale";

function LocaleProbe() {
  const { locale } = useLocale();
  return <div data-testid="locale-value">{locale}</div>;
}

function setNavigatorLanguage(language: string) {
  Object.defineProperty(window.navigator, "language", {
    configurable: true,
    value: language,
  });
  Object.defineProperty(window.navigator, "languages", {
    configurable: true,
    value: [language],
  });
}

describe("LocaleProvider", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.lang = "";
    setNavigatorLanguage("es");
  });

  it("defaults to English even when the browser speaks another language", async () => {
    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>,
    );

    // Let the post-mount sync effect run.
    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("locale-value").textContent).toBe("en");
  });

  it("keeps an explicitly stored locale over the browser language", async () => {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, "zh-Hans");

    render(
      <LocaleProvider>
        <LocaleProbe />
      </LocaleProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });

    expect(screen.getByTestId("locale-value").textContent).toBe("zh-Hans");
  });

  it("persists a locale chosen at runtime", async () => {
    function Switcher() {
      const { setLocale } = useLocale();
      return (
        <button type="button" onClick={() => setLocale("ja")}>
          switch
        </button>
      );
    }

    render(
      <LocaleProvider>
        <LocaleProbe />
        <Switcher />
      </LocaleProvider>,
    );

    await act(async () => {
      await Promise.resolve();
    });
    fireEvent.click(screen.getByRole("button", { name: "switch" }));

    expect(screen.getByTestId("locale-value").textContent).toBe("ja");
    expect(window.localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ja");
  });
});