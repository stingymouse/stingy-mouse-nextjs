import React from "react";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const {
  pushMock,
  replaceMock,
  refreshMock,
  signoutMock,
  signinWithProviderMock,
  pathnameValue,
  searchParamsValue,
  authState,
  lastChartOptions,
  lastPointClicks,
} = vi.hoisted(() => ({
  pushMock: vi.fn(),
  replaceMock: vi.fn(),
  refreshMock: vi.fn(),
  signoutMock: vi.fn(async () => {}),
  signinWithProviderMock: vi.fn(async () => {}),
  pathnameValue: { current: "/search/keyword/camera" },
  searchParamsValue: { current: new URLSearchParams() },
  authState: {
    current: {
      user: null as unknown,
      profile: null as Record<string, unknown> | null,
      profileError: false,
      loading: false,
      configured: true,
    },
  },
  lastChartOptions: [] as Array<Record<string, unknown>>,
  lastPointClicks: [] as Array<(params: unknown) => void>,
}));

vi.mock("next/image", () => ({
  default: ({ alt, src, className }: { alt?: string; src?: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    scroll: _scroll,
    replace: _replace,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & {
    href: string;
    scroll?: boolean;
    replace?: boolean;
  }) => {
    void _scroll;
    void _replace;
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
    replace: replaceMock,
    refresh: refreshMock,
    prefetch: vi.fn(),
  }),
  usePathname: () => pathnameValue.current,
  useSearchParams: () => searchParamsValue.current,
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: ({
    option,
    emptyMessage,
    onPointClick,
  }: {
    option: Record<string, unknown> | null;
    emptyMessage?: string;
    onPointClick?: (params: unknown) => void;
  }) => {
    if (option) {
      lastChartOptions.push(option);
    }
    if (onPointClick) {
      lastPointClicks.push(onPointClick);
    }
    return <div data-testid="modern-chart-surface">{option ? "chart-ready" : emptyMessage}</div>;
  },
}));

vi.mock("@/components/providers/auth-provider", () => {
  const buildAuth = () => ({
    ...authState.current,
    refreshProfile: vi.fn(),
    signin: vi.fn(),
    signup: vi.fn(),
    signinWithProvider: signinWithProviderMock,
    signout: signoutMock,
    sendPasswordReset: vi.fn(),
    resendVerification: vi.fn(),
  });
  return {
    useAuth: buildAuth,
    useAuthOrGuest: buildAuth,
  };
});

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getSearchAutocomplete: vi.fn(async () => ({
      brands: { items: [{ id: 1, name: "Sony" }], totalCount: 1 },
      news: { items: [{ id: 2, title: "Sony Camera Deal" }], totalCount: 1 },
      items: { items: [{ id: 3, name: "Alpha A7" }], totalCount: 1 },
      sites: { items: [{ id: 4, name: "BestStore" }], totalCount: 1 },
      events: { items: [{ id: 5, name: "Sony Expo" }], totalCount: 1 },
    })),
  };
});

import AntdProvider from "@/components/providers/antd-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LoginPageClient } from "@/components/page/auth/login-page-client";
import { BrandListControls } from "@/components/page/brand/brand-list-controls";
import { EventListPage } from "@/components/page/event/event-list-page";
import GlobalFooter from "@/components/page/footer";
import GlobalHeader from "@/components/page/header";
import { HomeAnalyticsSection } from "@/components/page/home/home-analytics-section";
import { ItemAnalyticsSection } from "@/components/page/item/item-analytics-section";
import { LogoutPageClient } from "@/components/page/auth/logout-page-client";
import { normalizeChartDateValue } from "@/components/page/news/news-analytics-section.helpers";
import { ItemListControls } from "@/components/page/item/item-list-controls";
import { NewsListControls } from "@/components/page/news/news-list-controls";
import { NewsListPage } from "@/components/page/news/news-list-page";
import { SearchHeroForm, SearchUpdateToggle } from "@/components/page/search/search-client";
import { SearchPage } from "@/components/page/search/search-page";
import { EntityDiscussionSection } from "@/components/page/shared/entity-discussion-thread";
import { getSearchAutocomplete } from "@/lib/stingy-mouse-api";

function renderWithShell(ui: React.ReactElement) {
  return render(
    <ThemeProvider initialPreference="light" initialResolved="light">
      <LocaleProvider initialLocale="en">
        <AntdProvider>{ui}</AntdProvider>
      </LocaleProvider>
    </ThemeProvider>,
  );
}

