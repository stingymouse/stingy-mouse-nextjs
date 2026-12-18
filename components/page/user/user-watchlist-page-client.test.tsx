import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";

const {
  useAuthMock,
  useLocaleMock,
  fetchBackendWithAuthMock,
  unwrapBackendDataMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  useLocaleMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
  unwrapBackendDataMock: vi.fn((payload: { data?: unknown } | null) =>
    payload && typeof payload === "object" && "data" in payload
      ? (payload.data ?? null)
      : payload,
  ),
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
vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    emptyMessage,
  }: {
    emptyMessage?: string;
  }) => (
    <div
      data-testid="chart-surface"
      data-empty-message={emptyMessage ?? ""}
    />
  ),
}));

import { UserWatchlistPageClient } from "./user-watchlist-page-client";

const ROW_COST = {
  pkey: "row-1",
  item_id: "item-1",
  enabled: true,
  criteria_type: "cost",
  criteria_value: 45,
  comparison: null, // legacy row: below-or-equal
  frequency: "now",
  method: ["email"],
  Item: { pkey: "item-1", name: "Hat" },
};
const ROW_PERCENT = {
  pkey: "row-2",
  item_id: "item-2",
  enabled: false,
  criteria_type: "percent_last",
  criteria_value: 10,
  comparison: "gte",
  frequency: "day",
  method: ["email"],
  Item: { pkey: "item-2", name: "Boots" },
};
const NEWS = [
  {
    pkey: "news-2",
    title: "Newer deal",
    price: 80,
    shipping: 10,
    incentive_amount: 5,
    created_at: "2026-06-02T00:00:00Z",
  },
  {
    pkey: "news-1",
    title: "Older deal",
    price: 90,
    shipping: 0,
    incentive_amount: 0,
    created_at: "2026-05-01T00:00:00Z",
  },
];describe("UserWatchlistPageClient", () => {
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    useAuthMock.mockReset();
    useLocaleMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    useLocaleMock.mockReturnValue({ locale: "en" });
    consoleErrorSpy = vi
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it("shows the sign-in prompt when the viewer is signed out", () => {
    useAuthMock.mockReturnValue({ profile: null, loading: false });

    render(<UserWatchlistPageClient />);

    expect(
      screen.getByText("Sign in to view your watchlist and price alerts."),
    ).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Open login" }).getAttribute("href"),
    ).toBe("/login");
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("lists watched items with criteria summaries and shows news, chart, and latest link", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/user/pricing-notification/get") {
        return { data: [ROW_COST, ROW_PERCENT] };
      }
      if (path === "/news/analysis/item-1") {
        return { data: { News: NEWS } };
      }
      return { data: { News: [] } };
    });

    render(<UserWatchlistPageClient />);

    // item names and criteria summaries (legacy cost row uses ≤)
    await waitFor(() => {
      expect(screen.getByText("Hat")).toBeTruthy();
      expect(screen.getByText("Boots")).toBeTruthy();
    });
    expect(screen.getByText("Price ≤ $45")).toBeTruthy();
    expect(screen.getByText("Discount ≥ 10% (vs last)")).toBeTruthy();
    expect(screen.getByText("Alerts on")).toBeTruthy();
    expect(screen.getByText("Alerts off")).toBeTruthy();
    expect(screen.getByText("Immediately")).toBeTruthy();
    expect(screen.getByText("By end of the day")).toBeTruthy();

    // first row with an item is auto-selected and its news loads
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-1",
      );
    });

    // news sorted newest-first with effective price (80 + 10 - 5 = 85)
    const newerTitle = await screen.findByText("Newer deal");
    const olderTitle = screen.getByText("Older deal");
    expect(
      newerTitle.compareDocumentPosition(olderTitle) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText("$85.00")).toBeTruthy();
    expect(screen.getByText("$90.00")).toBeTruthy();

    // latest-update link points at the newest news row
    const latestLink = screen.getByRole("link", {
      name: /Latest update: Newer deal/,
    });
    expect(latestLink.getAttribute("href")).toBe("/news-detail/news-2");

    // chart renders for the selected item
    expect(screen.getByTestId("chart-surface")).toBeTruthy();

    // selecting another item loads its (empty) news state
    fireEvent.click(screen.getByRole("button", { name: /Boots/ }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
        "/news/analysis/item-2",
      );
    });
    expect(
      await screen.findByText("No price updates recorded for this item yet."),
    ).toBeTruthy();
  });

  it("shows the empty state when nothing is watched", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockResolvedValue({ data: [] });

    render(<UserWatchlistPageClient />);

    expect(
      await screen.findByText(/not watching any items with price alerts/i),
    ).toBeTruthy();
  });

  it("shows an alert when the watchlist fails to load", async () => {
    useAuthMock.mockReturnValue({
      profile: { pkey: "self-1" },
      loading: false,
    });
    fetchBackendWithAuthMock.mockRejectedValue(new Error("down"));

    render(<UserWatchlistPageClient />);

    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).toBe(
      "We couldn't load your watchlist.",
    );
  });
});