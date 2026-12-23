import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  getEntityDetail,
  getEntityExperiences,
  getItemAnalyticsBundle,
  getItemNewsList,
  type ItemAnalyticsBundle,
} from "@/lib/stingy-mouse-api";
import { renderItemDetailRoute } from "./route-content";

vi.mock("@/components/page/item/item-detail-page", () => ({ buildItemRecommendations: vi.fn() }));
vi.mock("./item-detail-route-client", () => ({ ItemDetailRouteClient: () => null }));
vi.mock("@/lib/stingy-mouse-api", () => ({
  getEntityDetail: vi.fn(),
  getEntityExperiences: vi.fn(),
  getItemAnalyticsBundle: vi.fn(),
  getItemNewsList: vi.fn(),
}));

const itemId = "item-1";
const entity = { pkey: itemId, name: "Sample item" };
const experiences = { all: [], self: null };
const analytics: ItemAnalyticsBundle = {
  itemStats: null,
  brandStats: null,
  pricingRecords: [{ price: 99 }],
};

describe("item detail route analytics", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getEntityDetail).mockResolvedValue(entity);
    vi.mocked(getEntityExperiences).mockResolvedValue(experiences);
    vi.mocked(getItemAnalyticsBundle).mockResolvedValue(analytics);
  });

  it("defers analytics for the default Description view", async () => {
    const page = await renderItemDetailRoute(itemId, undefined, {});

    expect(getItemAnalyticsBundle).not.toHaveBeenCalled();
    expect(getItemNewsList).not.toHaveBeenCalled();
    expect(page.props).toMatchObject({ currentView: "overview", initialAnalytics: null });
  });

  it("seeds both analytics and discussion on the direct Analytics route", async () => {
    const page = await renderItemDetailRoute(itemId, "analytics", {});

    expect(getItemAnalyticsBundle).toHaveBeenCalledExactlyOnceWith(entity, itemId);
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(itemId);
    expect(page.props).toMatchObject({
      currentView: "analytics",
      initialAnalytics: analytics,
      initialExperiences: experiences,
    });
  });

  it("seeds filtered related news and discussion on the direct News route", async () => {
    const newsList = {
      items: [{ pkey: "news-1", title: "Sample deal" }],
      totalCount: 20,
      sort: "popular",
      includeCrawled: true,
    };
    vi.mocked(getItemNewsList).mockResolvedValue(newsList);

    const page = await renderItemDetailRoute(itemId, "news", {
      page: "2",
      sort: "popular",
      includeCrawled: "1",
    });

    expect(getItemNewsList).toHaveBeenCalledExactlyOnceWith(itemId, 2, "popular", true);
    expect(getEntityExperiences).toHaveBeenCalledExactlyOnceWith(itemId);
    expect(page.props).toMatchObject({
      currentView: "news",
      currentNewsPage: 2,
      initialNewsList: newsList,
      initialExperiences: experiences,
    });
  });
});
