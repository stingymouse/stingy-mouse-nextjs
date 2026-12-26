import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/image", () => ({
  default: ({
    alt,
    src,
    className,
  }: {
    alt?: string;
    src?: string;
    className?: string;
  }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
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

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/home",
  useSearchParams: () => new URLSearchParams(),
  redirect: vi.fn(),
}));

vi.mock("@/components/charts/echarts-surface", () => ({
  EChartsSurface: ({ emptyMessage }: { emptyMessage?: string }) => (
    <div data-testid="echarts-mock">{emptyMessage ?? "chart"}</div>
  ),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    profileError: false,
    loading: false,
    configured: false,
    refreshProfile: vi.fn(),
    signin: vi.fn(),
    signup: vi.fn(),
    signinWithProvider: vi.fn(),
    signout: vi.fn(),
    sendPasswordReset: vi.fn(),
    resendVerification: vi.fn(),
  }),
}));

vi.mock("@/i18n/get-request-locale", () => ({
  getRequestLocale: vi.fn(async () => "en" as const),
}));

vi.mock("@/lib/macro-data", () => ({
  getHomeMacroSnapshot: vi.fn(async () => ({
    blsUpdatedLabel: null,
    cpiSeries: [],
    stapleSeries: [],
    unemploymentSeries: null,
    wageSeries: null,
    fxDate: null,
    fxCurrencies: [],
  })),
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    hasBackendOrigin: () => false,
    getHomeDashboardData: vi.fn(async () => ({
      news: [],
      items: [],
      sites: [],
      brands: [],
      events: [],
      newsUpdatedCount: [],
      itemUpdatedCount: [],
      ratingUpdatedCount: [],
      inflationSeries: [],
    })),
    getNewsList: vi.fn(async () => ({
      items: [],
      totalCount: 0,
      sort: "created_at",
      includeCrawled: false,
    })),
    getItemList: vi.fn(async () => ({
      items: [],
      totalCount: 0,
      sort: "created_at",
    })),
    getEntityList: vi.fn(async () => ({
      items: [],
      totalCount: 0,
      sort: "created_at",
    })),
    getEventsByRange: vi.fn(async () => []),
    getEventsByYear: vi.fn(async () => []),
    getEventDetail: vi.fn(async () => null),
    getSearchCounts: vi.fn(async () => ({ news: 0, items: 0, sites: 0, brands: 0, events: 0 })),
    getSearchNewsResults: vi.fn(async () => ({ items: [], totalCount: 0, page: 1 })),
    getSearchItemResults: vi.fn(async () => ({ items: [], totalCount: 0, page: 1 })),
    getSearchSiteResults: vi.fn(async () => ({ items: [], totalCount: 0, page: 1 })),
    getSearchBrandResults: vi.fn(async () => ({ items: [], totalCount: 0, page: 1 })),
    getSearchEventResults: vi.fn(async () => ({ items: [], totalCount: 0, page: 1 })),
  };
});

import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import BrandListRoute from "@/app/(app-shell)/brand-list/[[...slug]]/page";
import EventPage from "@/app/(app-shell)/event-list/[[...slug]]/page";
import HomePage from "@/app/(app-shell)/home/page";
import ItemListRoute from "@/app/(app-shell)/item-list/[[...slug]]/page";
import NewsListRoute from "@/app/(app-shell)/news-list/[[...slug]]/page";
import SearchRoute from "@/app/(app-shell)/search/[[...slug]]/page";
import SiteListRoute from "@/app/(app-shell)/site-list/[[...slug]]/page";

function renderWithShell(ui: React.ReactElement) {
  return render(
    <ThemeProvider initialPreference="light" initialResolved="light">
      <LocaleProvider initialLocale="en">{ui}</LocaleProvider>
    </ThemeProvider>,
  );
}

describe("Catalog & discovery pages (zero-backend resilient)", () => {
  it("renders /home dashboard cleanly without backend data", async () => {
    renderWithShell(await HomePage());
    expect(screen.getByRole("heading", { name: /stingymouse/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /browse all deals/i })).toBeInTheDocument();
  });

  it("renders /news-list cleanly", async () => {
    renderWithShell(
      await NewsListRoute({
        params: Promise.resolve({ slug: [] }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /item-list cleanly", async () => {
    renderWithShell(
      await ItemListRoute({
        params: Promise.resolve({ slug: [] }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /site-list cleanly", async () => {
    renderWithShell(
      await SiteListRoute({
        params: Promise.resolve({ slug: [] }),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /brand-list cleanly", async () => {
    renderWithShell(
      await BrandListRoute({
        params: Promise.resolve({ slug: [] }),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /event-list cleanly", async () => {
    renderWithShell(
      await EventPage({
        params: Promise.resolve({ slug: [] }),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
  });

  it("renders /search landing page with inline search input", async () => {
    renderWithShell(
      await SearchRoute({
        params: Promise.resolve({ slug: [] }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByRole("searchbox")).toBeInTheDocument();
  });

  it("renders /search keyword results cleanly on all and per-entity tabs", async () => {
    renderWithShell(
      await SearchRoute({
        params: Promise.resolve({ slug: ["keyword", "laptop"] }),
        searchParams: Promise.resolve({ page: "2" }),
      }),
    );
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/laptop/i);

    renderWithShell(
      await SearchRoute({
        params: Promise.resolve({ slug: ["keyword", "laptop", "tab", "events"] }),
        searchParams: Promise.resolve({ page: "1", includeCrawled: "1" }),
      }),
    );
    expect(screen.getAllByRole("heading", { level: 1 }).length).toBeGreaterThanOrEqual(2);
  });
});
