import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityKeywordCandidates,
  getBrandCount,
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
} from "@/lib/stingy-mouse-api";
import { renderBrandDetailRoute } from "./route-content";

vi.mock("./brand-detail-route-client", () => ({ BrandDetailRouteClient: () => null }));

const brandId = "brand-1";
const brand = { pkey: brandId, name: "Acme" };
const families = [{ pkey: "family-1", name: "Tools" }];

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/stingy-mouse-api")>(),
  buildEntityKeywordCandidates: vi.fn(),
  getBrandCount: vi.fn().mockResolvedValue(null),
  getBrandFamilies: vi.fn().mockImplementation(async () => families),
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
}));

describe("brand detail routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(buildEntityKeywordCandidates).mockReturnValue([brand.name]);
  });

  it("loads the General overview without fetching news or trends", async () => {
    const page = await renderBrandDetailRoute(brandId);

    expect(getBrandPopularItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandLatestItems).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandRecentNews).not.toHaveBeenCalled();
    expect(buildEntityKeywordCandidates).not.toHaveBeenCalled();
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(page.props).toMatchObject({
      currentView: "info",
      initialFamilies: families,
      initialRecentNews: [],
      initialTrendData: null,
      initialKeywordNews: null,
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

  it.each(["analytics", "analystics"])("loads external articles and trends in %s", async (view) => {
    const articles = { articles: [{ title: "Sample article" }] };
    const trend = { values: [1, 2] };
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(articles);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trend);

    const page = await renderBrandDetailRoute(brandId, [view]);

    expect(buildEntityKeywordCandidates).toHaveBeenCalledExactlyOnceWith(brand);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([brand.name]);
    expect(getBrandRecentNews).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({
      currentView: "analytics",
      initialKeywordNews: articles,
      initialTrendData: trend,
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
    expect(buildEntityKeywordCandidates).not.toHaveBeenCalled();

    details.resolve(null);
    expect((await page).props).toMatchObject({ initialTrendData: null, initialKeywordNews: null });
    expect(getKeywordTrendByCandidates).not.toHaveBeenCalled();
    expect(getKeywordNewsByCandidates).not.toHaveBeenCalled();
  });

  it("fetches recent brand deals only in Related News", async () => {
    const recentNews = [{ pkey: "news-1", title: "A deal on a hammer", price: 10 }];
    vi.mocked(getBrandRecentNews).mockResolvedValue(recentNews);

    const page = await renderBrandDetailRoute(brandId, ["news"]);

    expect(getBrandRecentNews).toHaveBeenCalledExactlyOnceWith(brandId);
    expect(getBrandPopularItems).not.toHaveBeenCalled();
    expect(getKeywordNewsByCandidates).not.toHaveBeenCalled();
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
