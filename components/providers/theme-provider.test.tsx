import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  THEME_STORAGE_KEY,
  persistTheme,
  readStoredTheme,
} from "@/lib/theme-tokens";
import { ThemeProvider, useTheme } from "./theme-provider";

function ThemeProbe() {
  const { preference, resolvedTheme, isDark, setTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="pref">{preference}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <span data-testid="dark">{String(isDark)}</span>
      <button type="button" onClick={() => setTheme("dark")}>
        Set Dark
      </button>
      <button type="button" onClick={() => setTheme("system")}>
        Set System
      </button>
      <button type="button" onClick={toggleTheme}>
        Toggle
      </button>
    </div>
  );
}

describe("ThemeProvider and theme persistence", () => {
  let mediaMatches = false;
  let mediaListener: ((event: MediaQueryListEvent) => void) | null = null;
  const originalMatchMedia = window.matchMedia;

  beforeEach(() => {
    window.localStorage.clear();
    mediaMatches = false;
    mediaListener = null;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: mediaMatches,
      media: query,
      onchange: null,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        mediaListener = listener;
      },
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it("supports setTheme, toggleTheme, system media changes, and cross-tab storage sync", () => {
    render(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("pref")).toHaveTextContent("light");
    expect(screen.getByTestId("dark")).toHaveTextContent("false");

    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("pref")).toHaveTextContent("dark");
    expect(screen.getByTestId("dark")).toHaveTextContent("true");

    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("pref")).toHaveTextContent("light");

    fireEvent.click(screen.getByRole("button", { name: "Set System" }));
    expect(screen.getByTestId("pref")).toHaveTextContent("system");

    act(() => {
      mediaMatches = true;
      mediaListener?.({ matches: true } as MediaQueryListEvent);
    });
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");

    act(() => {
      window.localStorage.setItem(THEME_STORAGE_KEY, "light");
      window.dispatchEvent(new StorageEvent("storage", { key: THEME_STORAGE_KEY }));
    });
    expect(screen.getByTestId("pref")).toHaveTextContent("light");
  });

  it("falls back safely when useTheme is called outside ThemeProvider", () => {
    render(<ThemeProbe />);
    expect(screen.getByTestId("pref")).toHaveTextContent("light");
    fireEvent.click(screen.getByRole("button", { name: "Set Dark" }));
    fireEvent.click(screen.getByRole("button", { name: "Toggle" }));
    expect(screen.getByTestId("pref")).toHaveTextContent("light");
  });

  it("handles localStorage errors gracefully in readStoredTheme and persistTheme", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });

    expect(readStoredTheme()).toBeNull();
    expect(() => persistTheme("dark", "dark")).not.toThrow();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });
});
