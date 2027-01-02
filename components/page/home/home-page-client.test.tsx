import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  authState,
  routerReplaceMock,
  fetchBackendWithAuthMock,
} = vi.hoisted(() => ({
  authState: {
    current: {
      user: null as { uid: string } | null,
      profile: null as Record<string, unknown> | null,
      profileError: false,
      loading: false,
      configured: true,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    },
  },
  routerReplaceMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => authState.current,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: routerReplaceMock,
  }),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
  useLocaleOrDefault: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
}));

vi.mock("@/components/page/home/home-analytics-section", () => ({
  HomeAnalyticsSection: () => (
    <div data-testid="public-home-overview">Public Home &amp; Gov Stats</div>
  ),
}));

vi.mock("@/components/page/settings/watch-item-management-drawer", () => ({
  WatchItemManagementDrawer: ({
    open,
    item,
    onClose,
    onUnwatched,
  }: {
    open: boolean;
    item: { pkey?: string; name?: string } | null;
    onClose: () => void;
    onUnwatched?: () => void;
  }) =>
    open ? (
      <div data-testid="watch-item-drawer">
        <span>Drawer: {item?.name ?? item?.pkey}</span>
        <button type="button" onClick={onClose}>
          Close Drawer
        </button>
        {onUnwatched ? (
          <button type="button" onClick={onUnwatched}>
            Trigger Unwatch
          </button>
        ) : null}
      </div>
    ) : null,
}));

vi.mock("@/components/page/settings/watch-site-management-drawer", () => ({
  WatchSiteManagementDrawer: ({
    open,
    site,
    onClose,
    onRemoved,
  }: {
    open: boolean;
    site: { siteId?: string; siteName?: string } | null;
    onClose: () => void;
    onRemoved?: () => void;
  }) =>
    open ? (
      <div data-testid="watch-site-drawer">
        <span>Site Drawer: {site?.siteName ?? site?.siteId}</span>
        <button type="button" onClick={onClose}>
          Close Site Drawer
        </button>
        {onRemoved ? (
          <button type="button" onClick={onRemoved}>
            Trigger Site Remove
          </button>
        ) : null}
      </div>
    ) : null,
}));

import { getCommonMessages } from "@/i18n/get-common-messages";
import type { HomeDashboardData } from "@/lib/stingy-mouse-api";
import { HomePageClient } from "./home-page-client";

const EMPTY_DASHBOARD: HomeDashboardData = {
  news: [],
  items: [],
  sites: [],
  brands: [],
  events: [],
  newsUpdatedCount: [],
  itemUpdatedCount: [],
  ratingUpdatedCount: [],
  inflationSeries: [],
};

