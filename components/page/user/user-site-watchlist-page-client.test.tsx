import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  getSiteRecentNewsMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: { data?: unknown } | null) =>
    payload && typeof payload === "object" && "data" in payload
      ? (payload.data ?? null)
      : payload,
  ),
  getSiteRecentNewsMock: vi.fn(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));
vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => useLocaleMock(),
}));
vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    unwrapBackendDataMock(payload as { data?: unknown } | null),
}));
vi.mock("@/lib/stingy-mouse-api", () => ({
  getSiteRecentNews: (...args: unknown[]) => getSiteRecentNewsMock(...args),
}));
vi.mock("@/components/page/shared/site-notification-panel", () => ({
  SiteNotificationPanel: () => (
    <div data-testid="site-notification-panel" />
  ),
}));

import { UserSiteWatchlistPageClient } from "./user-site-watchlist-page-client";

const SITE_ROW = {
  pkey: "row-1",
  site_id: "site-1",
  enabled: true,
  frequency: "day",
  method: ["email"],
  Site: { pkey: "site-1", name: "Acme" },
};
const SITE_ROW_2 = {
  pkey: "row-2",
  site_id: "site-2",
  enabled: false,
  frequency: "week",
  method: ["email"],
  Site: { pkey: "site-2", name: "Beta" },
};
const NEWS_ROW = {
  pkey: "news-1",
  title: "Big deal",
  price: 10,
  shipping: 5,
  incentive_amount: 1,
  created_at: "2026-12-01T00:00:00.000Z",
};

describe("UserSiteWatchlistPageClient", () => {
  beforeEach(() => {
    useAuthMock.mockReturnValue({ profile: { uid: "firebase-uid" } });
    useLocaleMock.mockReturnValue({ locale: "en" });
    fetchBackendWithAuthMock.mockReset();
    getSiteRecentNewsMock.mockReset();
    getSiteRecentNewsMock.mockResolvedValue([]);
  });

  it("shows the sign-in prompt when signed out", () => {
    useAuthMock.mockReturnValue({ profile: null });

    render(<UserSiteWatchlistPageClient />);

    expect(
      screen.getByText(/Sign in to view your bookmarked sites/),
    ).toBeTruthy();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("lists watched sites, auto-selects the first, and loads its news", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [SITE_ROW, SITE_ROW_2],
    });
    getSiteRecentNewsMock.mockResolvedValue([NEWS_ROW]);

    render(<UserSiteWatchlistPageClient />);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user/site-notification/get",
        expect.objectContaining({ method: "POST" }),
      );
    });

    expect((await screen.findAllByText("Acme")).length).toBeGreaterThan(0);
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(screen.getByText("Alerts on")).toBeTruthy();
    expect(screen.getByText("Alerts off")).toBeTruthy();
    expect(screen.getByText("By end of the day")).toBeTruthy();
    expect(screen.getByText("By end of the week")).toBeTruthy();

    await waitFor(() => {
      expect(getSiteRecentNewsMock).toHaveBeenCalledWith("site-1");
    });
    expect(screen.getAllByText("Big deal").length).toBeGreaterThan(0);
    expect(screen.getByText("$14.00")).toBeTruthy();
    expect(screen.getByTestId("site-notification-panel")).toBeTruthy();
    expect(
      screen.getAllByText(/Latest update:/).length,
    ).toBeGreaterThan(0);
  });

  it("loads news for the site selected by click", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [SITE_ROW, SITE_ROW_2],
    });

    render(<UserSiteWatchlistPageClient />);

    fireEvent.click(await screen.findByText("Beta"));

    await waitFor(() => {
      expect(getSiteRecentNewsMock).toHaveBeenCalledWith("site-2");
    });
  });

  it("shows the empty state when no sites are watched", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<UserSiteWatchlistPageClient />);

    expect(
      await screen.findByText(/You haven't bookmarked any sites yet/),
    ).toBeTruthy();
  });

  it("shows a load error when the request fails", async () => {
    fetchBackendWithAuthMock.mockRejectedValue(new Error("boom"));

    render(<UserSiteWatchlistPageClient />);

    expect(
      await screen.findByText(/couldn't load your site bookmarks/),
    ).toBeTruthy();
  });
});