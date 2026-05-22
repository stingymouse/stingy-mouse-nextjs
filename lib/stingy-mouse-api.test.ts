import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
    process.env.NEXT_PUBLIC_BACKEND_ORIGIN = originalBackendOrigin;
    process.env.BACKEND_ORIGIN = originalServerBackendOrigin;
    vi.unstubAllGlobals();
  });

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
  });

  it("normalizes keyword candidates and deduplicates image sources", async () => {
    const api = await loadApi();
    const entity = {
      name: "Example Store",
      wiki_query_title: "Example Store",
      crunchbase_query_title: "Example_Store",
      url: "https://www.example-store.co.uk",
      image: " https://cdn.example.com/logo.png ",
      media:
        '["https://cdn.example.com/logo.png","https://cdn.example.com/hero.png"]',
    };

    expect(api.buildEntityKeywordCandidates(entity)).toEqual([
      "Example Store",
      "example store",
    ]);
    expect(api.resolveEntityImages(entity)).toEqual([
      "https://cdn.example.com/logo.png",
      "https://cdn.example.com/hero.png",
    ]);
    expect(api.resolveEntityImage(entity)).toBe("https://cdn.example.com/logo.png");
  });

  it("normalizes news social counts and honors trackView=false", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: {
          pkey: "news-1",
          social: {
            commentcount: "7",
            reviewcount: 2,
          },
        },
      }),
    });

    const api = await loadApi();
    const detail = await api.getNewsDetail("news-1", false);

    expect(detail).toMatchObject({
      pkey: "news-1",
      social: {
        commentcount: 5,
        reviewcount: 2,
      },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/news/detail/news-1?trackView=false",
      expect.objectContaining({
        cache: "no-store",
      }),
    );
  });

  it("supports legacy item recommendation payloads", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: {
          itemSummaries: [{ pkey: "item-1", name: "MacBook Pro" }],
        },
      }),
    });

    const api = await loadApi();

    await expect(api.getItemRecommend("macbook")).resolves.toEqual([
      { pkey: "item-1", name: "MacBook Pro" },
    ]);
  });

  it("short-circuits empty search counts and parses mixed count shapes", async () => {
    const api = await loadApi();

    await expect(api.getSearchCounts("   ")).resolves.toEqual({
      news: 0,
      items: 0,
      sites: 0,
      brands: 0,
    });
    expect(fetchMock).not.toHaveBeenCalled();

    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: [
          { entity_type: "n", _count: 4 },
          { entity_type: "i", _count: { entity_type: "3" } },
          { entity_type: "s", _count: null },
          { entity_type: "b", _count: { entity_type: 2 } },
        ],
      }),
    });

    await expect(api.getSearchCounts("macbook", true)).resolves.toEqual({
      news: 4,
      items: 3,
      sites: 0,
      brands: 2,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      "http://localhost:8080/search/count",
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({ name: "macbook", includeCrawled: true }),
      }),
    );
  });

  it("groups search autocomplete results across singular and plural payload keys", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: {
          brand: {
            data: [{ pkey: "brand-1", name: "Apple" }],
            totalCount: "3",
          },
          items: {
            data: [{ pkey: "item-1", name: "MacBook Air" }],
          },
          sites: {
            data: [],
          },
        },
      }),
    });

    const api = await loadApi();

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
    });
  });

  it("sorts popular news entities by resolved count", async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: vi.fn().mockResolvedValue({
        data: [
          { pkey: "news-1", count: "2" },
          { pkey: "news-2", newsCount: 10 },
          { pkey: "news-3" },
        ],
      }),
    });

    const api = await loadApi();
    const items = await api.getPopularEntities("news");

    expect(items.map((item) => item.pkey)).toEqual(["news-2", "news-1", "news-3"]);
  });

  it("falls back to the explicit item id when analytics on the nested entity id are empty", async () => {
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: { average: 4.5 } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: { average: 4.8 } }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: [] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: [{ pkey: "news-1" }] }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: vi.fn().mockResolvedValue({ data: [{ pkey: "price-1" }] }),
      });

    const api = await loadApi();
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
      recentBrandNews: [{ pkey: "news-1" }],
    });
    expect(fetchMock.mock.calls.map((call) => call[0])).toContain(
      "http://localhost:8080/item/analysis/item-fallback",
    );
  });
});
