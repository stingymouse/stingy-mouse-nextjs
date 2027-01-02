import React from "react";
import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
  getBrandRecentNewsMock,
  refreshProfileMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: { data?: unknown } | null) =>
    payload && typeof payload === "object" && "data" in payload
      ? (payload.data ?? null)
      : payload,
  ),
  getBrandRecentNewsMock: vi.fn(),
  refreshProfileMock: vi.fn(),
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
  getBackendErrorMessage: (_error: unknown, fallback: string) => fallback,
}));
vi.mock("@/lib/stingy-mouse-api", () => ({
  getBrandRecentNews: (...args: unknown[]) => getBrandRecentNewsMock(...args),
  resolveEntityImage: (record: Record<string, unknown>) =>
    typeof record?.image === "string" ? record.image : null,
}));

import { UserBrandWatchlistPageClient } from "./user-brand-watchlist-page-client";

const BRAND_ONE = {
  pkey: "brand-1",
  name: "Sony",
  image: "https://example.com/sony.png",
};
const BRAND_TWO = {
  pkey: "brand-2",
  name: "Nintendo",
  image: null,
};
const BRAND_NEWS = {
  pkey: "news-10",
  title: "Sony WH-1000XM5",
  price: 249,
  shipping: 0,
  incentive_amount: 20,
  created_at: "2026-12-01T00:00:00.000Z",
  Site: { pkey: "site-1", name: "Best Buy" },
};

function renderPage(props?: { embedded?: boolean }) {
  return render(
    <AntdApp>
      <UserBrandWatchlistPageClient {...props} />
    </AntdApp>,
  );
}

describe("UserBrandWatchlistPageClient", () => {
  beforeEach(() => {
    refreshProfileMock.mockReset();
    refreshProfileMock.mockResolvedValue(undefined);
    useAuthMock.mockReturnValue({
      profile: { uid: "firebase-uid" },
      refreshProfile: refreshProfileMock,
    });
    useLocaleMock.mockReturnValue({ locale: "en" });
    fetchBackendWithAuthMock.mockReset();
    getBrandRecentNewsMock.mockReset();
    getBrandRecentNewsMock.mockResolvedValue([]);
  });

  it("shows the sign-in prompt when signed out", () => {
    useAuthMock.mockReturnValue({ profile: null });

    renderPage();

    expect(
      screen.getByText(/Sign in to view your bookmarked brands/),
    ).toBeTruthy();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("lists bookmarked brands, auto-selects the first, and loads deals and KPIs", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({
      data: [BRAND_ONE, BRAND_TWO],
    });
    getBrandRecentNewsMock.mockResolvedValue([BRAND_NEWS]);

    renderPage();

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-watch/watch-brand",
        expect.objectContaining({ method: "POST" }),
      );
    });

    expect((await screen.findAllByText("Sony")).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("link", { name: "Sony" }).getAttribute("href"),
    ).toBe("/brand-detail/brand-1");
    expect(screen.getByText("Nintendo")).toBeTruthy();

    await waitFor(() => {
      expect(getBrandRecentNewsMock).toHaveBeenCalledWith("brand-1");
    });
    expect(screen.getAllByText("Sony WH-1000XM5").length).toBeGreaterThan(0);
    expect(screen.getByText("Best Buy")).toBeTruthy();
    expect(screen.getAllByText("$229.00").length).toBeGreaterThanOrEqual(2);
  });

  it("loads deals for the brand selected by click and removes a bookmark", async () => {
    let brandLoads = 0;
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user-watch/watch-brand") {
        brandLoads += 1;
        return {
          data: brandLoads === 1 ? [BRAND_ONE, BRAND_TWO] : [BRAND_ONE],
        };
      }
      if (path === "/user-watch/watch") {
        return { data: { watchcount: 0 } };
      }
      return { data: [] };
    });

    renderPage();

    fireEvent.click(await screen.findByText("Nintendo"));

    await waitFor(() => {
      expect(getBrandRecentNewsMock).toHaveBeenCalledWith("brand-2");
    });

    const removeButton = await screen.findByRole("button", {
      name: /Remove this bookmark/i,
    });
    fireEvent.click(removeButton);

    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/user-watch/watch",
        expect.objectContaining({
          method: "PUT",
          body: JSON.stringify({
            id: "brand-2",
            type: "brand",
            enabled: false,
          }),
        }),
      );
    });
    expect(refreshProfileMock).toHaveBeenCalled();
    await waitFor(() => {
      expect(brandLoads).toBe(2);
    });
  });

  it("shows empty and error states cleanly", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: [] });

    const { unmount } = renderPage();
    expect(
      await screen.findByText(/You haven't bookmarked any brands yet/),
    ).toBeTruthy();
    unmount();

    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("boom"));
    renderPage();
    expect(
      await screen.findByText(/couldn't load your brand bookmarks/),
    ).toBeTruthy();
  });
});
