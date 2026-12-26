import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityKeywordCandidates,
  getBrandCount,
  getBrandItems,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getBrandRatingStats,
  getBrandRecentNews,
  getEntityDetail,
  getEntityExperiences,
  getFamilyBranchItems,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getRatingScoreGroup,
} from "@/lib/stingy-mouse-api";
import { renderBrandDetailRoute } from "./route-content";

vi.mock("./brand-detail-route-client", () => ({ BrandDetailRouteClient: () => null }));

const brandId = "brand-1";
const brand = { pkey: brandId, name: "Acme" };
const families = [{ pkey: "family-1", name: "Tools" }];

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stingy-mouse-api")>()),
  buildEntityKeywordCandidates: vi.fn(),
  getBrandCount: vi.fn().mockResolvedValue(null),
  getBrandFamilies: vi.fn().mockImplementation(async () => families),
  getBrandItems: vi.fn().mockResolvedValue({ items: [], totalCount: 0, sort: "year" }),
  getBrandLatestItems: vi.fn().mockResolvedValue([]),
  getBrandLatestRatedItems: vi.fn().mockResolvedValue([]),
  getBrandPopularItems: vi.fn().mockResolvedValue([]),
  getBrandRatingStats: vi.fn().mockResolvedValue(null),
  getBrandRecentNews: vi.fn().mockResolvedValue([]),
  getEntityDetail: vi.fn().mockImplementation(async () => brand),
  getEntityExperiences: vi.fn().mockResolvedValue(null),
  getFamilyBranchItems: vi.fn().mockResolvedValue([]),
  getKeywordNewsByCandidates: vi.fn(),
  getKeywordTrendByCandidates: vi.fn(),
  getRatingScoreGroup: vi.fn().mockResolvedValue(null),
}));

describe("brand detail routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(buildEntityKeywordCandidates).mockReturnValue([brand.name]);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue({ default: { timelineData: [] } });
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue({ articles: [] });
  });

  it("loads the General overview along with Google Trends and external articles", async () => {
    const trend = { default: { timelineData: [{ formattedTime: "Oct 1, 2026", value: [80] }] } };
    const articles = { articles: [{ title: "Acme press release" }] };
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trend);
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(articles);

    const page = await renderBrandDetailRoute(brandId);

    expect(getBrandPopularItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandLatestItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandRecentNews).not.toHaveBeenCalled();
    expect(buildEntityKeywordCandidates).toHaveBeenCalledExactlyOnceWith(brand);
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(page.props).toMatchObject({
      currentView: "info",
      initialFamilies: families,
      initialRecentNews: [],
      initialTrendData: trend,
      initialKeywordNews: articles,
    });
  });

  it.each([
    { rest: ["family"], selectedYear: null },
    { rest: ["family", "family-1", "2025"], selectedYear: "2025" },
  ])("keeps existing family paths working for $rest", async ({ rest, selectedYear }) => {
    const familyItems = [{ pkey: "item-1", name: "Hammer" }];
    vi.mocked(getFamilyBranchItems).mockResolvedValue(familyItems);

    const page = await renderBrandDetailRoute(brandId, rest);

    expect(getFamilyBranchItems).toHaveBeenCalledExactlyOnceWith("family-1");
    expect(page.props).toMatchObject({
      currentView: "family",
      initialSelectedFamilyId: "family-1",
      initialSelectedYear: selectedYear,
      initialFamilyItems: familyItems,
    });
  });

  it("loads the paginated catalog on the /catalog route", async () => {
    const catalog = {
      items: [{ pkey: "item-1", name: "Hammer Pro", year: 2026 }],
      totalCount: 1,
      sort: "year",
    };
    vi.mocked(getBrandItems).mockResolvedValue(catalog);

    const page = await renderBrandDetailRoute(brandId, ["catalog"]);

    expect(getBrandItems).toHaveBeenCalledExactlyOnceWith(brandId, 1, "year");
    expect(page.props).toMatchObject({
      currentView: "catalog",
      initialCatalog: catalog,
    });
  });

  it.each(["analytics", "analystics"])("loads analytics, score group, articles, and trends in %s", async (view) => {
    const articles = { articles: [{ title: "Sample article" }] };
    const trend = { values: [1, 2] };
    const scoreGroup = { avg: { _avg: { rating: 9 }, _count: 4 }, group: [] };
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(articles);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trend);
    vi.mocked(getRatingScoreGroup).mockResolvedValue(scoreGroup);

    const page = await renderBrandDetailRoute(brandId, [view]);

    expect(buildEntityKeywordCandidates).toHaveBeenCalledExactlyOnceWith(brand);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getRatingScoreGroup).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandRecentNews).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({
      currentView: "analytics",
      initialKeywordNews: articles,
      initialTrendData: trend,
      initialScoreGroup: scoreGroup,
    });
  });

  it("starts core analytics before brand details and skips keyword requests when there are no candidates", async () => {
    const details = Promise.withResolvers<Awaited<ReturnType<typeof getEntityDetail>>>();
    vi.mocked(getEntityDetail).mockReturnValueOnce(details.promise);
    vi.mocked(buildEntityKeywordCandidates).mockReturnValueOnce([]);

    const page = renderBrandDetailRoute(brandId, ["analytics"]);

    expect(getBrandCount).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandRatingStats).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandLatestRatedItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getRatingScoreGroup).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(buildEntityKeywordCandidates).not.toHaveBeenCalled();

    details.resolve(null);
    expect((await page).props).toMatchObject({ initialTrendData: null, initialKeywordNews: null });
    expect(getKeywordTrendByCandidates).not.toHaveBeenCalled();
    expect(getKeywordNewsByCandidates).not.toHaveBeenCalled();
  });

  it("fetches recent brand deals in Related News while retaining trends and articles", async () => {
    const recentNews = [{ pkey: "news-1", title: "A deal on a hammer", price: 10 }];
    vi.mocked(getBrandRecentNews).mockResolvedValue(recentNews);

    const page = await renderBrandDetailRoute(brandId, ["news"]);

    expect(getBrandRecentNews).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandPopularItems).not.toHaveBeenCalled();
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(page.props).toMatchObject({ currentView: "news", initialRecentNews: recentNews });
  });

  it("keeps the overview content at the existing Discussion URL", async () => {
    const page = await renderBrandDetailRoute(brandId, ["discussion"]);

    expect(page.props.currentView).toBe("discussion");
    expect(getBrandPopularItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandLatestItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(brandId);
  });
});
