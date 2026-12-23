import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  buildEntityKeywordCandidates,
  getEntityDetail,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getSiteNewsList,
} from "@/lib/stingy-mouse-api";
import { renderSiteDetailRoute } from "./route-content";

vi.mock("./site-detail-route-client", () => ({ SiteDetailRouteClient: () => null }));
vi.mock("@/lib/stingy-mouse-api", () => ({
  buildEntityKeywordCandidates: vi.fn(),
  getEntityDetail: vi.fn(),
  getEntityExperiences: vi.fn().mockResolvedValue(null),
  getKeywordNewsByCandidates: vi.fn(),
  getKeywordTrendByCandidates: vi.fn(),
  getRatingScoreGroup: vi.fn().mockResolvedValue(null),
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

  it("loads related news without requesting keyword analytics on the default view", async () => {
    const newsList = {
      items: [{ pkey: "news-1", title: "Sample deal" }],
      totalCount: 1,
      sort: "created_at",
      includeCrawled: false,
    };
    vi.mocked(getSiteNewsList).mockResolvedValue(newsList);

    const page = await renderSiteDetailRoute(siteId, undefined, {});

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
