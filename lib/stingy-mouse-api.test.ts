import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function mockJsonResponse(payload: unknown, ok = true) {
  return {
    ok,
    json: vi.fn().mockResolvedValue(payload),
  };
}

describe("stingy-mouse-api", () => {
  const originalBackendOrigin = process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
  const originalServerBackendOrigin = process.env.BACKEND_ORIGIN;
  const fetchMock = vi.fn();

  async function loadApi() {
    vi.resetModules();
    return import("./stingy-mouse-api");
  }

  beforeEach(() => {
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080";
    delete process.env.BACKEND_ORIGIN;
  });

  afterEach(() => {
    if (originalBackendOrigin === undefined) {
      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
    } else {
      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalBackendOrigin;
    }

    if (originalServerBackendOrigin === undefined) {
      delete process.env.BACKEND_ORIGIN;
    } else {
      process.env.BACKEND_ORIGIN = originalServerBackendOrigin;
    }

    vi.unstubAllGlobals();
  });

  describe("backend origin configuration and fetch error handling", () => {
    it("reports configured backend origin from NEXT_PUBLIC_BACKEND_ORIGIN or BACKEND_ORIGIN", async () => {
      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080/";
      let api = await loadApi();
      expect(api.hasBackendOrigin()).toBe(true);

      fetchMock.mockResolvedValueOnce(mockJsonResponse({ data: { pkey: "e-1" } }));
      await api.getEventDetail("e-1");
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:8080/event/detail/e-1",
        expect.objectContaining({ cache: "no-store" }),
      );

      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
      process.env.BACKEND_ORIGIN = "http://internal-api:9000/";
      api = await loadApi();
      expect(api.hasBackendOrigin()).toBe(true);

      fetchMock.mockResolvedValueOnce(mockJsonResponse({ pkey: "e-2" }));
      await expect(api.getEventDetail("e-2")).resolves.toEqual({ pkey: "e-2" });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://internal-api:9000/event/detail/e-2",
        expect.any(Object),
      );
    });

    it("returns null/fallbacks when backend origin is missing, response is not ok, or fetch throws", async () => {
      delete process.env.NEXT_PUBLIC_BACKEND_ORIGIN;
      delete process.env.BACKEND_ORIGIN;

      let api = await loadApi();
      expect(api.hasBackendOrigin()).toBe(false);
      await expect(api.getEventDetail("e-1")).resolves.toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();

      process.env.NEXT_PUBLIC_BACKEND_ORIGIN = "http://localhost:8080";
      api = await loadApi();

      fetchMock.mockResolvedValueOnce(mockJsonResponse({ error: "fail" }, false));
      await expect(api.getEventDetail("e-1")).resolves.toBeNull();

      fetchMock.mockRejectedValueOnce(new Error("network down"));
      await expect(api.getEventDetail("e-1")).resolves.toBeNull();

      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockRejectedValue(new Error("invalid json")),
      });
      await expect(api.getEventDetail("e-1")).resolves.toBeNull();
    });
  });

  describe("entity field resolvers and normalization helpers", () => {
    it("resolves common entity fields and formats dates safely", async () => {
      const api = await loadApi();
      const entity = {
        uuid: " entity-1 ",
        label: "Example title",
        excerpt: "Example summary",
        ratingCount: "42",
        created_at: "2024-02-03T12:00:00.000Z",
        Nested: { pkey: "nested-1" },
      };

      expect(api.resolveEntityId(entity)).toBe("entity-1");
      expect(api.resolveEntityTitle(entity, "fallback")).toBe("Example title");
      expect(api.resolveEntityDescription(entity)).toBe("Example summary");
      expect(api.resolveEntityDate(entity)).toBe("2024-02-03T12:00:00.000Z");
      expect(api.resolveEntityCount(entity)).toBe(42);
      expect(api.resolveNestedEntity(entity, "Nested")).toEqual({ pkey: "nested-1" });
      expect(api.formatDateLabel("2024-02-03T12:00:00.000Z")).toBe("Feb 3, 2024");
      expect(api.formatDateLabel("not-a-date")).toBe("not-a-date");
      expect(api.formatDateLabel(null)).toBeNull();
    });

    it("handles fallback values, invalid numbers, and missing nested records", async () => {
      const api = await loadApi();

      expect(api.resolveEntityId({})).toBe("unknown");
      expect(api.resolveEntityId({ pkey: "   ", slug: "slug-1" }, "alt")).toBe("slug-1");
      expect(api.resolveEntityId({}, "custom-fallback")).toBe("custom-fallback");
      expect(api.resolveEntityTitle({ title: "  ", name: 123 }, "Fallback Title")).toBe(
        "Fallback Title",
      );
      expect(api.resolveEntityDescription({})).toBeNull();
      expect(api.resolveEntityDate({ date: "2025-01-01" })).toBe("2025-01-01");
      expect(api.resolveEntityDate({})).toBeNull();
      expect(api.resolveEntityCount({ count: Number.POSITIVE_INFINITY, ratingCount: "bad" })).toBeNull();
      expect(api.resolveEntityCount({ itemCount: 7 })).toBe(7);
      expect(api.resolveNestedEntity(null, "Item")).toBeNull();
      expect(api.resolveNestedEntity({ Item: "not-an-object" }, "Item")).toBeNull();
      expect(api.resolveNestedEntity({ Item: null }, "Item")).toBeNull();
    });

    it("normalizes keyword candidates and handles null or empty entities", async () => {
      const api = await loadApi();
      const entity = {
        name: "Example Store",
        wiki_query_title: "Example Store",
        crunchbase_query_title: "Example_Store",
        url: "https://www.example-store.co.uk",
      };

      expect(api.buildEntityKeywordCandidates(entity)).toEqual([
        "Example Store",
        "example store",
      ]);
      expect(api.buildEntityKeywordCandidates(null)).toEqual([]);
      expect(api.buildEntityKeywordCandidates({ domain: "https://www." })).toEqual([]);
      expect(api.buildEntityKeywordCandidates({ website: "http://shop-one.com" })).toEqual([
        "shop one",
      ]);
    });

    it("resolves images across direct fields, arrays, JSON strings, and plain strings", async () => {
      const api = await loadApi();

      expect(api.resolveEntityImages(null)).toEqual([]);
      expect(api.resolveEntityImage({})).toBeNull();

      expect(
        api.resolveEntityImages({
          image: " https://cdn.example.com/logo.png ",
          logo: "   ",
          icon: 42,
          thumbnail: "https://cdn.example.com/thumb.png",
          media:
            '["https://cdn.example.com/logo.png","https://cdn.example.com/hero.png", 123, " "]',
        }),
      ).toEqual([
        "https://cdn.example.com/logo.png",
        "https://cdn.example.com/thumb.png",
        "https://cdn.example.com/hero.png",
      ]);

      expect(
        api.resolveEntityImages({
          media: [" https://cdn.example.com/a.png ", "", 99, "https://cdn.example.com/b.png"],
        }),
      ).toEqual(["https://cdn.example.com/a.png", "https://cdn.example.com/b.png"]);

      expect(
        api.resolveEntityImages({
          media: '"https://cdn.example.com/single-json.png"',
        }),
      ).toEqual(["https://cdn.example.com/single-json.png"]);

      expect(
        api.resolveEntityImages({
          media: '{"nested":true}',
        }),
      ).toEqual(['{"nested":true}']);

      expect(
        api.resolveEntityImages({
          media: "https://cdn.example.com/plain.png",
        }),
      ).toEqual(["https://cdn.example.com/plain.png"]);

      expect(
        api.resolveEntityImage({
          image: "https://cdn.example.com/logo.png",
        }),
      ).toBe("https://cdn.example.com/logo.png");
    });

    it("normalizes news detail social counts for all edge cases", async () => {
      const api = await loadApi();

      expect(api.normalizeNewsDetailRecord(null)).toBeNull();

      const withoutSocial = { pkey: "news-1" };
      expect(api.normalizeNewsDetailRecord(withoutSocial)).toBe(withoutSocial);

      const nonNumericCounts = {
        pkey: "news-2",
        social: { commentcount: "invalid", reviewcount: null },
      };
      expect(api.normalizeNewsDetailRecord(nonNumericCounts)).toBe(nonNumericCounts);

      const fewerCommentsThanReviews = {
        pkey: "news-3",
        social: { commentcount: 1, reviewcount: 5 },
      };
      expect(api.normalizeNewsDetailRecord(fewerCommentsThanReviews)).toBe(
        fewerCommentsThanReviews,
      );

      expect(
        api.normalizeNewsDetailRecord({
          pkey: "news-4",
          social: { commentcount: 10, reviewcount: "4" },
        }),
      ).toEqual({
        pkey: "news-4",
        social: { commentcount: 6, reviewcount: "4" },
      });
    });
  });

  describe("entity list and detail endpoints", () => {
    it("fetches news and non-news entity lists with pagination, sorting, and error fallbacks", async () => {
      const api = await loadApi();

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({ data: [{ pkey: "news-1" }], totalCount: 15 }),
      );
      await expect(api.getEntityList("news", 2, "popular")).resolves.toEqual({
        items: [{ pkey: "news-1" }],
        totalCount: 15,
        sort: "popular",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/news/list",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            offset: 60,
            num: 60,
            orderField: "popular",
            orderBy: "desc",
            getTotalCount: true,
            includeCrawled: false,
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getEntityList("news", 0, "")).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/news/list",
        expect.objectContaining({
          body: JSON.stringify({
            offset: 0,
            num: 60,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
            includeCrawled: false,
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({ data: [{ pkey: "brand-1" }], totalCount: 40 }),
      );
      await expect(api.getEntityList("brand", 2, "asc")).resolves.toEqual({
        items: [{ pkey: "brand-1" }],
        totalCount: 40,
        sort: "asc",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/brand/list",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            offset: 50,
            num: 50,
            orderField: "name",
            orderBy: "asc",
            getTotalCount: true,
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getEntityList("site")).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "popular",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/site/list",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 50,
            orderField: "popular",
            orderBy: "desc",
            getTotalCount: true,
          }),
        }),
      );
    });

    it("fetches news list and item list with optional filters", async () => {
      const api = await loadApi();

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({ data: [{ pkey: "n-1" }], totalCount: 1 }),
      );
      await expect(api.getNewsList(2, "", true)).resolves.toEqual({
        items: [{ pkey: "n-1" }],
        totalCount: 1,
        sort: "",
        includeCrawled: true,
        postType: "all",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/news/list",
        expect.objectContaining({
          body: JSON.stringify({
            offset: 60,
            num: 60,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
            includeCrawled: true,
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({ data: [{ pkey: "d-1", is_discussion: true }], totalCount: 1 }),
      );
      await expect(api.getNewsList(1, "created_at", false, "discussion")).resolves.toEqual({
        items: [{ pkey: "d-1", is_discussion: true }],
        totalCount: 1,
        sort: "created_at",
        includeCrawled: false,
        postType: "discussion",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/news/list",
        expect.objectContaining({
          body: JSON.stringify({
            offset: 0,
            num: 60,
            orderField: "created_at",
            orderBy: "desc",
            getTotalCount: true,
            includeCrawled: false,
            postType: "discussion",
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getNewsList()).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "created_at",
        includeCrawled: false,
        postType: "all",
      });

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({ data: [{ pkey: "i-1" }], totalCount: 3 }),
      );
      await expect(api.getItemList(2, "asc", "brand-9")).resolves.toEqual({
        items: [{ pkey: "i-1" }],
        totalCount: 3,
        sort: "asc",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/item/list",
        expect.objectContaining({
          body: JSON.stringify({
            offset: 50,
            num: 50,
            orderField: "name",
            orderBy: "asc",
            getTotalCount: true,
            brand_id: "brand-9",
          }),
        }),
      );

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getItemList()).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "popular",
      });
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/item/list",
        expect.objectContaining({
          body: JSON.stringify({
            offset: 0,
            num: 50,
            orderField: "popular",
            orderBy: "desc",
            getTotalCount: true,
          }),
        }),
      );
    });

    it("normalizes news social counts and honors trackView for getNewsDetail and getEntityDetail", async () => {
      fetchMock
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: {
              pkey: "news-1",
              social: {
                commentcount: "7",
                reviewcount: 2,
              },
            },
          }),
        )
        .mockResolvedValueOnce(mockJsonResponse({ data: { pkey: "news-2" } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { pkey: "site-1" } }))
        .mockResolvedValueOnce(mockJsonResponse({ pkey: "site-2" }));

      const api = await loadApi();
      const detail = await api.getNewsDetail("news-1", false);

      expect(detail).toMatchObject({
        pkey: "news-1",
        social: {
          commentcount: 5,
          reviewcount: 2,
        },
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "http://localhost:8080/news/detail/news-1?trackView=false",
        expect.objectContaining({
          cache: "no-store",
        }),
      );

      await expect(api.getNewsDetail("news-2")).resolves.toEqual({ pkey: "news-2" });
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "http://localhost:8080/news/detail/news-2",
        expect.any(Object),
      );

      await expect(api.getEntityDetail("site", "site-1")).resolves.toEqual({ pkey: "site-1" });
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        "http://localhost:8080/site/detail/site-1",
        expect.any(Object),
      );

      await expect(api.getEntityDetail("site", "site-2", false)).resolves.toEqual({
        pkey: "site-2",
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        4,
        "http://localhost:8080/site/detail/site-2?trackView=false",
        expect.any(Object),
      );
    });
  });

  describe("site, brand, item, family, trend, event, and user endpoints", () => {
    it("fetches site endpoints and handles empty/error responses", async () => {
      const api = await loadApi();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { avg: 4.1 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "n-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "p-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "sn-1" }], totalCount: 8 }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: { total: 12 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "r-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      await expect(api.getSiteRatingStats("s-1")).resolves.toEqual({ avg: 4.1 });
      await expect(api.getSiteRecentNews("s-1")).resolves.toEqual([{ pkey: "n-1" }]);
      await expect(api.getSiteRecentNews("s-1")).resolves.toEqual([]);
      await expect(api.getSitePopularNews("s-1")).resolves.toEqual([{ pkey: "p-1" }]);
      await expect(api.getSitePopularNews("s-1")).resolves.toEqual([]);
      await expect(api.getSiteNewsList("s-1", 2, "", true)).resolves.toEqual({
        items: [{ pkey: "sn-1" }],
        totalCount: 8,
        sort: "created_at",
        includeCrawled: true,
      });
      await expect(api.getSiteNewsList("s-1")).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "created_at",
        includeCrawled: false,
      });
      await expect(api.getSiteCount("s-1")).resolves.toEqual({ total: 12 });
      await expect(api.getSiteRatingRecords("s-1")).resolves.toEqual([{ pkey: "r-1" }]);
      await expect(api.getSiteRatingRecords("s-1")).resolves.toEqual([]);
    });

    it("fetches site categories with linked item IDs from the public site categories endpoint", async () => {
      const api = await loadApi();
      const categories = [{ pkey: "cat-1", parent_pkey: "parent-1", items: ["item-1"] }];
      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: categories }))
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      await expect(api.getSiteCategories("site + group")).resolves.toEqual(categories);
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/site/categories/site%20%2B%20group",
        expect.any(Object),
      );
      await expect(api.getSiteCategories("s-1")).resolves.toEqual([]);
      await expect(api.getSiteCategories(" ")).resolves.toEqual([]);
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it("fetches rating score group and normalizes entity experience bundles", async () => {
      const api = await loadApi();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { score: 5 } }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: { all: [{ pkey: "exp-1" }], self: [{ pkey: "exp-2" }] },
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: { all: "invalid", self: "invalid" },
          }),
        );

      await expect(api.getRatingScoreGroup("e-1")).resolves.toEqual({ score: 5 });
      await expect(api.getEntityExperiences("e-1")).resolves.toEqual({
        all: [],
        self: null,
      });
      await expect(api.getEntityExperiences("e-1")).resolves.toEqual({
        all: [{ pkey: "exp-1" }],
        self: [{ pkey: "exp-2" }],
      });
      await expect(api.getEntityExperiences("e-1")).resolves.toEqual({
        all: [],
        self: null,
      });
    });

    it("fetches brand and family endpoints including paginated brand items", async () => {
      const api = await loadApi();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { avg: 4.9 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { items: 20 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "fam-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "li-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "pi-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "lr-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "bi-1" }], totalCount: 9 }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "fi-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "fb-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "brn-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      await expect(api.getBrandRatingStats("b-1")).resolves.toEqual({ avg: 4.9 });
      await expect(api.getBrandCount("b-1")).resolves.toEqual({ items: 20 });
      await expect(api.getBrandFamilies("b-1")).resolves.toEqual([{ pkey: "fam-1" }]);
      await expect(api.getBrandFamilies("b-1")).resolves.toEqual([]);
      await expect(api.getBrandLatestItems("b-1")).resolves.toEqual([{ pkey: "li-1" }]);
      await expect(api.getBrandLatestItems("b-1")).resolves.toEqual([]);
      await expect(api.getBrandPopularItems("b-1")).resolves.toEqual([{ pkey: "pi-1" }]);
      await expect(api.getBrandPopularItems("b-1")).resolves.toEqual([]);
      await expect(api.getBrandLatestRatedItems("b-1")).resolves.toEqual([{ pkey: "lr-1" }]);
      await expect(api.getBrandLatestRatedItems("b-1")).resolves.toEqual([]);
      await expect(api.getBrandItems("b-1", 2, "")).resolves.toEqual({
        items: [{ pkey: "bi-1" }],
        totalCount: 9,
        sort: "year",
      });
      await expect(api.getBrandItems("b-1")).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "year",
      });
      await expect(api.getFamilyItems("fam-1")).resolves.toEqual([{ pkey: "fi-1" }]);
      await expect(api.getFamilyItems("fam-1")).resolves.toEqual([]);
      await expect(api.getFamilyBranchItems("fam-1")).resolves.toEqual([{ pkey: "fb-1" }]);
      await expect(api.getFamilyBranchItems("fam-1")).resolves.toEqual([]);
      await expect(api.getBrandRecentNews("b-1")).resolves.toEqual([{ pkey: "brn-1" }]);
      await expect(api.getBrandRecentNews("b-1")).resolves.toEqual([]);
    });

    it("fetches keyword trends and keyword news with candidate short-circuiting", async () => {
      const api = await loadApi();

      await expect(api.getKeywordTrendByCandidates([])).resolves.toBeNull();
      await expect(api.getKeywordNewsByCandidates([])).resolves.toBeNull();
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ series: [1, 2] }))
        .mockResolvedValueOnce(mockJsonResponse({ series: [3, 4] }))
        .mockResolvedValueOnce(mockJsonResponse({ articles: [] }))
        .mockResolvedValueOnce(mockJsonResponse({ articles: [{ title: "deal" }] }));

      await expect(api.getKeywordTrend("mac book")).resolves.toEqual({ series: [1, 2] });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "http://localhost:8080/trend?keyword=mac%20book",
        expect.any(Object),
      );

      await expect(api.getKeywordTrendByCandidates(["apple", "mac"])).resolves.toEqual({
        series: [3, 4],
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        2,
        "http://localhost:8080/trend/candidates",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ keywords: ["apple", "mac"] }),
        }),
      );

      await expect(api.getKeywordNews("a&b")).resolves.toEqual({ articles: [] });
      expect(fetchMock).toHaveBeenNthCalledWith(
        3,
        "http://localhost:8080/news?keyword=a%26b",
        expect.any(Object),
      );

      await expect(api.getKeywordNewsByCandidates(["apple"])).resolves.toEqual({
        articles: [{ title: "deal" }],
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        4,
        "http://localhost:8080/news/candidates",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ keywords: ["apple"] }),
        }),
      );
    });

    it("fetches item news, item recommendations across payload shapes, and items by ids", async () => {
      const api = await loadApi();

      await expect(api.getItemsByIds([])).resolves.toEqual([]);
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "in-1" }], totalCount: 4 }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "rec-array" }] }))
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: {
              itemSummaries: [{ pkey: "item-1", name: "MacBook Pro" }],
            },
          }),
        )
        .mockResolvedValueOnce(mockJsonResponse({ data: { unexpected: true } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "id-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      await expect(api.getItemNewsList("i-1", 2, "popular", true)).resolves.toEqual({
        items: [{ pkey: "in-1" }],
        totalCount: 4,
        sort: "popular",
        includeCrawled: true,
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "http://localhost:8080/item/news/i-1",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({
            offset: 10,
            num: 10,
            orderField: "popular",
            orderBy: "desc",
            getTotalCount: true,
            includeCrawled: true,
          }),
        }),
      );

      await expect(api.getItemNewsList("i-1", 1, "unknown")).resolves.toEqual({
        items: [],
        totalCount: null,
        sort: "created_at",
        includeCrawled: false,
      });

      await expect(api.getItemRecommend("ipad")).resolves.toEqual([{ pkey: "rec-array" }]);
      await expect(api.getItemRecommend("macbook")).resolves.toEqual([
        { pkey: "item-1", name: "MacBook Pro" },
      ]);
      await expect(api.getItemRecommend("none")).resolves.toEqual([]);

      await expect(api.getItemsByIds(["id-1"])).resolves.toEqual([{ pkey: "id-1" }]);
      await expect(api.getItemsByIds(["id-2"])).resolves.toEqual([]);
    });

    it("fetches events and user profile bundles", async () => {
      const api = await loadApi();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "ev-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "ev-yr-1" }] }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: { pkey: "u-1", name: "Alex" } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { posts: 5 } }));

      await expect(api.getEventsByRange("2026-01-01", "2026-01-31")).resolves.toEqual([
        { pkey: "ev-1" },
      ]);
      await expect(api.getEventsByRange("2026-01-01", "2026-01-31")).resolves.toEqual([]);
      await expect(api.getEventsByYear("not-a-year")).resolves.toEqual([]);
      await expect(api.getEventsByYear(2026)).resolves.toEqual([{ pkey: "ev-yr-1" }]);
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:8080/event/list/year/2026",
        expect.objectContaining({ cache: "no-store" }),
      );
      await expect(api.getEventsByYear("2026")).resolves.toEqual([]);
      await expect(api.getUserProfileBundle("u-1")).resolves.toEqual({
        user: { pkey: "u-1", name: "Alex" },
        stats: { posts: 5 },
      });
    });
  });

  describe("search endpoints", () => {
    it("short-circuits empty search counts and parses mixed count shapes", async () => {
      const api = await loadApi();

      await expect(api.getSearchCounts("   ")).resolves.toEqual({
        news: 0,
        items: 0,
        sites: 0,
        brands: 0,
        events: 0,
      });
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock.mockResolvedValueOnce(
        mockJsonResponse({
          data: [
            { entity_type: "n", _count: 4 },
            { entity_type: "i", _count: { entity_type: "3" } },
            { entity_type: "s", _count: { entity_type: "not-a-num" } },
            { entity_type: "b", _count: "unexpected" },
          ],
        }),
      );

      await expect(api.getSearchCounts("macbook", true)).resolves.toEqual({
        news: 4,
        items: 3,
        sites: 0,
        brands: 0,
        events: 0,
      });
      expect(fetchMock).toHaveBeenCalledWith(
        "http://localhost:8080/search/count",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ name: "macbook", includeCrawled: true }),
        }),
      );

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getSearchCounts("empty")).resolves.toEqual({
        news: 0,
        items: 0,
        sites: 0,
        brands: 0,
        events: 0,
      });
    });

    it("groups search autocomplete results and handles blank or invalid payloads", async () => {
      const api = await loadApi();

      await expect(api.getSearchAutocomplete("  ")).resolves.toEqual({
        brands: { items: [], totalCount: 0 },
        news: { items: [], totalCount: 0 },
        items: { items: [], totalCount: 0 },
        sites: { items: [], totalCount: 0 },
        events: { items: [], totalCount: 0 },
      });
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: {
              brand: {
                data: [{ pkey: "brand-1", name: "Apple" }, null, "bad"],
                totalCount: "3",
              },
              items: {
                data: [{ pkey: "item-1", name: "MacBook Air" }],
              },
              sites: {
                data: "not-an-array",
              },
              event: {
                data: [{ pkey: "event-1", name: "Apple Event" }],
                totalCount: 1,
              },
            },
          }),
        )
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      await expect(api.getSearchAutocomplete("mac")).resolves.toEqual({
        brands: {
          items: [{ pkey: "brand-1", name: "Apple" }],
          totalCount: 3,
        },
        news: {
          items: [],
          totalCount: 0,
        },
        items: {
          items: [{ pkey: "item-1", name: "MacBook Air" }],
          totalCount: 1,
        },
        sites: {
          items: [],
          totalCount: 0,
        },
        events: {
          items: [{ pkey: "event-1", name: "Apple Event" }],
          totalCount: 1,
        },
      });

      await expect(api.getSearchAutocomplete("missing", true)).resolves.toEqual({
        brands: { items: [], totalCount: 0 },
        news: { items: [], totalCount: 0 },
        items: { items: [], totalCount: 0 },
        sites: { items: [], totalCount: 0 },
        events: { items: [], totalCount: 0 },
      });
    });

    it("fetches paginated search results for news, items, sites, brands, and events", async () => {
      const api = await loadApi();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "n-1" }], totalCount: 12 }))
        .mockResolvedValueOnce(mockJsonResponse(null, false))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "i-1" }], totalCount: 5 }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "s-1" }], totalCount: 2 }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "b-1" }], totalCount: 1 }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "e-1" }], totalCount: 4 }));

      await expect(api.getSearchNewsResults("laptop", 2, "popular", true)).resolves.toEqual({
        items: [{ pkey: "n-1" }],
        totalCount: 12,
        page: 2,
      });
      expect(fetchMock).toHaveBeenNthCalledWith(
        1,
        "http://localhost:8080/search/news",
        expect.objectContaining({
          body: JSON.stringify({
            name: "laptop",
            offset: 60,
            num: 60,
            getTotalCount: true,
            orderField: "popular",
            orderBy: "desc",
            includeCrawled: true,
          }),
        }),
      );

      await expect(api.getSearchNewsResults("laptop")).resolves.toEqual({
        items: [],
        totalCount: null,
        page: 1,
      });
      await expect(api.getSearchItemResults("laptop", 2)).resolves.toEqual({
        items: [{ pkey: "i-1" }],
        totalCount: 5,
        page: 2,
      });
      await expect(api.getSearchSiteResults("store")).resolves.toEqual({
        items: [{ pkey: "s-1" }],
        totalCount: 2,
        page: 1,
      });
      await expect(api.getSearchBrandResults("apple")).resolves.toEqual({
        items: [{ pkey: "b-1" }],
        totalCount: 1,
        page: 1,
      });
      await expect(api.getSearchEventResults("black friday")).resolves.toEqual({
        items: [{ pkey: "e-1" }],
        totalCount: 4,
        page: 1,
      });
    });
  });

  describe("home dashboard and analytics bundles", () => {
    it("sorts popular news entities by resolved count and preserves order for other kinds", async () => {
      fetchMock
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: [
              { pkey: "news-3" },
              { pkey: "news-1", count: "2" },
              { pkey: "news-4" },
              { pkey: "news-2", newsCount: 10 },
            ],
          }),
        )
        .mockResolvedValueOnce(
          mockJsonResponse({
            data: [{ pkey: "item-1", count: 1 }, { pkey: "item-2", count: 99 }],
          }),
        )
        .mockResolvedValueOnce(mockJsonResponse(null, false));

      const api = await loadApi();
      const newsItems = await api.getPopularEntities("news");
      expect(newsItems.map((item) => item.pkey)).toEqual([
        "news-2",
        "news-1",
        "news-3",
        "news-4",
      ]);

      const popularItems = await api.getPopularEntities("item");
      expect(popularItems.map((item) => item.pkey)).toEqual(["item-1", "item-2"]);

      await expect(api.getPopularEntities("site")).resolves.toEqual([]);
    });

    it("loads home collections with fallback news list when popular news is empty, and builds home dashboard", async () => {
      const api = await loadApi();

      // Case 1: popularNews is empty -> falls back to getNewsList
      fetchMock.mockImplementation((url: string) => {
        if (url.endsWith("/news/popular")) return Promise.resolve(mockJsonResponse({ data: [] }));
        if (url.endsWith("/item/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "i-1" }] }));
        if (url.endsWith("/site/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "s-1" }] }));
        if (url.endsWith("/brand/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "b-1" }] }));
        if (url.endsWith("/news/list"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "fallback-n" }], totalCount: 1 }));
        return Promise.resolve(mockJsonResponse(null, false));
      });

      await expect(api.getHomeCollections()).resolves.toEqual({
        news: [{ pkey: "fallback-n" }],
        items: [{ pkey: "i-1" }],
        sites: [{ pkey: "s-1" }],
        brands: [{ pkey: "b-1" }],
      });

      // Case 2: getHomeDashboardData with non-empty popular news and failed inflation series
      fetchMock.mockImplementation((url: string) => {
        if (url.endsWith("/news/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "n-hot", count: 5 }] }));
        if (url.endsWith("/item/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "i-hot" }] }));
        if (url.endsWith("/site/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "s-hot" }] }));
        if (url.endsWith("/brand/popular"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "b-hot" }] }));
        if (url.endsWith("/event/list/range"))
          return Promise.resolve(mockJsonResponse({ data: [{ pkey: "ev-1" }] }));
        if (url.endsWith("/news/updated-count"))
          return Promise.resolve(mockJsonResponse({ data: 11 }));
        if (url.endsWith("/item/updated-count"))
          return Promise.resolve(mockJsonResponse({ data: 22 }));
        if (url.endsWith("/rating/updated-count"))
          return Promise.resolve(mockJsonResponse({ data: 33 }));
        if (url.endsWith("/foreign-info/get-cpi/every"))
          return Promise.resolve(mockJsonResponse({ data: [{ date: "2026-01", value: 3.1 }] }));
        return Promise.resolve(mockJsonResponse(null, false));
      });

      await expect(api.getHomeDashboardData()).resolves.toEqual({
        news: [{ pkey: "n-hot", count: 5 }],
        items: [{ pkey: "i-hot" }],
        sites: [{ pkey: "s-hot" }],
        brands: [{ pkey: "b-hot" }],
        events: [{ pkey: "ev-1" }],
        newsUpdatedCount: 11,
        itemUpdatedCount: 22,
        ratingUpdatedCount: 33,
        inflationSeries: [{ date: "2026-01", value: 3.1 }],
      });

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getInflationSeries()).resolves.toEqual([]);

      fetchMock.mockResolvedValueOnce(mockJsonResponse(null, false));
      await expect(api.getItemAnalytics("missing-item")).resolves.toEqual([]);
    });

    it("loads news analytics bundle with and without nested item/site references", async () => {
      const api = await loadApi();

      await expect(api.getNewsAnalyticsBundle(null)).resolves.toEqual({
        itemStats: null,
        siteStats: null,
        pricingRecords: [],
      });
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { avg: 4.2 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { avg: 4.6 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ price: 99 }] }));

      await expect(
        api.getNewsAnalyticsBundle({
          Item: { pkey: "item-1" },
          Site: { pkey: "site-1" },
        }),
      ).resolves.toEqual({
        itemStats: { avg: 4.2 },
        siteStats: { avg: 4.6 },
        pricingRecords: [{ price: 99 }],
      });
    });

    it("falls back to explicit item id when analytics on nested entity id are empty, and handles direct brand or null entity", async () => {
      const api = await loadApi();

      await expect(api.getItemAnalyticsBundle(null)).resolves.toEqual({
        itemStats: null,
        brandStats: null,
        pricingRecords: [],
      });
      expect(fetchMock).not.toHaveBeenCalled();

      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { average: 4.5 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { average: 4.8 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [] }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "price-1" }] }));

      const bundle = await api.getItemAnalyticsBundle(
        {
          pkey: "item-primary",
          Item_family: {
            Brand: {
              pkey: "brand-1",
            },
          },
        },
        "item-fallback",
      );

      expect(bundle).toEqual({
        itemStats: { average: 4.5 },
        brandStats: { average: 4.8 },
        pricingRecords: [{ pkey: "price-1" }],
      });
      expect(fetchMock.mock.calls.map((call) => call[0])).toContain(
        "http://localhost:8080/item/analysis/item-fallback",
      );

      fetchMock.mockReset();
      fetchMock
        .mockResolvedValueOnce(mockJsonResponse({ data: { average: 4.0 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: { average: 4.7 } }))
        .mockResolvedValueOnce(mockJsonResponse({ data: [{ pkey: "price-direct" }] }));

      const directBrandBundle = await api.getItemAnalyticsBundle({
        pkey: "item-2",
        Brand: { pkey: "brand-direct" },
      });

      expect(directBrandBundle).toEqual({
        itemStats: { average: 4.0 },
        brandStats: { average: 4.7 },
        pricingRecords: [{ pkey: "price-direct" }],
      });
      expect(fetchMock).toHaveBeenCalledTimes(3);
    });

    it("encodes dynamic path params and treats 400/404 as null in strict user detail lookups", async () => {
      const api = await loadApi();

      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: vi.fn().mockResolvedValue({ message: "Validation failed" }),
      });
      await expect(api.getUserDetailOrThrow("bad/id?x=1")).resolves.toBeNull();
      expect(fetchMock).toHaveBeenLastCalledWith(
        "http://localhost:8080/user/detail/bad%2Fid%3Fx%3D1",
        expect.objectContaining({ cache: "no-store" }),
      );

      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 404,
        json: vi.fn().mockResolvedValue({ message: "Not found" }),
      });
      await expect(api.getUserDetailOrThrow("missing-id")).resolves.toBeNull();

      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 503,
        json: vi.fn().mockResolvedValue({ message: "Unavailable" }),
      });
      await expect(api.getUserDetailOrThrow("user-1")).rejects.toThrow(/503/);
    });
  });
});