describe("Shell, home, search, controls, events, and login interactive workflows", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    lastChartOptions.length = 0;
    lastPointClicks.length = 0;
    window.localStorage.clear();
    document.documentElement.lang = "";
    document.cookie = "stingymouse.locale=; path=/; max-age=0";
    document.cookie = "stingymouse.theme=; path=/; max-age=0";
    pathnameValue.current = "/search/keyword/camera";
    searchParamsValue.current = new URLSearchParams();
    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: false,
      configured: true,
    };
  });

  it("focuses header search without the React 19 element ref warning", () => {
    const consoleError = vi.spyOn(console, "error");

    try {
      renderWithShell(<GlobalHeader />);
      fireEvent.keyDown(window, { key: "k", ctrlKey: true });

      expect(screen.getByRole("combobox")).toHaveFocus();
      expect(consoleError.mock.calls.map(([message]) => message)).not.toContainEqual(
        expect.stringContaining("Accessing element.ref"),
      );
    } finally {
      consoleError.mockRestore();
    }
  });

  it("hides the create button from guest visitors in the header and mobile drawer", () => {
    renderWithShell(<GlobalHeader />);

    // Desktop header (guest): no create link.
    expect(
      screen.queryByRole("link", { name: "Create" }),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open navigation menu/i }));

    // Mobile drawer (guest): still no create link anywhere in the document
    // (the drawer action buttons live outside the <nav> landmark), while the
    // login entry point — named "Login" in the drawer — remains available.
    expect(
      screen.queryByRole("link", { name: "Create" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Login" })).toBeInTheDocument();
  });

  it("groups secondary nav links into the More dropdown and restricts Categories and Families to signed-in users", async () => {
    const { rerender } = renderWithShell(<GlobalHeader />);

    const primaryNav = screen.getByRole("navigation", { name: "Primary navigation" });
    expect(primaryNav).toHaveTextContent("News");
    expect(primaryNav).toHaveTextContent("Items");
    expect(primaryNav).toHaveTextContent("Sites");
    expect(primaryNav).toHaveTextContent("Brands");
    expect(primaryNav).toHaveTextContent("Events");
    expect(primaryNav).not.toHaveTextContent("Programs");
    expect(primaryNav).not.toHaveTextContent("Categories");
    expect(primaryNav).not.toHaveTextContent("Families");

    const moreButton = screen.getByRole("button", { name: "More" });
    expect(moreButton).not.toHaveAttribute("data-active");

    fireEvent.click(moreButton);
    expect(await screen.findByRole("menuitem", { name: "Programs" })).toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Events" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Categories" })).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem", { name: "Families" })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Programs" }));
    expect(pushMock).toHaveBeenCalledWith("/programs");

    // Signed-in user visiting /item-families sees Categories & Families and active More state
    pathnameValue.current = "/item-families";
    authState.current = {
      user: { uid: "u-1" },
      profile: { name: "Alex" },
      profileError: false,
      loading: false,
      configured: true,
    };

    rerender(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <LocaleProvider initialLocale="en">
          <AntdProvider>
            <GlobalHeader />
          </AntdProvider>
        </LocaleProvider>
      </ThemeProvider>,
    );

    const activeMoreButton = screen.getByRole("button", { name: "More" });
    expect(activeMoreButton).toHaveAttribute("data-active", "true");

    fireEvent.click(activeMoreButton);
    expect(await screen.findByRole("menuitem", { name: "Programs" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Categories" })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Families" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("menuitem", { name: "Categories" }));
    expect(pushMock).toHaveBeenCalledWith("/item-categories");

    // Mobile drawer shows the More section with Families marked active
    fireEvent.click(screen.getByRole("button", { name: /open navigation menu/i }));
    const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i });
    const familiesLink = mobileNav.querySelector('a[href="/item-families"]');
    expect(familiesLink).toHaveAttribute("aria-current", "page");
    if (familiesLink) {
      fireEvent.click(familiesLink);
    }
  });

  it("handles GlobalHeader mobile drawer, search submit, autocomplete, logged-in avatar, and GlobalFooter switchers", async () => {
    authState.current = {
      user: { uid: "u-1" },
      profile: { name: "Alex", icon: "https://example.com/avatar.png" },
      profileError: false,
      loading: false,
      configured: true,
    };

    renderWithShell(
      <div>
        <GlobalHeader />
        <GlobalFooter />
      </div>,
    );

    expect(screen.getByAltText("Alex")).toBeInTheDocument();
    // The avatar wrapper must carry a definite size: the img uses percentage
    // sizing, which collapses to the image's natural size inside antd's
    // auto-height icon wrapper and blows up over the page.
    expect(screen.getByAltText("Alex").parentElement).toHaveClass(
      "h-8",
      "w-8",
      "overflow-hidden",
      "rounded-[var(--sm-radius-sm)]",
    );
    // Signed-in users keep the create entry point.
    expect(screen.getByRole("link", { name: "Create" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /open navigation menu/i }));
    const mobileNav = screen.getByRole("navigation", { name: /mobile navigation/i });
    expect(mobileNav).toBeInTheDocument();
    const drawerLinks = mobileNav.querySelectorAll("a");
    if (drawerLinks[0]) {
      fireEvent.click(drawerLinks[0]);
    }

    fireEvent.click(screen.getByRole("button", { name: /toggle search/i }));
    const searchForms = screen.getAllByRole("search");
    expect(searchForms.length).toBeGreaterThanOrEqual(2);

    const desktopInput = searchForms[0].querySelector("input");
    if (desktopInput) {
      fireEvent.change(desktopInput, { target: { value: "sony" } });
      fireEvent.submit(searchForms[0]);
      await waitFor(() => {
        expect(pushMock).toHaveBeenCalledWith("/search/keyword/sony");
      });
    }

    await waitFor(
      () => {
        expect(pushMock).toHaveBeenCalled();
      },
      { timeout: 1000 },
    );

    fireEvent.keyDown(window, { key: "/" });
    fireEvent.keyDown(window, { key: "k", ctrlKey: true });

    // Theme and language now live under the single user dropdown. Open it,
    // hover the Theme submenu (antd popup submenus expand on hover, and the
    // caret icon pads the accessible name), and pick System...
    fireEvent.click(screen.getByRole("button", { name: "User Panel" }));
    fireEvent.mouseEnter(await screen.findByRole("menuitem", { name: /Theme/ }));
    const systemItem = await screen.findByRole("menuitem", { name: "System" });
    fireEvent.click(systemItem);

    // ...re-open for Dark...
    fireEvent.click(screen.getByRole("button", { name: "User Panel" }));
    fireEvent.mouseEnter(await screen.findByRole("menuitem", { name: /Theme/ }));
    const darkItem = await screen.findByRole("menuitem", { name: /dark|oscuro/i });
    fireEvent.click(darkItem);
    expect(document.documentElement.dataset.theme).toBe("dark");

    // ...and switch to Español through the Language submenu.
    fireEvent.click(screen.getByRole("button", { name: "User Panel" }));
    fireEvent.mouseEnter(await screen.findByRole("menuitem", { name: /Language/ }));
    const spanishItem = await screen.findByRole("menuitem", { name: "Español" });
    fireEvent.click(spanishItem);
    expect(refreshMock).toHaveBeenCalled();
  });

  it("validates SearchHeroForm, toggles SearchUpdateToggle, and renders SearchPage results across tabs", async () => {
    renderWithShell(
      <div>
        <SearchHeroForm
          placeholder="Search deals..."
          submitLabel="Search"
          minimumLength={3}
          shortHint="Enter at least 3 characters"
        />
        <SearchUpdateToggle
          keyword="camera"
          currentPage={1}
          sort=""
          includeCrawled={false}
          label="Updates"
          onLabel="On"
          offLabel="Off"
        />
        <SearchPage
          keyword="camera"
          activeTab="news"
          newsResults={{
            items: [
              {
                id: "n-1",
                title: "Camera Flash Sale",
                price: 499.5,
                shipping: 0,
                created_at: "2026-10-01T00:00:00Z",
                Site: { id: "s-1", name: "PhotoMart" },
                Item: { id: "i-1", name: "Mirrorless Kit" },
              },
            ],
            totalCount: 25,
            page: 2,
          }}
          itemResults={{ items: [{ id: "i-1", name: "Mirrorless Kit" }], totalCount: 1, page: 1 }}
          siteResults={{ items: [{ id: "s-1", name: "PhotoMart" }], totalCount: 1, page: 1 }}
          brandResults={{ items: [{ id: "b-1", name: "Sony" }], totalCount: 1, page: 1 }}
          eventResults={{ items: [{ id: "e-1", name: "Camera Expo" }], totalCount: 1, page: 1 }}
          counts={{ news: 25, items: 1, sites: 1, brands: 1, events: 1 }}
          newsSort=""
          includeCrawled={false}
          minimumLength={3}
          locale="en"
        />
        <SearchPage
          keyword="camera"
          activeTab="items"
          newsResults={null}
          itemResults={{ items: [{ id: "i-1", name: "Mirrorless Kit" }], totalCount: 1, page: 1 }}
          siteResults={null}
          brandResults={null}
          eventResults={null}
          counts={{ news: 0, items: 1, sites: 0, brands: 0, events: 0 }}
          newsSort=""
          includeCrawled={false}
          minimumLength={3}
          locale="en"
        />
      </div>,
    );

    const searchInputs = screen.getAllByRole("searchbox");
    fireEvent.change(searchInputs[0], { target: { value: "ab" } });
    fireEvent.submit(searchInputs[0].closest("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent("Enter at least 3 characters");

    fireEvent.change(searchInputs[0], { target: { value: "camera" } });
    fireEvent.submit(searchInputs[0].closest("form")!);
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search/keyword/camera");
    });

    fireEvent.click(screen.getByRole("button", { name: /updates off/i }));
    expect(pushMock).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("link", { name: "Camera Flash Sale" })).toBeInTheDocument();
  });

  it("keeps the header search on short queries and submits at the minimum length", async () => {
    renderWithShell(<GlobalHeader />);

    const searchForms = screen.getAllByRole("search");
    const desktopInput = searchForms[0]?.querySelector("input");
    expect(desktopInput).not.toBeNull();

    fireEvent.change(desktopInput!, { target: { value: "a" } });
    fireEvent.submit(searchForms[0]);
    expect(pushMock).not.toHaveBeenCalled();

    fireEvent.change(desktopInput!, { target: { value: "ab" } });
    fireEvent.submit(searchForms[0]);
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search/keyword/ab");
    });
  });

  it("opens the correct header suggestion when multiple deals share a title", async () => {
    const title = "Costco iPad deal";
    const firstDeal = { pkey: "first-deal", title };
    const secondDeal = { pkey: "second-deal", title };
    const emptyGroup = { items: [], totalCount: 0 };

    await vi.mocked(getSearchAutocomplete).withImplementation(
      async () => ({
        brands: emptyGroup,
        news: { items: [firstDeal, secondDeal, firstDeal], totalCount: 3 },
        items: emptyGroup,
        sites: emptyGroup,
        events: emptyGroup,
      }),
      async () => {
        renderWithShell(<GlobalHeader />);

        const input = screen.getByRole("combobox");
        fireEvent.mouseDown(input);
        fireEvent.change(input, { target: { value: "costco" } });

        const suggestions = await screen.findAllByRole("option", { name: title });
        expect(suggestions).toHaveLength(2);

        fireEvent.click(suggestions[0]);
        expect(pushMock).toHaveBeenLastCalledWith("/news-detail/first-deal");
        expect(input).toHaveValue(title);

        fireEvent.mouseDown(input);
        const reopenedSuggestions = await screen.findAllByRole("option", { name: title });
        fireEvent.click(reopenedSuggestions[1]);
        expect(pushMock).toHaveBeenLastCalledWith("/news-detail/second-deal");
      },
    );
  });

  it("threads minimumLength into the search results header form", async () => {
    renderWithShell(
      <SearchPage
        keyword="camera"
        activeTab="news"
        newsResults={{
          items: [
            {
              id: "n-1",
              title: "Camera Flash Sale",
              price: 499.5,
              shipping: 0,
              created_at: "2026-10-01T00:00:00Z",
              Site: { id: "s-1", name: "PhotoMart" },
              Item: { id: "i-1", name: "Mirrorless Kit" },
            },
          ],
          totalCount: 1,
          page: 1,
        }}
        itemResults={null}
        siteResults={null}
        brandResults={null}
        eventResults={null}
        counts={{ news: 1, items: 0, sites: 0, brands: 0, events: 0 }}
        newsSort=""
        includeCrawled={false}
        minimumLength={4}
        locale="en"
      />,
    );

    const searchInput = screen.getByRole("searchbox");
    fireEvent.change(searchInput, { target: { value: "abc" } });
    fireEvent.submit(searchInput.closest("form")!);
    expect(screen.getByRole("alert")).toHaveTextContent("4");

    fireEvent.change(searchInput, { target: { value: "abcd" } });
    fireEvent.submit(searchInput.closest("form")!);
    await waitFor(() => {
      expect(pushMock).toHaveBeenCalledWith("/search/keyword/abcd/tab/news");
    });
  });

  it("renders HomeAnalyticsSection in populated and fallback/negative modes and exercises chart interactions", () => {
    const inflationRows = Array.from({ length: 14 }, (_, idx) => ({
      year: idx < 12 ? "2025" : "2026",
      periodName: [
        "January",
        "February",
        "March",
        "April",
        "May",
        "June",
        "July",
        "August",
        "September",
        "October",
        "November",
        "December",
      ][idx % 12],
      value: String(300 + idx * 2),
    })).reverse();

    const { rerender } = renderWithShell(
      <HomeAnalyticsSection
        data={{
          news: [
            {
              id: "news-1",
              title: "OLED Monitor Drop",
              count: 420,
              price: 699,
              formal_price: 999,
              shipping: 15,
              created_at: new Date().toISOString(),
              rating: { _avg: { rating: 9 } },
            },
          ],
          items: [
            { id: "item-1", name: "OLED Monitor (27 in)", count: 310 },
            { id: "item-2", name: "USB-C / HDMI Hub", count: 150 },
            { id: "item-3", name: "Model X)", count: 80 },
          ],
          sites: [{ id: "site-1", name: "TechOutlet Long Storefront Name", count: 220, rating: { _avg: { rating: 8 } } }],
          brands: [{ id: "brand-1", name: "ApexDisplay", count: 500 }],
          events: [
            {
              id: "evt-1",
              title: "Winter Tech Expo",
              start_time: "2026-12-10T00:00:00Z",
              end_time: "2026-12-20T00:00:00Z",
            },
          ],
          newsUpdatedCount: [{ count: 120 }, { count: 80 }],
          itemUpdatedCount: [{ count: 60 }, { count: 40 }],
          ratingUpdatedCount: [{ count: 90 }, { count: 60 }],
          inflationSeries: [
            {
              name: "US CPI",
              data: { Results: { series: [{ data: inflationRows }] } },
            },
          ],
        }}
      />,
    );

    expect(screen.getAllByText("ApexDisplay").length).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("TechOutlet Long Storefront Name").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("OLED Monitor (27 in)").length,
    ).toBeGreaterThanOrEqual(1);
    expect(
      screen.getAllByText("USB-C / HDMI Hub").length,
    ).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("-30%").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Most Popular Store")).toBeInTheDocument();
    expect(screen.getByText("OLED Monitor Drop")).toBeInTheDocument();

    // Exercise point click callbacks
    for (const handler of lastPointClicks) {
      handler({ data: { entity: { id: "item-1" } } });
    }

    // Switch entity tab to stores and toggle YoY % switch
    const storesTab = screen.queryByRole("button", { name: /stores/i });
    if (storesTab) {
      fireEvent.click(storesTab);
    }
    const switches = screen.getAllByRole("switch");
    if (switches.length > 0) {
      fireEvent.click(switches[0]);
    }

    // Also render negative-change and recent-news fallback state (with BLS KPI fallback)
    rerender(
      <ThemeProvider initialPreference="light" initialResolved="light">
        <LocaleProvider initialLocale="en">
          <AntdProvider>
            <HomeAnalyticsSection
              macro={{
                blsUpdatedLabel: "Nov 2026",
                cpiSeries: [
                  {
                    id: "CUUR0000SA0",
                    label: "All Items",
                    shortLabel: "All Items",
                    group: "core",
                    latestValue: 330,
                    latestLabel: "Nov 2026",
                    yoyPercent: 2.75,
                    points: [],
                  },
                ],
                stapleSeries: [],
                unemploymentSeries: null,
                wageSeries: null,
                fxDate: null,
                fxCurrencies: [],
              }}
              data={{
                news: [{ id: "n-fallback", title: "Fresh News Without Views" }],
                items: [],
                sites: [],
                brands: [],
                events: [],
                newsUpdatedCount: [{ count: 10 }, { count: 20 }],
                itemUpdatedCount: [{ count: 5 }, { count: 15 }],
                ratingUpdatedCount: [{ count: 10 }, { count: 25 }],
                inflationSeries: [],
              }}
            />
          </AntdProvider>
        </LocaleProvider>
      </ThemeProvider>,
    );
    expect(screen.getByText("Fresh News Without Views")).toBeInTheDocument();
    expect(screen.getAllByText("+2.75%").length).toBeGreaterThanOrEqual(1);
  });

  it("toggles NewsListControls, BrandListControls, ItemListControls, and EventListPage views & drawer", () => {
    const sampleEvent = {
      id: "evt-42",
      title: "Holiday Deal Drop",
      description: "Big seasonal event",
      start_time: "2026-12-15T12:00:00Z",
      end_time: "2026-12-16T12:00:00Z",
      User: { pkey: "u-9", name: "Curator" },
    };

    const onViewModeChange = vi.fn();

    renderWithShell(
      <div>
        <NewsListControls
          sortOptions={[
            { label: "Latest", href: "/news-list", active: true },
            { label: "Popular", href: "/news-list/sort/count", active: false },
          ]}
          groupLabel="Sort deals"
          typeOptions={[
            { label: "All", href: "/news-list", active: true },
            { label: "News only", href: "/news-list?type=news", active: false },
            { label: "Discussion only", href: "/news-list?type=discussion", active: false },
          ]}
          typeLabel="Post type"
          updatesLabel="Crawled updates"
          onLabel="On"
          offLabel="Off"
          toggleHref="/news-list?includeCrawled=1"
          includeCrawled={false}
          viewMode="grid"
          onViewModeChange={onViewModeChange}
          viewLabel="View"
          gridLabel="Grid"
          listLabel="List view"
        />
        <BrandListControls
          sortOptions={[
            { label: "Popular", href: "/brand-list", active: true },
            { label: "A-Z", href: "/brand-list/sort/name", active: false },
          ]}
          groupLabel="Sort brands"
        />
        <ItemListControls
          sortOptions={[
            { label: "Popular", href: "/item-list", active: true },
            { label: "Latest", href: "/item-list/sort/created_at", active: false },
          ]}
          groupLabel="Sort items"
          baseHref="/item-list"
          brandLabel="Filter by brand"
          brandPlaceholder="Search brands..."
          brandHint="Type 2+ chars"
          brandLoadingText="Loading..."
          brandEmptyText="No brands"
          brandClearLabel="Clear brand"
        />
        <EventListPage
          monthDateIso="2026-12-15T12:00:00Z"
          events={[sampleEvent]}
          selectedEvent={sampleEvent}
        />
      </div>,
    );

    const crawledSwitch = screen.getByRole("switch", { name: "Crawled updates" });
    fireEvent.click(crawledSwitch);
    expect(pushMock).toHaveBeenCalledWith("/news-list?includeCrawled=1", { scroll: false });

    fireEvent.click(screen.getByRole("button", { name: "List view" }));
    expect(onViewModeChange).toHaveBeenCalledWith("list");
    fireEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(onViewModeChange).toHaveBeenCalledWith("grid");

    // EventListPage opens in list mode by default; flip to calendar and back
    expect(screen.getAllByText("Holiday Deal Drop").length).toBeGreaterThanOrEqual(1);
    fireEvent.click(screen.getByRole("button", { name: /^calendar$/i }));
    fireEvent.click(screen.getByRole("button", { name: /^list$/i }));
  });

  it("handles LoginPageClient mode switching, social sign-in, unconfigured warning, and cprofile reset", async () => {
    searchParamsValue.current = new URLSearchParams("cprofile=1&redirect=/settings");
    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: false,
      configured: false,
    };

    renderWithShell(<LoginPageClient />);

    await waitFor(() => {
      expect(signoutMock).toHaveBeenCalledTimes(1);
    });

    fireEvent.click(screen.getByRole("button", { name: /forgot password/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/reset/i);

    fireEvent.click(screen.getByRole("button", { name: /back to sign in/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/sign in/i);

    fireEvent.click(screen.getByRole("button", { name: /sign up →/i }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/create|sign up/i);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /google/i }));
    });
    expect(signinWithProviderMock).toHaveBeenCalledWith("google");

    // Verify error handling when social sign-in fails
    searchParamsValue.current = new URLSearchParams();
    signinWithProviderMock.mockRejectedValueOnce(new Error("Popup blocked"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /github/i }));
    });
    await waitFor(() => {
      expect(screen.getByText("Popup blocked")).toBeInTheDocument();
    });
  });

  it("renders NewsListPage with deals, LoginPageClient redirect when signed in, and GlobalHeader loading state", async () => {
    authState.current = {
      user: { uid: "u-2" },
      profile: { email: "buyer@stingymouse.com" },
      profileError: false,
      loading: false,
      configured: true,
    };

    const { rerender } = renderWithShell(
      <div>
        <GlobalHeader />
        <LoginPageClient />
        <NewsListPage
          items={[
            {
              id: "deal-1",
              title: "4K Projector Special",
              price: 899,
              shipping: 25,
              created_at: "2026-12-01T00:00:00Z",
              Site: { id: "s-1", name: "CinemaHub" },
              Item: { id: "i-1", name: "4K Laser Projector" },
            },
            {
              id: "deal-2",
              title: "Budget Cable Deal",
              price: 9.99,
              shipping: 0,
            },
          ]}
          page={1}
          totalCount={25}
          sort="created_at"
          includeCrawled={true}
          locale="en"
        />
      </div>,
    );

    expect(replaceMock).toHaveBeenCalledWith("/home");
    expect(screen.getByText("4K Projector Special")).toBeInTheDocument();
    expect(screen.getByText("Budget Cable Deal")).toBeInTheDocument();

    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: true,
      configured: true,
    };
    rerender(
      <ThemeProvider initialPreference="dark" initialResolved="dark">
        <LocaleProvider initialLocale="en">
          <AntdProvider>
            <GlobalHeader />
          </AntdProvider>
        </LocaleProvider>
      </ThemeProvider>,
    );
    // The guest trigger stays visible while the session resolves; it is a link
    // to the login page (the dropdown opens on hover).
    expect(screen.getByRole("link", { name: "Open login" })).toBeInTheDocument();

    // Exercise chart date UTC regex branches, discussion thread entries, and LogoutPageClient error fallback
    expect(normalizeChartDateValue("2026-01-01 10:00:00Z")).toBe("2026-01-01T10:00:00.000Z");
    expect(normalizeChartDateValue("2026-01-01 10:00:00+02:00")).toBe("2026-01-01T08:00:00.000Z");
    expect(normalizeChartDateValue("not a valid date")).toBeNull();
    expect(normalizeChartDateValue("not a valid dateZ")).toBeNull();

    renderWithShell(
      <div>
        <ItemAnalyticsSection
          entity={{ pkey: "item-1", name: "Alpha A7" }}
          analytics={{
            itemStats: null,
            brandStats: null,
            pricingRecords: [
              { start_time: "not-a-date", price: 100 },
              { start_time: "not-a-dateZ", price: 120 },
              { start_time: "2026-05-01 10:00:00", price: 90 },
            ],
          }}
        />
        <EntityDiscussionSection
          feelingBar={{
            averageRating: 8,
            ratingCount: 1,
            myStars: 0,
            tags: [],
            suggestions: [],
            communityTagsLabel: "Community tags",
            noTagsText: "No tags",
            isSignedIn: false,
            loginHref: "/login",
          }}
          discussionFeed={[
            {
              id: "c-1",
              pkey: "c-1",
              kind: "comment",
              content: "Solid deal!",
              timestamp: "2026-05-01T10:00:00.000Z",
              user: { name: "Alex" },
            },
            {
              id: "c-2",
              pkey: "c-2",
              kind: "review",
              rating: 8,
              content: null,
              user: { name: "Sam" },
            },
          ]}
          loading={false}
          loadingText="Loading..."
          noFeedText="No discussions"
          fallbackUserText="Member"
          filter="all"
          onFilterChange={() => {}}
          sort="newest"
          onSortChange={() => {}}
          counts={{ all: 2, reviews: 1, comments: 1 }}
          page={1}
          pageSize={10}
          total={2}
          onPageChange={() => {}}
        />
      </div>,
    );
    expect(screen.getByText("Solid deal!")).toBeInTheDocument();

    signoutMock.mockRejectedValueOnce(new Error("network"));
    renderWithShell(<LogoutPageClient />);
    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalledWith("/login");
    });
  });
});
