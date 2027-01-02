import { render, screen } from "@testing-library/react";
import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { authState, fetchBackendWithAuthMock } = vi.hoisted(() => ({
  authState: {
    current: {
      user: null as { uid: string } | null,
      profile: null as Record<string, unknown> | null,
      profileError: false,
      loading: false,
      configured: true,
    },
  },
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/auth-backend-client")>();
  return {
    ...actual,
    fetchBackendWithAuth: fetchBackendWithAuthMock,
  };
});

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => authState.current,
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
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/components/providers/locale-provider", () => ({
  useLocale: () => ({ locale: "en", setLocale: vi.fn() }),
}));

vi.mock("@/components/charts/modern-chart-surface", () => ({
  ModernChartSurface: () => <div data-testid="mock-chart" />,
}));

vi.mock("@/components/page/home/home-macro-dashboard", () => ({
  HomeMacroDashboard: () => <div data-testid="mock-macro" />,
}));

import type { HomeDashboardData } from "@/lib/stingy-mouse-api";
import { HomeAnalyticsSection, PostDealCta } from "./home-analytics-section";

function buildDashboardData(
  overrides: Partial<HomeDashboardData> = {},
): HomeDashboardData {
  return {
    news: [],
    items: [],
    sites: [],
    brands: [],
    events: [],
    newsUpdatedCount: [],
    itemUpdatedCount: [],
    ratingUpdatedCount: [],
    inflationSeries: [],
    ...overrides,
  };
}

describe("PostDealCta", () => {
  beforeEach(() => {
    authState.current = {
      user: null,
      profile: null,
      profileError: false,
      loading: false,
      configured: true,
    };
  });

  it("renders the post-a-deal link for signed-in users", () => {
    authState.current.user = { uid: "u-1" };

    render(<PostDealCta label="Post a Deal" />);

    const link = screen.getByRole("link", { name: "Post a Deal" });
    expect(link).toHaveAttribute("href", "/entity-create/news");
  });

  it("hides the CTA for signed-out visitors", () => {
    const { container } = render(<PostDealCta label="Post a Deal" />);

    expect(container).toBeEmptyDOMElement();
  });

  it("hides the CTA while auth is still resolving to avoid a flash", () => {
    authState.current.loading = true;

    const { container } = render(<PostDealCta label="Post a Deal" />);

    expect(container).toBeEmptyDOMElement();
  });
});

describe("HomeAnalyticsSection Live Leaders", () => {
  beforeEach(() => {
    fetchBackendWithAuthMock.mockReset();
    fetchBackendWithAuthMock.mockResolvedValue({ articles: [] });
  });

  it("renders only the top 3 most viewed items (#1-#3) replacing brand, store, and event rows", () => {
    render(
      <HomeAnalyticsSection
        data={buildDashboardData({
          brands: [{ pkey: "brand-1", name: "Apple", count: 80 }],
          sites: [{ pkey: "site-1", name: "Amazon", count: 95 }],
          events: [{ pkey: "event-1", title: "Christmas Eve" }],
          items: [
            { pkey: "item-4", name: "Fourth Place Mouse", count: 5 },
            { pkey: "item-2", name: "Second Place AirPods", count: 42 },
            { pkey: "item-1", name: "Top MacBook Pro", count: 120 },
            { pkey: "item-3", name: "Third Place Monitor", count: 19 },
          ],
        })}
      />,
    );

    expect(screen.getByText("Live Leaders")).toBeInTheDocument();
    expect(screen.getByText("Most Viewed Items")).toBeInTheDocument();
    expect(screen.getByText("#1")).toBeInTheDocument();
    expect(screen.getByText("#2")).toBeInTheDocument();
    expect(screen.getByText("#3")).toBeInTheDocument();

    const firstLink = screen.getByRole("link", { name: "Top MacBook Pro" });
    const secondLink = screen.getByRole("link", { name: "Second Place AirPods" });
    const thirdLink = screen.getByRole("link", { name: "Third Place Monitor" });

    expect(firstLink).toHaveAttribute("href", "/item-detail/item-1");
    expect(secondLink).toHaveAttribute("href", "/item-detail/item-2");
    expect(thirdLink).toHaveAttribute("href", "/item-detail/item-3");
    expect(screen.queryByText("Fourth Place Mouse")).not.toBeInTheDocument();
    expect(screen.getByText("120 Views")).toBeInTheDocument();
    expect(screen.queryByText("Top Brand")).not.toBeInTheDocument();
    expect(screen.queryByText("Top Store")).not.toBeInTheDocument();
  });

  it("shows the empty fallback when there is no item activity yet", () => {
    render(<HomeAnalyticsSection data={buildDashboardData()} />);

    expect(screen.getByText("No item activity yet.")).toBeInTheDocument();
  });

  it("renders the cached US Breaking News section directly before the macro dashboard without user auth", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      status: "ok",
      updatedAt: "2026-05-05T10:05:00.000Z",
      articles: [
        {
          uuid: "us-1",
          title: "US retail sales beat expectations in Q2",
          description: "Strong consumer spending led by electronics and travel.",
          url: "https://example.com/us-retail",
          image: "https://cdn.example.com/us-retail.webp",
          source: { name: "AP News" },
          publishedAt: "2026-05-05T10:00:00.000Z",
        },
      ],
    });

    const { container } = render(
      <HomeAnalyticsSection
        data={buildDashboardData({
          brands: [{ pkey: "brand-1", name: "Apple", count: 80 }],
          sites: [{ pkey: "site-1", name: "Amazon", count: 95 }],
          items: [{ pkey: "item-1", name: "MacBook Pro", count: 120 }],
        })}
      />,
    );

    const newsSection = container.querySelector("#public-news-feed");
    const macroDashboard = screen.getByTestId("mock-macro");

    expect(newsSection).not.toBeNull();
    expect(
      screen.getByRole("heading", { name: "US Breaking News" }),
    ).toBeInTheDocument();
    expect(
      await screen.findByRole("link", {
        name: "US retail sales beat expectations in Q2",
      }),
    ).toHaveAttribute("href", "https://example.com/us-retail");
    expect(
      screen.getByAltText("US retail sales beat expectations in Q2"),
    ).toHaveAttribute("src", "https://cdn.example.com/us-retail.webp");
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/news/breaking");
    expect(
      Boolean(
        newsSection &&
          newsSection.compareDocumentPosition(macroDashboard) &
            Node.DOCUMENT_POSITION_FOLLOWING,
      ),
    ).toBe(true);
  });
});