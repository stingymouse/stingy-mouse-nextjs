import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityKeywordCandidates,
  getEntityDetail,
  getItemsByIds,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getSiteCategories,
  getSiteNewsList,
} from "@/lib/stingy-mouse-api";
import { renderSiteDetailRoute } from "./route-content";

vi.mock("./site-detail-route-client", () => ({ SiteDetailRouteClient: () => null }));
vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/lib/stingy-mouse-api")>(),
  buildEntityKeywordCandidates: vi.fn(),
  getEntityDetail: vi.fn(),
  getEntityExperiences: vi.fn().mockResolvedValue(null),
  getItemsByIds: vi.fn(),
  getKeywordNewsByCandidates: vi.fn(),
  getKeywordTrendByCandidates: vi.fn(),
  getRatingScoreGroup: vi.fn().mockResolvedValue(null),
  getSiteCategories: vi.fn(),
  getSiteCount: vi.fn().mockResolvedValue(null),
  getSiteNewsList: vi.fn(),
  getSiteRatingRecords: vi.fn().mockResolvedValue([]),
  getSiteRatingStats: vi.fn().mockResolvedValue(null),
}));

const siteId = "site-1";
const entity = { pkey: siteId, name: "Sample store" };

describe("site detail routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getEntityDetail).mockResolvedValue(entity);
    vi.mocked(buildEntityKeywordCandidates).mockReturnValue([entity.name]);
  });

  it("opens General and fetches the store's categories on the base route", async () => {
    const categories = [{ pkey: "category-1", name: "Electronics" }];
    vi.mocked(getSiteCategories).mockResolvedValue(categories);

    const page = await renderSiteDetailRoute(siteId, undefined, {});

    expect(getSiteCategories).toHaveBeenCalledExactlyOnceWith(siteId);
    expect(getSiteNewsList).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({
      currentView: "categories",
      initialCategories: categories,
    });
  });

  it.each([undefined, "categories"])("loads linked items for a category on view %s", async (view) => {
    const category = { pkey: "category-1", name: "Laptops", items: ["item-1"] };
    const item = { pkey: "item-1", title: "Sample laptop" };
    vi.mocked(getSiteCategories).mockResolvedValue([category]);
    vi.mocked(getItemsByIds).mockResolvedValue([item]);

    const page = await renderSiteDetailRoute(siteId, view, { cid: category.pkey });

    expect(getItemsByIds).toHaveBeenCalledExactlyOnceWith(category.items);
    expect(page.props).toMatchObject({
      currentView: "categories",
      initialSelectedCategory: category,
      initialSelectedCategoryItems: [item],
    });
  });

  it("loads Related News without requesting keyword analytics on the News route", async () => {
    const newsList = {
      items: [{ pkey: "news-1", title: "Sample deal" }],
      totalCount: 1,
      sort: "created_at",
      includeCrawled: false,
    };
    vi.mocked(getSiteNewsList).mockResolvedValue(newsList);

    const page = await renderSiteDetailRoute(siteId, "news", {});

    expect(getSiteNewsList).toHaveBeenCalledExactlyOnceWith(siteId, 1, "created_at", false);
    expect(getKeywordTrendByCandidates).not.toHaveBeenCalled();
    expect(getKeywordNewsByCandidates).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({
      currentView: "news",
      initialNewsList: newsList,
      initialTrendData: null,
      initialKeywordNews: null,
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

  it("loads keyword trends and external articles on the Analytics route", async () => {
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
