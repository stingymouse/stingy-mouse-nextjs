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
  resolveEntityImage: (record: Record<string, unknown>) =>
    typeof record?.image === "string" ? record.image : null,
}));
vi.mock("@/components/page/settings/watch-site-management-drawer", () => ({
  WatchSiteManagementDrawer: ({
    open,
    site,
    onClose,
    onAlertSaved,
    onRemoved,
  }: {
    open: boolean;
    site: { siteId: string; siteName: string } | null;
    onClose: () => void;
    onAlertSaved?: () => void;
    onRemoved?: () => void;
  }) =>
    open && site ? (
      <div data-testid="watch-site-drawer" data-site-id={site.siteId}>
        <span>{site.siteName}</span>
        <button type="button" onClick={onClose}>
          Close drawer
        </button>
        <button type="button" onClick={() => onAlertSaved?.()}>
          Save alert
        </button>
        <button type="button" onClick={() => onRemoved?.()}>
          Remove site
        </button>
      </div>
    ) : null,
}));

import { UserSiteWatchlistPageClient } from "./user-site-watchlist-page-client";

const SITE_ROW = {
  pkey: "row-1",
  site_id: "site-1",
  enabled: true,
  criteria_type: "percent_lowest",
  criteria_value: 15,
  comparison: "gte",
  frequency: "day",
  method: ["email"],
  Site: { pkey: "site-1", name: "Acme" },
};
const SITE_ROW_2 = {
  pkey: "row-2",
  site_id: "site-2",
  enabled: false,
  criteria_type: "any",
  criteria_value: null,
  comparison: null,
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

  it("lists watched sites, auto-selects the first, and loads its news and KPIs", async () => {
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
    expect(screen.getByRole("link", { name: "Acme" }).getAttribute("href")).toBe(
      "/site-detail/site-1",
    );
    expect(screen.getByText("Beta")).toBeTruthy();
    expect(screen.getAllByText("Alerts on").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Alerts off")).toBeTruthy();
    expect(
      screen.getAllByText("≥ 15% (vs lowest)").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("By end of the day").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("By end of the week")).toBeTruthy();
    expect(screen.getByRole("button", { name: /Manage alert/ })).toBeTruthy();

    await waitFor(() => {
      expect(getSiteRecentNewsMock).toHaveBeenCalledWith("site-1");
    });
    expect(screen.getAllByText("Big deal").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$14.00").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/Latest update:/).length).toBeGreaterThan(0);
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

  it("opens the site alert drawer and reloads rows on close", async () => {
    let alertLoads = 0;
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/site-notification/get") {
        alertLoads += 1;
        return {
          data: [
            alertLoads === 1
              ? SITE_ROW
              : { ...SITE_ROW, criteria_value: 25, enabled: false },
          ],
        };
      }
      return { data: [] };
    });

    render(<UserSiteWatchlistPageClient />);

    const manageButton = await screen.findByRole("button", {
      name: /Manage alert/,
    });
    expect(screen.queryByTestId("watch-site-drawer")).toBeNull();

    fireEvent.click(manageButton);
    const drawer = await screen.findByTestId("watch-site-drawer");
    expect(drawer.getAttribute("data-site-id")).toBe("site-1");

    fireEvent.click(screen.getByRole("button", { name: "Close drawer" }));
    await waitFor(() => {
      expect(screen.queryByTestId("watch-site-drawer")).toBeNull();
    });
    expect(
      (await screen.findAllByText("≥ 25% (vs lowest)")).length,
    ).toBeGreaterThanOrEqual(1);
    expect(alertLoads).toBe(2);
  });

  it("includes bookmarked sites that do not have an alert rule configured yet", async () => {
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/site-notification/get") {
        return { data: [SITE_ROW] };
      }
      if (path === "/user-watch/watch-site") {
        return {
          data: [
            { pkey: "site-1", name: "Acme", image: "https://example.com/acme.png" },
            { pkey: "site-3", name: "Target", image: "https://example.com/target.png" },
          ],
        };
      }
      return { data: [] };
    });

    render(<UserSiteWatchlistPageClient />);

    expect((await screen.findAllByText("Acme")).length).toBeGreaterThan(0);
    const targetButton = await screen.findByRole("button", { name: /Target/ });
    expect(targetButton).toBeTruthy();

    fireEvent.click(targetButton);
    await waitFor(() => {
      expect(getSiteRecentNewsMock).toHaveBeenCalledWith("site-3");
    });
    expect(
      screen.getAllByText(/no alert rule configured yet/i).length,
    ).toBeGreaterThanOrEqual(1);
  });

  it("paginates bookmarked sites at 15 items per page", async () => {
    const manySites = Array.from({ length: 18 }, (_, index) => ({
      pkey: `row-${index + 1}`,
      site_id: `site-${index + 1}`,
      enabled: true,
      criteria_type: "any",
      criteria_value: null,
      comparison: null,
      frequency: "now",
      method: ["email"],
      Site: { pkey: `site-${index + 1}`, name: `Store ${index + 1}` },
    }));
    fetchBackendWithAuthMock.mockResolvedValue({ data: manySites });

    render(<UserSiteWatchlistPageClient />);

    expect(
      await screen.findByRole("button", { name: /Store 1(?!\d)/ }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Store 15/ })).toBeTruthy();
    expect(screen.queryByRole("button", { name: /Store 16/ })).toBeNull();

    fireEvent.click(screen.getByText("2"));
    expect(
      await screen.findByRole("button", { name: /Store 16/ }),
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: /Store 18/ })).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /Store 1(?!\d)/ }),
    ).toBeNull();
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
