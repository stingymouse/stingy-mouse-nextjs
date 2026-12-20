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
}));

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getNewsDetail: vi.fn(async () => ({
      pkey: "news-1",
      title: "Sample Deal Title",
      description: "Great discount on a sample item.",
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
      recentSiteNews: [],
    })),
    getItemAnalyticsBundle: vi.fn(async () => ({
      itemStats: null,
      brandStats: null,
      pricingRecords: [],
      recentBrandNews: [],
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
import BrandDetailPage from "@/app/(app-shell)/brand-detail/[bid]/[[...rest]]/page";
import ItemDetailRoute from "@/app/(app-shell)/item-detail/[iid]/page";
import NewsDetailRoute from "@/app/(app-shell)/news-detail/[nid]/page";
import SiteDetailRoute from "@/app/(app-shell)/site-detail/[sid]/page";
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
  it("renders /news-detail/[nid]", async () => {
    renderWithShell(await NewsDetailRoute({ params: Promise.resolve({ nid: "news-1" }) }));
    expect(screen.getByText("Sample Deal Title")).toBeInTheDocument();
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
});
