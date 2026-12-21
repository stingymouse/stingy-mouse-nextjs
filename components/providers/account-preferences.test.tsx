import React from "react";
import { render } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";

const { authMock, themeMock, localeMock, fetchMock } = vi.hoisted(() => ({
  authMock: { current: {} as Record<string, unknown> },
  themeMock: { current: {} as Record<string, unknown> },
  localeMock: { current: {} as Record<string, unknown> },
  fetchMock: vi.fn(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => authMock.current,
}));
vi.mock("@/components/providers/theme-provider", () => ({
  useTheme: () => themeMock.current,
}));
vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => localeMock.current,
}));
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: fetchMock,
}));

import { AccountPreferences } from "./account-preferences";

function seedSignedIn(theme: unknown, language: unknown) {
  authMock.current = {
    user: { uid: "uid-1" },
    profile: { pkey: "user-1", theme, language },
  };
  themeMock.current = {
    preference: "system",
    setTheme: (value: string) => {
      themeMock.current = { ...themeMock.current, preference: value };
    },
  };
  localeMock.current = {
    locale: "en",
    setLocale: (value: string) => {
      localeMock.current = { ...localeMock.current, locale: value };
    },
  };
}

describe("AccountPreferences", () => {
  beforeEach(() => {
    fetchMock.mockClear();
    authMock.current = {};
    themeMock.current = { preference: "system", setTheme: vi.fn() };
    localeMock.current = { locale: "en", setLocale: vi.fn() };
  });

  it("applies account theme and language at sign-in without echoing a push", () => {
    seedSignedIn("dark", "es");

    render(<AccountPreferences />);

    expect(themeMock.current.preference).toBe("dark");
    expect(localeMock.current.locale).toBe("es");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("pushes subsequent local changes onto the account", () => {
    seedSignedIn("dark", "es");
    const view = render(<AccountPreferences />);

    // The applied setTheme mock flips the provider state to "dark"; re-render
    // lets the component catch up before the user makes a real change.
    view.rerender(<AccountPreferences />);
    expect(fetchMock).not.toHaveBeenCalled();

    // Now simulate the user clicking Light after sign-in.
    themeMock.current = { ...themeMock.current, preference: "light" };
    view.rerender(<AccountPreferences />);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith("/user/profile", {
      method: "PUT",
      body: JSON.stringify({ theme: "light", language: "es" }),
    });
  });

  it("ignores invalid account values", () => {
    seedSignedIn("neon", "klingon");

    render(<AccountPreferences />);

    // The mutating setters from seedSignedIn ran zero times if the locale and
    // theme values stayed untouched.
    expect(themeMock.current.preference).toBe("system");
    expect(localeMock.current.locale).toBe("en");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does nothing for guests", () => {
    authMock.current = { user: null, profile: null };

    const view = render(<AccountPreferences />);
    view.rerender(<AccountPreferences />);

    expect(themeMock.current.setTheme).not.toHaveBeenCalled();
    expect(localeMock.current.setLocale).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});