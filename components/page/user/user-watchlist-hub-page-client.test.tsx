import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuthMock, useLocaleMock, useSearchParamsMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  useSearchParamsMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => useSearchParamsMock(),
}));
vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));
vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));
vi.mock("@/components/page/user/user-watchlist-page-client", () => ({
  UserWatchlistPageClient: ({ embedded }: { embedded?: boolean }) => (
    <div data-testid="items-panel" data-embedded={String(Boolean(embedded))} />
  ),
}));
vi.mock("@/components/page/user/user-site-watchlist-page-client", () => ({
  UserSiteWatchlistPageClient: ({ embedded }: { embedded?: boolean }) => (
    <div data-testid="sites-panel" data-embedded={String(Boolean(embedded))} />
  ),
}));
vi.mock("@/components/page/user/user-brand-watchlist-page-client", () => ({
  UserBrandWatchlistPageClient: ({ embedded }: { embedded?: boolean }) => (
    <div data-testid="brands-panel" data-embedded={String(Boolean(embedded))} />
  ),
}));

import {
  normalizeWatchlistHubTab,
  UserWatchlistHubPageClient,
} from "./user-watchlist-hub-page-client";

describe("UserWatchlistHubPageClient", () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ profile: { uid: "firebase-uid" } });
    useLocaleMock.mockReturnValue({ locale: "en" });
    useSearchParamsMock.mockReturnValue(new URLSearchParams());
  });

  it("normalizes singular and plural tab values", () => {
    expect(normalizeWatchlistHubTab("item")).toBe("item");
    expect(normalizeWatchlistHubTab("items")).toBe("item");
    expect(normalizeWatchlistHubTab("site")).toBe("site");
    expect(normalizeWatchlistHubTab("sites")).toBe("site");
    expect(normalizeWatchlistHubTab("brand")).toBe("brand");
    expect(normalizeWatchlistHubTab("brands")).toBe("brand");
    expect(normalizeWatchlistHubTab("unknown")).toBeNull();
  });

  it("shows a single sign-in prompt when signed out", () => {
    useAuthMock.mockReturnValue({ profile: null });

    render(<UserWatchlistHubPageClient />);

    expect(
      screen.getByText(
        /Sign in to manage your bookmarked items, site bookmarks, and brand bookmarks/,
      ),
    ).toBeTruthy();
    expect(screen.queryByTestId("items-panel")).toBeNull();
  });

  it("renders all three tabs and switches between items, sites, and brands", () => {
    const replaceStateSpy = vi.spyOn(window.history, "replaceState");

    render(<UserWatchlistHubPageClient />);

    expect(screen.getByRole("heading", { name: "Bookmarks & Alerts" })).toBeTruthy();
    expect(screen.getByTestId("items-panel").getAttribute("data-embedded")).toBe(
      "true",
    );
    expect(screen.queryByTestId("sites-panel")).toBeNull();
    expect(screen.queryByTestId("brands-panel")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Site bookmarks" }));
    expect(screen.getByTestId("sites-panel").getAttribute("data-embedded")).toBe(
      "true",
    );
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/bookmarks?tab=site",
    );

    fireEvent.click(screen.getByRole("tab", { name: "Brand bookmarks" }));
    expect(
      screen.getByTestId("brands-panel").getAttribute("data-embedded"),
    ).toBe("true");
    expect(replaceStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/bookmarks?tab=brand",
    );

    replaceStateSpy.mockRestore();
  });

  it("honors ?tab=brand query param and initialTab prop", () => {
    useSearchParamsMock.mockReturnValue(new URLSearchParams("tab=brand"));
    const { unmount } = render(<UserWatchlistHubPageClient />);
    expect(screen.getByTestId("brands-panel")).toBeTruthy();
    unmount();

    useSearchParamsMock.mockReturnValue(new URLSearchParams());
    render(<UserWatchlistHubPageClient initialTab="site" />);
    expect(screen.getByTestId("sites-panel")).toBeTruthy();
  });
});
