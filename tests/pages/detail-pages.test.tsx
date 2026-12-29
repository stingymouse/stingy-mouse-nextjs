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

const { notFoundMock } = vi.hoisted(() => ({
  notFoundMock: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

vi.mock("next/navigation", () => ({
  notFound: () => notFoundMock(),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    refresh: vi.fn(),
    prefetch: vi.fn(),
  }),
  usePathname: () => "/news-detail/demo-1",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/components/charts/echarts-surface", () => ({
  EChartsSurface: () => <div data-testid="echarts-mock" />,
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
  useAuthOrGuest: () => ({
    user: null,
    profile: null,
    loading: false,
  }),
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getNewsDetail: vi.fn(async () => ({
      pkey: "news-1",
      title: "Sample Deal Title",
      description: "Great discount on a sample item.",
      link: "https://example.com/sample-deal",
      price: 49.99,
      formal_price: 99.99,
      published: true,
    })),
    getEntityDetail: vi.fn(async (kind: string, id: string) => ({
      pkey: id,
      name: `Sample ${kind}`,
      description: `Description for ${kind}`,
      published: true,
    })),
    getNewsAnalyticsBundle: vi.fn(async () => ({
      itemStats: null,
      siteStats: null,
      pricingRecords: [],
    })),
    getItemAnalyticsBundle: vi.fn(async () => ({
      itemStats: null,
      brandStats: null,
      pricingRecords: [],
    })),
    getItemRecommend: vi.fn(async () => []),
    getItemNewsList: vi.fn(async () => ({
      items: [],
      totalCount: 0,
      sort: "created_at",
      includeCrawled: false,
    })),
    getSiteRatingStats: vi.fn(async () => null),
    getSiteRecentNews: vi.fn(async () => []),
    getSiteNewsList: vi.fn(async () => ({
      items: [],
      totalCount: 0,
      sort: "created_at",
      includeCrawled: false,
    })),
    getSiteCount: vi.fn(async () => null),
    getSiteRatingRecords: vi.fn(async () => []),
    getSiteCategories: vi.fn(async () => []),
    getRatingScoreGroup: vi.fn(async () => null),
    getBrandFamilies: vi.fn(async () => []),
    getBrandPopularItems: vi.fn(async () => []),
    getBrandLatestItems: vi.fn(async () => []),
    getBrandLatestRatedItems: vi.fn(async () => []),
    getBrandCount: vi.fn(async () => null),
    getBrandRatingStats: vi.fn(async () => null),
    getFamilyBranchItems: vi.fn(async () => []),
    getEntityExperiences: vi.fn(async () => ({ all: [], self: null })),
    getKeywordTrendByCandidates: vi.fn(async () => null),
    getKeywordNewsByCandidates: vi.fn(async () => null),
    getUserDetail: vi.fn(async (id: string) => ({
      pkey: id,
      name: "Sample User",
    })),
    getUserDetailOrThrow: vi.fn(async (id: string) => ({
      pkey: id,
      name: "Sample User",
    })),
  };
});

import AntdProvider from "@/components/providers/antd-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { getNewsDetail } from "@/lib/stingy-mouse-api";
import BrandDetailPage, {
  generateMetadata as generateBrandMetadata,
} from "@/app/(app-shell)/brand-detail/[bid]/[[...rest]]/page";
import ItemDetailRoute, {
  generateMetadata as generateItemMetadata,
} from "@/app/(app-shell)/item-detail/[iid]/page";
import {
  generateMetadata as generateItemViewMetadata,
} from "@/app/(app-shell)/item-detail/[iid]/[view]/page";
import NewsDetailRoute, {
  generateMetadata as generateNewsMetadata,
} from "@/app/(app-shell)/news-detail/[nid]/page";
import {
  generateMetadata as generateNewsViewMetadata,
} from "@/app/(app-shell)/news-detail/[nid]/[view]/page";
import SiteDetailRoute, {
  generateMetadata as generateSiteMetadata,
} from "@/app/(app-shell)/site-detail/[sid]/page";
import {
  generateMetadata as generateSiteViewMetadata,
} from "@/app/(app-shell)/site-detail/[sid]/[view]/page";
import UserPage from "@/app/(app-shell)/user/[userUuid]/page";

function renderWithShell(ui: React.ReactElement) {
  return render(
    <ThemeProvider initialPreference="light" initialResolved="light">
      <LocaleProvider initialLocale="en">
        <AntdProvider>{ui}</AntdProvider>
      </LocaleProvider>
    </ThemeProvider>,
  );
}

describe("Entity & user detail pages", () => {
  it.each([
    { siteName: "   ", linkLabel: "See the deal" },
    { siteName: " Sample Store ", linkLabel: "See the detail at Sample Store" },
  ])("renders the news detail source link as $linkLabel", async ({ siteName, linkLabel }) => {
    vi.mocked(getNewsDetail).mockResolvedValueOnce({
      pkey: "news-1",
      title: "Sample Deal Title",
      link: "https://example.com/sample-deal",
      published: true,
      Site: { pkey: "site-1", name: siteName },
    });
    renderWithShell(await NewsDetailRoute({ params: Promise.resolve({ nid: "news-1" }) }));
    expect(screen.getByText("Sample Deal Title")).toBeInTheDocument();
    const sourceLink = screen.getByRole("link", { name: linkLabel });
    expect(screen.getByRole("tablist").parentElement).toContainElement(sourceLink);
    expect(sourceLink).toHaveAttribute("href", "https://example.com/sample-deal");
    expect(screen.queryByText("90-day low")).not.toBeInTheDocument();
    expect(screen.queryByText("All-time low")).not.toBeInTheDocument();
  });

  it.each([
    { tags: ["90_day_low", "unknown_tag"], labels: ["90-day low"] },
    { tags: ["all_time_low"], labels: ["All-time low"] },
    { tags: ["90_day_low", "all_time_low"], labels: ["All-time low", "90-day low"] },
  ])("shows $labels next to the news price", async ({ tags, labels }) => {
    vi.mocked(getNewsDetail).mockResolvedValueOnce({
      pkey: "news-1",
      title: "Sample Deal Title",
      price: 49.99,
      published: true,
      price_low_tags: tags,
    });

    renderWithShell(await NewsDetailRoute({ params: Promise.resolve({ nid: "news-1" }) }));

    const priceRow = screen.getByText("$49.99", { selector: "p" }).parentElement;
    expect(Array.from(priceRow?.querySelectorAll("li") ?? [], (tag) => tag.textContent)).toEqual(labels);
    expect(screen.getByTestId("your-price-trigger")).toHaveTextContent("$49.99");
  });

  it("renders discussion news cleanly without price card, unknown entity tiles, or outbound-link warning", async () => {
    vi.mocked(getNewsDetail).mockResolvedValueOnce({
      pkey: "disc-1",
      title: "Warehouse Club Membership Discussion",
      description: "Which club membership is worth it?",
      is_discussion: true,
      price: null,
      link: null,
      Item: null,
      Site: null,
      Condition: null,
      published: true,
    });

    renderWithShell(await NewsDetailRoute({ params: Promise.resolve({ nid: "disc-1" }) }));

    expect(screen.getByText("Warehouse Club Membership Discussion")).toBeInTheDocument();
    expect(screen.getAllByText("Discussion").length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText("Free shipping")).not.toBeInTheDocument();
    expect(screen.queryByText("No outbound merchant link is attached to this post.")).not.toBeInTheDocument();
    expect(screen.queryByText("Sold By")).not.toBeInTheDocument();
    expect(screen.queryByText("Item")).not.toBeInTheDocument();

    vi.mocked(getNewsDetail).mockResolvedValueOnce({
      pkey: "disc-2",
      title: "Costco Laptop Discussion",
      description: "Attached site, item, brand, condition, and price.",
      is_discussion: true,
      price: 799,
      link: "https://example.com/topic",
      Item: { pkey: "item-1", name: "Laptop", Brand: { pkey: "brand-1", name: "Acme" } },
      Site: { pkey: "site-1", name: "Costco" },
      Condition: { pkey: "cond-1", name: "New" },
      published: true,
    });

    renderWithShell(await NewsDetailRoute({ params: Promise.resolve({ nid: "disc-2" }) }));

    expect(screen.getByText("Costco Laptop Discussion")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Acme" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Laptop" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Costco" })).toBeInTheDocument();
    expect(screen.getByText("$799", { selector: "p" })).toBeInTheDocument();
  });

  it("renders /item-detail/[iid]", async () => {
    renderWithShell(
      await ItemDetailRoute({
        params: Promise.resolve({ iid: "item-1" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByRole("heading", { name: /sample item/i })).toBeInTheDocument();

    renderWithShell(
      await ItemDetailRoute({
        params: Promise.resolve({ iid: "item-1" }),
        searchParams: Promise.resolve({ page: "2" }),
      }),
    );
    expect(screen.getAllByRole("heading", { name: /sample item/i })).toHaveLength(2);
  });

  it("renders /site-detail/[sid]", async () => {
    renderWithShell(
      await SiteDetailRoute({
        params: Promise.resolve({ sid: "site-1" }),
        searchParams: Promise.resolve({}),
      }),
    );
    expect(screen.getByRole("heading", { name: /sample site/i })).toBeInTheDocument();

    renderWithShell(
      await SiteDetailRoute({
        params: Promise.resolve({ sid: "site-1" }),
        searchParams: Promise.resolve({ page: "2" }),
      }),
    );
    expect(screen.getAllByRole("heading", { name: /sample site/i })).toHaveLength(2);
  });

  it("renders /brand-detail/[bid]", async () => {
    renderWithShell(
      await BrandDetailPage({
        params: Promise.resolve({ bid: "brand-1", rest: [] }),
      }),
    );
    expect(screen.getByRole("heading", { name: /sample brand/i })).toBeInTheDocument();
  });

  it("renders /user/[userUuid]", async () => {
    renderWithShell(
      await UserPage({
        params: Promise.resolve({ userUuid: "user-1" }),
      }),
    );
    expect(screen.getByRole("heading", { name: /sample user/i })).toBeInTheDocument();
  });

  it("triggers notFound for unsafe path-traversal params on entity detail routes", async () => {
    await expect(
      NewsDetailRoute({ params: Promise.resolve({ nid: "../admin" }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      ItemDetailRoute({
        params: Promise.resolve({ iid: "../admin" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      SiteDetailRoute({
        params: Promise.resolve({ sid: "../admin" }),
        searchParams: Promise.resolve({}),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      BrandDetailPage({
        params: Promise.resolve({ bid: "../admin", rest: [] }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
    await expect(
      BrandDetailPage({
        params: Promise.resolve({ bid: "brand-1", rest: ["family", "../evil"] }),
      }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("guards generateMetadata against unsafe entity params across all detail routes", async () => {
    const validMeta = await Promise.all([
      generateBrandMetadata({ params: Promise.resolve({ bid: "brand-1" }) }),
      generateItemMetadata({
        params: Promise.resolve({ iid: "item-1" }),
        searchParams: Promise.resolve({}),
      }),
      generateItemViewMetadata({
        params: Promise.resolve({ iid: "item-1", view: "news" }),
        searchParams: Promise.resolve({}),
      }),
      generateNewsMetadata({ params: Promise.resolve({ nid: "news-1" }) }),
      generateNewsViewMetadata({ params: Promise.resolve({ nid: "news-1", view: "analytics" }) }),
      generateSiteMetadata({
        params: Promise.resolve({ sid: "site-1" }),
        searchParams: Promise.resolve({}),
      }),
      generateSiteViewMetadata({
        params: Promise.resolve({ sid: "site-1", view: "analytics" }),
        searchParams: Promise.resolve({}),
      }),
    ]);
    for (const meta of validMeta) {
      expect(meta.title).toBeTruthy();
    }

    const unsafeMeta = await Promise.all([
      generateBrandMetadata({ params: Promise.resolve({ bid: ".." }) }),
      generateItemMetadata({
        params: Promise.resolve({ iid: "../admin" }),
        searchParams: Promise.resolve({}),
      }),
      generateItemViewMetadata({
        params: Promise.resolve({ iid: "../admin", view: "news" }),
        searchParams: Promise.resolve({}),
      }),
      generateNewsMetadata({ params: Promise.resolve({ nid: ".." }) }),
      generateNewsViewMetadata({ params: Promise.resolve({ nid: "..", view: "analytics" }) }),
      generateSiteMetadata({
        params: Promise.resolve({ sid: "../admin" }),
        searchParams: Promise.resolve({}),
      }),
      generateSiteViewMetadata({
        params: Promise.resolve({ sid: "../admin", view: "analytics" }),
        searchParams: Promise.resolve({}),
      }),
    ]);
    expect(unsafeMeta.map((m) => m.title)).toEqual([
      "Brand Detail",
      "Item Detail",
      "Item Detail",
      "Deal Detail",
      "Deal Detail",
      "Store Detail",
      "Store Detail",
    ]);
  });
});