describe("HomePageClient", () => {
  beforeEach(() => {
    routerReplaceMock.mockReset();
    fetchBackendWithAuthMock.mockReset();
    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: false,
      configured: true,
      refreshProfile: vi.fn().mockResolvedValue(undefined),
    };
  });

  it("renders the public overview directly for signed-out guests without a view switcher", () => {
    render(<HomePageClient data={EMPTY_DASHBOARD} />);

    expect(screen.getByTestId("public-home-overview")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "My Home" })).not.toBeInTheDocument();
    expect(fetchBackendWithAuthMock).not.toHaveBeenCalled();
  });

  it("renders the personalized member home for signed-in users and lets them switch to Public Overview", async () => {
    authState.current = {
      ...authState.current,
      user: { uid: "firebase-1" },
      profile: { pkey: "user-1", name: "Alice" },
    };

    fetchBackendWithAuthMock.mockImplementation((path: string) => {
      if (path === "/user/activities") {
        return Promise.resolve({
          data: [
            {
              pkey: "act-1",
              entity_type: "c",
              timestamp: "2026-05-03T12:00:00.000Z",
              User_comment: {
                pkey: "act-1",
                content: "<p>Is this valid online?</p>",
                updated_at: "2026-05-03T12:00:00.000Z",
                Entity: {
                  News: { pkey: "news-1", title: "Costco iPad Deal" },
                },
              },
            },
          ],
        });
      }
      if (path === "/user/pricing-notification/get") {
        return Promise.resolve({
          data: [
            {
              pkey: "pn-1",
              item_id: "item-1",
              enabled: true,
              criteria_type: "price",
              criteria_value: 299,
              comparison: "lte",
              frequency: "now",
              Item: { pkey: "item-1", name: "Apple iPad 9th Gen" },
            },
          ],
        });
      }
      if (path === "/user/site-notification/get") {
        return Promise.resolve({
          data: [
            {
              pkey: "sn-1",
              site_id: "site-1",
              enabled: true,
              frequency: "day",
              Site: { pkey: "site-1", name: "Costco Wholesale" },
            },
          ],
        });
      }
      if (path === "/user-watch/watch-item") {
        return Promise.resolve({
          data: [{ pkey: "item-1", name: "Apple iPad 9th Gen" }],
          totalCount: 1,
        });
      }
      if (path === "/user-watch/watch-brand") {
        return Promise.resolve({
          data: [{ pkey: "brand-1", name: "Apple" }],
          totalCount: 1,
        });
      }
      if (path === "/user-watch/watch-site") {
        return Promise.resolve({
          data: [{ pkey: "site-1", name: "Costco Wholesale" }],
          totalCount: 1,
        });
      }
      if (path === "/user-watch/liked-news") {
        return Promise.resolve({
          data: [{ pkey: "news-2", title: "Saved MacBook Deal", price: 1049 }],
          totalCount: 1,
        });
      }
      if (path === "/news/breaking") {
        return Promise.resolve({
          status: "ok",
          updatedAt: "2026-12-29T12:05:00Z",
          articles: [
            {
              uuid: "us-1",
              title: "Apple announces new spring lineup",
              source: { name: "Market Wire" },
              url: "https://news.example.com/apple-spring",
              image: "https://cdn.example.com/apple-spring.webp",
              publishedAt: "2026-12-29T12:00:00Z",
            },
          ],
        });
      }
      return Promise.resolve({ data: [] });
    });

    const { container } = render(<HomePageClient data={EMPTY_DASHBOARD} />);

    expect(screen.getByRole("heading", { name: "Welcome back, Alice" })).toBeInTheDocument();
    // No redundant top switcher bar on My Home — Public Overview is accessed via the hero card
    expect(screen.queryByRole("navigation", { name: "Home view mode" })).not.toBeInTheDocument();

    await waitFor(() => {
      expect(screen.getAllByText("Apple iPad 9th Gen").length).toBeGreaterThan(0);
    });
    expect(screen.getByText("Costco iPad Deal")).toBeInTheDocument();
    expect(screen.getByText(/Is this valid online\?/)).toBeInTheDocument();

    const watchlistsSection = container.querySelector("#price-watch") as HTMLElement;
    expect(within(watchlistsSection).getByText("Costco Wholesale")).toBeInTheDocument();

    // News For You section renders external News API headlines right before Activity History
    expect(await screen.findByText("Apple announces new spring lineup")).toBeInTheDocument();
    const newsFeedSection = container.querySelector("#news-feed") as HTMLElement;
    const historySection = container.querySelector("#activity-history") as HTMLElement;
    expect(
      newsFeedSection.compareDocumentPosition(historySection) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    // Open the inline price alert management drawer
    fireEvent.click(screen.getByRole("button", { name: "Manage" }));
    expect(screen.getByTestId("watch-item-drawer")).toHaveTextContent(
      "Drawer: Apple iPad 9th Gen",
    );
    fireEvent.click(screen.getByRole("button", { name: "Close Drawer" }));
    expect(screen.queryByTestId("watch-item-drawer")).not.toBeInTheDocument();

    // Clicking a Site Alert card opens the Site management drawer (no frequency detail shown on card)
    expect(screen.queryByText("Daily")).not.toBeInTheDocument();
    fireEvent.click(within(watchlistsSection).getByRole("button", { name: /Costco Wholesale/ }));
    expect(screen.getByTestId("watch-site-drawer")).toHaveTextContent(
      "Site Drawer: Costco Wholesale",
    );
    fireEvent.click(screen.getByRole("button", { name: "Close Site Drawer" }));
    expect(screen.queryByTestId("watch-site-drawer")).not.toBeInTheDocument();

    // Toggle Commented & Liked Deals between List and Grid views, and switch to Liked Deals
    fireEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(screen.getByText("Costco iPad Deal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Liked Deals/ }));
    expect(screen.getByText("Saved MacBook Deal")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByText("Saved MacBook Deal")).toBeInTheDocument();

    // Bookmarked Brands link directly to the brand detail page
    expect(screen.getByRole("link", { name: "Apple" })).toHaveAttribute(
      "href",
      "/brand-detail/brand-1",
    );

    // Switch to Public Overview via the hero Public Overview & Gov Stats card
    fireEvent.click(screen.getByRole("button", { name: /View Public Home/ }));
    expect(routerReplaceMock).toHaveBeenCalledWith("/home?view=public", {
      scroll: false,
    });
    expect(screen.getByTestId("public-home-overview")).toBeInTheDocument();

    // Switch back to My Home from Public Overview
    fireEvent.click(screen.getByRole("button", { name: /My Home/ }));
    expect(routerReplaceMock).toHaveBeenCalledWith("/home", { scroll: false });
    expect(screen.getByRole("heading", { name: "Welcome back, Alice" })).toBeInTheDocument();
  });

  it("opens directly in Public Overview when initialView is public", () => {
    authState.current = {
      ...authState.current,
      user: { uid: "firebase-1" },
      profile: { pkey: "user-1", name: "Alice" },
    };

    render(<HomePageClient data={EMPTY_DASHBOARD} initialView="public" />);

    expect(screen.getByTestId("public-home-overview")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /My Home/ })).toBeInTheDocument();
  });

  it("handles partial fetch failures, empty states, deep-linked drawer unwatch, and unlike actions", async () => {
    authState.current = {
      ...authState.current,
      user: { uid: "firebase-1" },
      profile: { pkey: "user-1" },
    };

    fetchBackendWithAuthMock.mockImplementation((path: string) => {
      if (path === "/user/activities") {
        return Promise.reject(new Error("activities down"));
      }
      if (path === "/user-watch/liked-news") {
        return Promise.resolve({
          data: [{ pkey: "news-9", title: "Camera Lens Deal", price: 499 }],
          totalCount: 1,
        });
      }
      if (path === "/news/like/news-9") {
        return Promise.resolve({ data: {} });
      }
      return Promise.resolve({ data: [], totalCount: 0 });
    });

    render(
      <AntdApp>
        <HomePageClient
          data={EMPTY_DASHBOARD}
          initialSection="conversations"
          initialTab="liked"
          initialWatchItemId="item-deep-1"
        />
      </AntdApp>,
    );

    // Fallback greeting when user has no display name
    expect(
      screen.getByRole("heading", { name: "Your StingyMouse Home" }),
    ).toBeInTheDocument();

    // Deep-linked drawer opens immediately and clears URL on unwatch/close
    expect(screen.getByTestId("watch-item-drawer")).toHaveTextContent(
      "Drawer: item-deep-1",
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger Unwatch" }));
    expect(routerReplaceMock).toHaveBeenCalledWith("/home", { scroll: false });

    await waitFor(() => {
      expect(
        screen.getByText("Some personal sections could not be loaded right now."),
      ).toBeInTheDocument();
    });

    // Empty alert and watch states
    expect(
      screen.getByText("No items bookmarked yet."),
    ).toBeInTheDocument();
    expect(
      screen.getByText("No site alerts configured yet."),
    ).toBeInTheDocument();
    expect(screen.getByText("No brands bookmarked yet.")).toBeInTheDocument();

    // Liked deals tab opened via initialSection/initialTab & unlike removes item
    expect(screen.getByText("Camera Lens Deal")).toBeInTheDocument();
    const uninterestLabel = getCommonMessages("en").settings.watchList.uninterest;
    fireEvent.click(screen.getByRole("button", { name: uninterestLabel }));
    await waitFor(() => {
      expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/news/like/news-9", {
        method: "PUT",
        body: JSON.stringify({ enabled: false }),
      });
    });

    // Switch to Commented empty state
    fireEvent.click(screen.getByRole("button", { name: /Commented/ }));
    expect(
      screen.getByText("You haven't commented on any news or entities yet."),
    ).toBeInTheDocument();

    // Aside card CTA switches to Public Overview
    fireEvent.click(screen.getByRole("button", { name: /View Public Home/ }));
    expect(screen.getByTestId("public-home-overview")).toBeInTheDocument();
  });

  it("paginates Commented & Liked Deals at max 10 per page and shows watched items without price alerts", async () => {
    authState.current = {
      ...authState.current,
      user: { uid: "firebase-1" },
      profile: { pkey: "user-1", name: "Alice" },
    };

    const twelveCommentActivities = Array.from({ length: 12 }, (_, idx) => ({
      pkey: `act-${idx + 1}`,
      entity_type: "c",
      timestamp: `2026-05-${String(20 - idx).padStart(2, "0")}T12:00:00.000Z`,
      User_comment: {
        pkey: `act-${idx + 1}`,
        content: `<p>Comment ${idx + 1}</p>`,
        updated_at: `2026-05-${String(20 - idx).padStart(2, "0")}T12:00:00.000Z`,
        Entity: {
          News: { pkey: `news-${idx + 1}`, title: `Thread ${idx + 1}` },
        },
      },
    }));

    fetchBackendWithAuthMock.mockImplementation(
      (path: string, init?: { body?: string }) => {
        if (path === "/user/activities") {
          return Promise.resolve({ data: twelveCommentActivities });
        }
        if (path === "/user/pricing-notification/get") {
          return Promise.resolve({
            data: [
              {
                pkey: "pn-1",
                item_id: "item-1",
                enabled: true,
                criteria_type: "price",
                criteria_value: 299,
                comparison: "lte",
                frequency: "now",
                Item: { pkey: "item-1", name: "Watched With Alert" },
              },
            ],
          });
        }
        if (path === "/user-watch/watch-item") {
          return Promise.resolve({
            data: [
              { pkey: "item-1", name: "Watched With Alert" },
              { pkey: "item-2", name: "Watched Without Alert" },
            ],
            totalCount: 2,
          });
        }
        if (path === "/user-watch/liked-news") {
          const parsed = init?.body
            ? (JSON.parse(init.body) as { offset?: number })
            : {};
          const offset = parsed.offset ?? 0;
          if (offset === 0) {
            return Promise.resolve({
              data: Array.from({ length: 10 }, (_, idx) => ({
                pkey: `liked-${idx + 1}`,
                title: `Liked Deal ${idx + 1}`,
                price: 50 + idx,
              })),
              totalCount: 12,
            });
          }
          return Promise.resolve({
            data: [
              { pkey: "liked-11", title: "Liked Deal 11", price: 61 },
              { pkey: "liked-12", title: "Liked Deal 12", price: 62 },
            ],
            totalCount: 12,
          });
        }
        return Promise.resolve({ data: [], totalCount: 0 });
      },
    );

    render(
      <AntdApp>
        <HomePageClient data={EMPTY_DASHBOARD} />
      </AntdApp>,
    );

    // Both watched items appear in Price Watch (the one with alert + the one without)
    await waitFor(() => {
      expect(screen.getAllByText("Watched Without Alert").length).toBeGreaterThan(0);
    });
    expect(screen.getByRole("button", { name: "Set alert" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Manage" })).toBeInTheDocument();

    // Commented tab caps at 10 per page and paginates to page 2
    expect(screen.getByText("Thread 1")).toBeInTheDocument();
    expect(screen.getByText("Thread 10")).toBeInTheDocument();
    expect(screen.queryByText("Thread 11")).not.toBeInTheDocument();

    const conversationsSection = document.getElementById("conversations")!;
    fireEvent.click(within(conversationsSection).getByText("2"));
    expect(screen.getByText("Thread 11")).toBeInTheDocument();
    expect(screen.getByText("Thread 12")).toBeInTheDocument();
    expect(screen.queryByText("Thread 1")).not.toBeInTheDocument();

    // Liked Deals tab caps at 10 per page and fetches page 2 on click
    fireEvent.click(screen.getByRole("button", { name: /Liked Deals/ }));
    expect(screen.getByText("Liked Deal 1")).toBeInTheDocument();
    expect(screen.queryByText("Liked Deal 11")).not.toBeInTheDocument();

    fireEvent.click(within(conversationsSection).getByText("2"));
    await waitFor(() => {
      expect(screen.getByText("Liked Deal 11")).toBeInTheDocument();
    });
    expect(screen.getByText("Liked Deal 12")).toBeInTheDocument();
  });

  it("paginates Item Price Alerts, Bookmarked Sites, and Bookmarked Brands at 5 per page in the unified section", async () => {
    authState.current = {
      ...authState.current,
      user: { uid: "firebase-1" },
      profile: { pkey: "user-1", name: "Alice" },
    };

    const sixItems = Array.from({ length: 6 }, (_, idx) => ({
      pkey: `item-${idx + 1}`,
      name: `Alert Item ${idx + 1}`,
      image: `https://example.com/item-${idx + 1}.png`,
    }));
    const sixSites = Array.from({ length: 6 }, (_, idx) => ({
      pkey: `site-${idx + 1}`,
      name: `Alert Site ${idx + 1}`,
      image: `https://example.com/site-${idx + 1}.png`,
    }));
    const sixBrands = Array.from({ length: 6 }, (_, idx) => ({
      pkey: `brand-${idx + 1}`,
      name: `Watched Brand ${idx + 1}`,
      image: `https://example.com/brand-${idx + 1}.png`,
    }));

    fetchBackendWithAuthMock.mockImplementation((path: string) => {
      if (path === "/user-watch/watch-item") {
        return Promise.resolve({ data: sixItems, totalCount: 6 });
      }
      if (path === "/user-watch/watch-site") {
        return Promise.resolve({ data: sixSites, totalCount: 6 });
      }
      if (path === "/user-watch/watch-brand") {
        return Promise.resolve({ data: sixBrands, totalCount: 6 });
      }
      return Promise.resolve({ data: [], totalCount: 0 });
    });

    render(
      <AntdApp>
        <HomePageClient data={EMPTY_DASHBOARD} />
      </AntdApp>,
    );

    const priceWatch = document.getElementById("price-watch")!;
    await waitFor(() => {
      expect(within(priceWatch).getByText("Alert Item 1")).toBeInTheDocument();
    });
    expect(within(priceWatch).getByText("Bookmarks & Active Alerts")).toBeInTheDocument();
    expect(within(priceWatch).getByText("Bookmarked Items (6)")).toBeInTheDocument();
    expect(
      within(priceWatch).getByRole("link", { name: /Manage bookmarks & alerts/i }),
    ).toHaveAttribute("href", "/bookmarks");
    expect(
      within(priceWatch).getByRole("link", { name: /Price charts/i }),
    ).toHaveAttribute("href", "/bookmarks?tab=item");
    expect(
      within(priceWatch).getByRole("link", { name: /Manage site bookmarks/i }),
    ).toHaveAttribute("href", "/bookmarks?tab=site");
    expect(
      within(priceWatch).getByRole("link", { name: /Manage brand bookmarks/i }),
    ).toHaveAttribute("href", "/bookmarks?tab=brand");
    expect(within(priceWatch).getByText("Bookmarked Sites (6)")).toBeInTheDocument();
    expect(within(priceWatch).getByText("Bookmarked Brands (6)")).toBeInTheDocument();

    // Items paginate at 5 per page with item thumbnails
    expect(within(priceWatch).getByText("Alert Item 5")).toBeInTheDocument();
    expect(within(priceWatch).queryByText("Alert Item 6")).not.toBeInTheDocument();
    expect(within(priceWatch).getByRole("img", { name: "Alert Item 1" })).toBeInTheDocument();

    // Sites paginate at 5 per page with site images
    expect(within(priceWatch).getByText("Alert Site 1")).toBeInTheDocument();
    expect(within(priceWatch).getByText("Alert Site 5")).toBeInTheDocument();
    expect(within(priceWatch).queryByText("Alert Site 6")).not.toBeInTheDocument();
    expect(within(priceWatch).getByRole("img", { name: "Alert Site 1" })).toBeInTheDocument();

    // Brands paginate at 5 per page with brand images
    expect(within(priceWatch).getByText("Watched Brand 1")).toBeInTheDocument();
    expect(within(priceWatch).getByText("Watched Brand 5")).toBeInTheDocument();
    expect(within(priceWatch).queryByText("Watched Brand 6")).not.toBeInTheDocument();
    expect(within(priceWatch).getByRole("img", { name: "Watched Brand 1" })).toBeInTheDocument();

    const pageTwoButtons = within(priceWatch).getAllByText("2");
    expect(pageTwoButtons.length).toBe(3);
    fireEvent.click(pageTwoButtons[0]);
    expect(within(priceWatch).getByText("Alert Item 6")).toBeInTheDocument();
    fireEvent.click(pageTwoButtons[1]);
    expect(within(priceWatch).getByText("Alert Site 6")).toBeInTheDocument();
    fireEvent.click(pageTwoButtons[2]);
    expect(within(priceWatch).getByText("Watched Brand 6")).toBeInTheDocument();
  });
});
