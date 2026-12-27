import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityKeywordCandidates,
  getEntityDetail,
  getEntityExperiences,
  getItemsByIds,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getSiteCategories,
  getSiteNewsList,
  getSitePopularNews,
  getSiteRecentNews,
} from "@/lib/stingy-mouse-api";
import { renderSiteDetailRoute } from "./route-content";

vi.mock("./site-detail-route-client", () => ({ SiteDetailRouteClient: () => null }));
vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/stingy-mouse-api")>()),
  buildEntityKeywordCandidates: vi.fn(),
  getEntityDetail: vi.fn(),
  getEntityExperiences: vi.fn().mockResolvedValue({ all: [], self: null }),
  getItemsByIds: vi.fn(),
  getKeywordNewsByCandidates: vi.fn(),
  getKeywordTrendByCandidates: vi.fn(),
  getRatingScoreGroup: vi.fn().mockResolvedValue(null),
  getSiteCategories: vi.fn(),
  getSiteCount: vi.fn().mockResolvedValue(null),
  getSiteNewsList: vi.fn(),
  getSitePopularNews: vi.fn(),
  getSiteRatingRecords: vi.fn().mockResolvedValue([]),
  getSiteRatingStats: vi.fn().mockResolvedValue(null),
  getSiteRecentNews: vi.fn(),
}));

const siteId = "site-1";
const entity = { pkey: siteId, name: "Sample store" };

describe("site detail routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getEntityDetail).mockResolvedValue(entity);
    vi.mocked(buildEntityKeywordCandidates).mockReturnValue([entity.name]);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue({ default: { timelineData: [] } });
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue({ articles: [] });
    vi.mocked(getSiteCategories).mockResolvedValue([]);
    vi.mocked(getSitePopularNews).mockResolvedValue([]);
    vi.mocked(getSiteRecentNews).mockResolvedValue([]);
    vi.mocked(getEntityExperiences).mockResolvedValue({ all: [], self: null });
  });

  it("opens General and fetches site-scoped categories, popular deals, recent deals, and Google Trends on the base route", async () => {
    const categories = [{ pkey: "category-1", name: "Electronics" }];
    const popularNews = [{ pkey: "pop-1", title: "Hot TV Deal", count: 400 }];
    const recentNews = [{ pkey: "rec-1", title: "New Laptop Deal", price: 899 }];
    const trendData = { default: { timelineData: [{ formattedTime: "Oct 1, 2026", value: [77] }] } };
    const keywordNews = { articles: [{ title: "Store press" }] };

    vi.mocked(getSiteCategories).mockResolvedValue(categories);
    vi.mocked(getSitePopularNews).mockResolvedValue(popularNews);
    vi.mocked(getSiteRecentNews).mockResolvedValue(recentNews);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trendData);
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(keywordNews);

    const page = await renderSiteDetailRoute(siteId, undefined, {});

    expect(getSiteCategories).toHaveBeenCalledExactlyOnceWith(siteId);
    expect(getSitePopularNews).toHaveBeenCalledExactlyOnceWith(siteId);
    expect(getSiteRecentNews).toHaveBeenCalledExactlyOnceWith(siteId);
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(getSiteNewsList).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({
      currentView: "categories",
      initialCategories: categories,
      initialPopularNews: popularNews,
      initialRecentNews: recentNews,
      initialTrendData: trendData,
      initialKeywordNews: keywordNews,
    });
  });

  it.each([undefined, "categories"])("loads linked items for a category and its descendants on view %s", async (view) => {
    const category = { pkey: "category-1", name: "Computers", items: [] };
    const child = { pkey: "category-2", name: "Laptops", parent_pkey: "category-1", items: ["item-1"] };
    const item = { pkey: "item-1", title: "Sample laptop" };
    vi.mocked(getSiteCategories).mockResolvedValue([category, child]);
    vi.mocked(getItemsByIds).mockResolvedValue([item]);

    const page = await renderSiteDetailRoute(siteId, view, { cid: category.pkey });

    expect(getItemsByIds).toHaveBeenCalledExactlyOnceWith(["item-1"]);
    expect(page.props).toMatchObject({
      currentView: "categories",
      initialSelectedCategory: category,
      initialSelectedCategoryItems: [item],
    });
  });

  it("loads Related News while still retaining Google Trends and external coverage", async () => {
    const newsList = {
      items: [{ pkey: "news-1", title: "Sample deal" }],
      totalCount: 1,
      sort: "created_at",
      includeCrawled: false,
    };
    const trendData = { values: [1, 2] };
    const keywordNews = { articles: [{ title: "News article" }] };
    vi.mocked(getSiteNewsList).mockResolvedValue(newsList);
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trendData);
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(keywordNews);

    const page = await renderSiteDetailRoute(siteId, "news", {});

    expect(getSiteNewsList).toHaveBeenCalledExactlyOnceWith(siteId, 1, "created_at", false);
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(page.props).toMatchObject({
      currentView: "news",
      initialNewsList: newsList,
      initialTrendData: trendData,
      initialKeywordNews: keywordNews,
    });
  });

  it("keeps legacy News links with filters working on the base route", async () => {
    const page = await renderSiteDetailRoute(siteId, undefined, {
      page: "3",
      sort: "popular",
      includeCrawled: "1",
    });

    expect(getSiteNewsList).toHaveBeenCalledExactlyOnceWith(siteId, 3, "popular", true);
    expect(getSiteCategories).not.toHaveBeenCalled();
    expect(page.props.currentView).toBe("news");
  });

  it("loads full analytics along with keyword trends and external articles on the Analytics route", async () => {
    const trendData = { values: [1, 2] };
    const keywordNews = { articles: [{ title: "Sample article" }] };
    vi.mocked(getKeywordTrendByCandidates).mockResolvedValue(trendData);
    vi.mocked(getKeywordNewsByCandidates).mockResolvedValue(keywordNews);

    const page = await renderSiteDetailRoute(siteId, "analytics", {});

    expect(getSiteNewsList).not.toHaveBeenCalled();
    expect(getKeywordTrendByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(getKeywordNewsByCandidates).toHaveBeenCalledExactlyOnceWith([entity.name]);
    expect(page.props).toMatchObject({
      currentView: "analytics",
      initialTrendData: trendData,
      initialKeywordNews: keywordNews,
    });
  });
});
