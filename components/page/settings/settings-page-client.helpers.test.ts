import { describe, expect, it, vi } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  buildOptionsKey,
  buildItemRequestDraft,
  buildNewsRequestDraft,
  buildRequestEntityHref,
  buildSiteRequestDraft,
  canOpenRequestDraftEditor,
  classifyPermissionRecord,
  enrichRequestsWithEntityNames,
  formatRequestDisplayTitle,
  formatRequestStatusLabel,
  formatTabLabel,
  normalizeRequestEntityKind,
  normalizeRequestStatus,
  normalizeStateValue,
  parseDirectRequestEntityReference,
  parseRequestEntityReference,
  parseRequestRelatedIds,
  readBooleanLike,
  readTotalCount,
  replaceDirectRequestEntityReference,
  replaceRequestEntityReference,
  replaceRequestRelatedNames,
  resolvePermissionDisplayName,
  resolveRequestEditorInitialId,
  summarizeRequestRecord,
} from "./settings-page-client.helpers";

const settingsMessages = getCommonMessages("en").settings;

describe("settings-page-client helpers", () => {
  it("parses and rewrites stored request entity references", () => {
    const description = "Entity type: item\nEntity id: item-1\nBrand id: brand-1\nFamily id: family-1";

    expect(parseRequestEntityReference(description)).toEqual({
      kind: "item",
      entityId: "item-1",
    });
    expect(parseRequestRelatedIds(description)).toEqual({
      brandId: "brand-1",
      familyId: "family-1",
    });
    expect(replaceRequestEntityReference(description, "MacBook Pro")).toContain(
      "Entity: MacBook Pro",
    );
    expect(
      replaceRequestRelatedNames(description, {
        brandName: "Apple",
        familyName: "MacBook Pro",
      }),
    ).toContain("Brand: Apple");
  });

  it("parses direct request references and resolves editor ids", () => {
    const description = "Site id: site-1\nNews id: news-1";

    expect(parseDirectRequestEntityReference(description)).toEqual({
      kind: "site",
      entityId: "site-1",
    });
    expect(
      replaceDirectRequestEntityReference(description, { kind: "site", entityId: "site-1" }, "Amazon"),
    ).toContain("Site: Amazon");
    expect(
      resolveRequestEditorInitialId(
        {
          description: "Item id: item-1",
        },
        "item",
      ),
    ).toBe("item-1");
  });

  it("summarizes request records and formats display titles", () => {
    const request = {
      title: "Request review",
      description: "Entity type: item\nEntity id: item-1\nEntity: MacBook Pro",
    };

    expect(summarizeRequestRecord(request)).toEqual({
      action: "change",
      entityType: "item",
      entityName: "MacBook Pro",
    });
    expect(formatRequestDisplayTitle(request, settingsMessages)).toBe(
      "Change item: MacBook Pro",
    );
  });

  it("builds item and site request drafts from structured request descriptions", () => {
    const itemRequest = {
      title: "Create item request: MacBook Pro",
      description: [
        "Name: MacBook Pro",
        "Model: M4",
        "Year: 2026",
        "Rating: 5",
        "Scraping enabled: yes",
        "Brand id: brand-1",
        "Family id: family-1",
        "Images: https://example.com/1.png, https://example.com/2.png",
        'Resources: [{"title":"Spec","link":"https://example.com/spec"}]',
        "",
        "Main request body",
      ].join("\n"),
    };
    const siteRequest = {
      title: "Create site request: Example",
      description: [
        "Name: Example",
        "URL: https://example.com",
        "Wiki query title: Example Wiki",
        "Image: https://example.com/logo.png",
      ].join("\n"),
    };

    expect(buildItemRequestDraft(itemRequest)).toMatchObject({
      name: "MacBook Pro",
      model: "M4",
      year: 2026,
      rating: 5,
      scraping: true,
      brand: "brand-1",
      family: "family-1",
      images: ["https://example.com/1.png", "https://example.com/2.png"],
      description: "Main request body",
    });
    expect(buildSiteRequestDraft(siteRequest)).toEqual({
      name: "Example",
      url: "https://example.com",
      wiki_query_title: "Example Wiki",
      image: "https://example.com/logo.png",
    });
  });

  it("builds news request drafts with timing and incentive metadata", () => {
    const request = {
      title: "Create news request: Great deal",
      description: [
        "Title: Great deal",
        "Link: https://example.com/deal",
        "Price: 199.99",
        "Shipping: 10",
        "Original price: 249.99",
        "Original shipping: 12",
        "Rating: 4",
        "Condition id: condition-1",
        "YMMV: yes",
        "Start time: 2026-05-21T10:00:00.000Z",
        "End time: 2026-05-22T10:00:00.000Z",
        "Site id: site-1",
        "Item id: item-1",
        "Event id: event-1",
        "Incentive amount: 15",
        "Incentive details: Credit card points",
        "Images: https://example.com/deal.png",
        "",
        "Markdown **body**",
      ].join("\n"),
    };

    expect(buildNewsRequestDraft(request)).toMatchObject({
      title: "Great deal",
      link: "https://example.com/deal",
      price: "199.99",
      shipping: "10",
      formal_price: "249.99",
      formal_shipping: "12",
      rating: 4,
      condition: "condition-1",
      YMMV: true,
      timed: true,
      site: "site-1",
      item: "item-1",
      event: "event-1",
      incentive_amount: "15",
      incentive_info: "Credit card points",
      images: ["https://example.com/deal.png"],
      description: "Markdown **body**",
    });
  });

  it("handles request hrefs, editor eligibility, and status labels", () => {
    expect(
      buildRequestEntityHref({
        display_type: "news",
        entity_id: "news-1",
      }),
    ).toBe("/news-detail/news-1");
    expect(
      canOpenRequestDraftEditor({
        display_type: "brand",
        display_action: "create",
      }),
    ).toBe(true);
    expect(normalizeRequestStatus(" accepted ")).toBe("accepted");
    expect(normalizeRequestStatus("weird")).toBe("pending");
    expect(
      formatRequestStatusLabel(
        {
          status: "denied",
        },
        settingsMessages,
      ),
    ).toBe(settingsMessages.requests.denied);
  });

  it("handles permission, tab count, and state normalization helpers", () => {
    expect(classifyPermissionRecord({ type: "admin" })).toBe("admin");
    expect(classifyPermissionRecord({ name: "Prime User" })).toBe("prime_user");
    expect(normalizeStateValue("California", [{ pkey: "ca", name: "California" }])).toBe("ca");
    expect(buildOptionsKey([{ pkey: "a", name: "One" }, { pkey: "b", name: null }])).toBe(
      "a:One|b:",
    );
    expect(readBooleanLike({ enabled: "1" }, "enabled")).toBe(true);
    expect(readTotalCount({ totalCount: "42" })).toBe(42);
    expect(formatTabLabel("Requests", 1200)).toBe("Requests (1,200)");
    expect(normalizeRequestEntityKind(" Brand ")).toBe("brand");
  });

  it("handles CRLF, missing values, invalid kinds, and no-op replacements safely", () => {
    expect(parseRequestEntityReference(undefined)).toBeNull();
    expect(parseRequestEntityReference("Entity type: unknown\nEntity id: 1")).toBeNull();
    expect(parseRequestEntityReference("Entity type: item")).toBeNull();
    expect(parseRequestRelatedIds(undefined)).toEqual({ brandId: null, familyId: null });
    expect(parseDirectRequestEntityReference(undefined)).toBeNull();
    expect(parseDirectRequestEntityReference("Unrelated: value")).toBeNull();

    expect(replaceRequestEntityReference(undefined, "Title")).toBeUndefined();
    expect(replaceRequestEntityReference("No matching lines", "Title")).toBe("No matching lines");
    expect(
      replaceRequestEntityReference("Entity type: item\nEntity id: item-1\nBody", "Widget"),
    ).toBe("Entity: Widget\nBody");
    expect(
      replaceRequestEntityReference("Entity type:   \nEntity id: item-1", "Widget"),
    ).toBe("Entity type:   \nEntity id: item-1");
    expect(
      replaceRequestEntityReference("Entity type: item\nEntity id:   ", "Widget"),
    ).toBe("Entity type: item\nEntity id:   ");
    expect(
      replaceRequestEntityReference("Entity type: item\r\nEntity id: item-1\r\nBody", "Widget"),
    ).toBe("Entity: Widget\r\nBody");

    expect(
      replaceRequestRelatedNames("Brand id:   \nOther", { brandName: "Acme" }),
    ).toBe("Brand id:   \nOther");
    expect(parseRequestEntityReference("Entity type:   \nEntity id: 1")).toBeNull();

    expect(replaceRequestRelatedNames(undefined, { brandName: "Acme" })).toBeUndefined();
    expect(
      replaceRequestRelatedNames("Brand id: b-1\r\nFamily id: f-1\r\nBody", {
        brandName: "Acme",
        familyName: "Pro",
      }),
    ).toBe("Brand: Acme\r\nFamily: Pro\r\nBody");

    expect(
      replaceDirectRequestEntityReference(undefined, { kind: "brand", entityId: "b-1" }, "Acme"),
    ).toBeUndefined();
    expect(
      replaceDirectRequestEntityReference("Brand id: b-1", { kind: "brand", entityId: "b-1" }, "Acme"),
    ).toBe("Brand: Acme");
    expect(
      replaceDirectRequestEntityReference("Item id: i-1", { kind: "item", entityId: "i-1" }, "Cam"),
    ).toBe("Item: Cam");
    expect(
      replaceDirectRequestEntityReference("News id: n-1", { kind: "news", entityId: "n-1" }, "Deal"),
    ).toBe("News: Deal");

    expect(
      summarizeRequestRecord({
        title: "Custom",
        description: "Request kind: create item\nEntity: Camera",
      }),
    ).toEqual({
      action: "create",
      entityType: "item",
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        title: "Custom",
        description: "Request kind: invalid\nBody",
      }),
    ).toEqual({
      action: null,
      entityType: null,
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        title: "Custom",
        description: "Request kind: delete item",
      }),
    ).toEqual({
      action: null,
      entityType: null,
      entityName: null,
    });
  });

  it("covers permission classification, display names, state matching, counts, and boolean parsing", () => {
    expect(classifyPermissionRecord(null)).toBe("user");
    expect(classifyPermissionRecord({ pkey: "role-moderator" })).toBe("moderator");
    expect(classifyPermissionRecord({ type: "member", name: "Standard" })).toBe("user");

    expect(resolvePermissionDisplayName({ name: "Moderator", type: "mod" })).toBe("Moderator");
    expect(resolvePermissionDisplayName({ name: "   ", type: "reviewer" })).toBe("reviewer");
    expect(resolvePermissionDisplayName(null)).toBe("User");
    expect(resolvePermissionDisplayName({}, "Guest")).toBe("Guest");

    const states = [
      { pkey: "ca", name: "California" },
      { pkey: "ny", name: "New York" },
    ];
    expect(normalizeStateValue(null, states)).toBeNull();
    expect(normalizeStateValue("ny", states)).toBe("ny");
    expect(normalizeStateValue("Texas", states)).toBe("Texas");

    expect(readBooleanLike(null, "enabled")).toBe(false);
    expect(readBooleanLike({ enabled: true }, "enabled")).toBe(true);
    expect(readBooleanLike({ enabled: 1 }, "enabled")).toBe(true);
    expect(readBooleanLike({ enabled: 0 }, "enabled")).toBe(false);

    expect(readTotalCount(null)).toBeNull();
    expect(readTotalCount({ totalCount: 15 })).toBe(15);
    expect(readTotalCount({ totalCount: Number.POSITIVE_INFINITY })).toBeNull();
    expect(readTotalCount({ totalCount: "not-a-number" })).toBeNull();
    expect(readTotalCount({ totalCount: {} })).toBeNull();

    expect(formatTabLabel("Requests", null)).toBe("Requests");
    expect(formatTabLabel("Requests")).toBe("Requests");

    expect(normalizeRequestEntityKind("news")).toBe("news");
    expect(normalizeRequestEntityKind("item")).toBe("item");
    expect(normalizeRequestEntityKind("site")).toBe("site");
    expect(normalizeRequestEntityKind("event")).toBe("event");
    expect(normalizeRequestEntityKind("other")).toBeNull();
    expect(normalizeRequestEntityKind(null)).toBeNull();
  });

  it("covers all request summary, title formatting, href, status, and editor id branches", () => {
    expect(
      summarizeRequestRecord({
        type: "brand",
        title: "Request to create: Acme",
      }),
    ).toEqual({
      action: "create",
      entityType: "brand",
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        type: "site",
        title: "Request to change: Amazon",
      }),
    ).toEqual({
      action: "change",
      entityType: "site",
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        type: "event",
        target_id: "event-1",
      }),
    ).toEqual({
      action: "change",
      entityType: "event",
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        description: "Request kind: update brand",
      }),
    ).toEqual({
      action: "update",
      entityType: "brand",
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        description: "Request kind: create bad!type",
      }),
    ).toEqual({
      action: null,
      entityType: null,
      entityName: null,
    });
    expect(
      summarizeRequestRecord({
        type: "custom",
      }),
    ).toEqual({
      action: null,
      entityType: "custom",
      entityName: null,
    });

    expect(
      formatRequestDisplayTitle(
        {
          type: "item",
          entity_id: "item-1",
        },
        settingsMessages,
      ),
    ).toBe("Change item");
    expect(
      formatRequestDisplayTitle(
        {
          description: "Request kind: create brand",
          title: "   ",
        },
        settingsMessages,
      ),
    ).toBe("Create brand");
    expect(
      formatRequestDisplayTitle(
        {
          description: "Request kind: create brand",
          title: "Add Acme",
        },
        settingsMessages,
      ),
    ).toBe("Add Acme");
    expect(
      formatRequestDisplayTitle(
        {
          description: "Request kind: update site",
        },
        settingsMessages,
      ),
    ).toBe("Update site");
    expect(
      formatRequestDisplayTitle(
        {
          description: "Request kind: update site",
          title: "Update Amazon",
        },
        settingsMessages,
      ),
    ).toBe("Update Amazon");
    expect(formatRequestDisplayTitle({}, settingsMessages)).toBe(settingsMessages.requests.noTitle);
    expect(formatRequestDisplayTitle({ title: "General note" }, settingsMessages)).toBe(
      "General note",
    );

    expect(buildRequestEntityHref({ display_type: "item", entity_id: "i-1" })).toBe(
      "/item-detail/i-1",
    );
    expect(buildRequestEntityHref({ display_type: "site", target_id: "s-1" })).toBe(
      "/site-detail/s-1",
    );
    expect(buildRequestEntityHref({ type: "brand", entity_id: "b-1" })).toBe("/brand-detail/b-1");
    expect(buildRequestEntityHref({ type: "event", entity_id: "e-1" })).toBe(
      "/event-list/view/e-1",
    );
    expect(buildRequestEntityHref({ type: "other", entity_id: "x-1" })).toBeNull();
    expect(buildRequestEntityHref({ type: "news" })).toBeNull();

    expect(canOpenRequestDraftEditor({ display_type: "news", display_action: "update" })).toBe(true);
    expect(canOpenRequestDraftEditor({ display_type: "item", display_action: "change" })).toBe(true);
    expect(canOpenRequestDraftEditor({ display_type: "site", display_action: "create" })).toBe(true);
    expect(canOpenRequestDraftEditor({ display_type: "event", display_action: "create" })).toBe(false);
    expect(canOpenRequestDraftEditor({ display_type: "item", display_action: null })).toBe(false);

    expect(formatRequestStatusLabel({ status: "accepted" }, settingsMessages)).toBe(
      settingsMessages.requests.accepted,
    );
    expect(formatRequestStatusLabel({ status: null }, settingsMessages)).toBe(
      settingsMessages.requests.pending,
    );

    expect(resolveRequestEditorInitialId({ entity_id: "e-1" }, "item")).toBe("e-1");
    expect(resolveRequestEditorInitialId({ target_id: "t-1" }, "brand")).toBe("t-1");
    expect(
      resolveRequestEditorInitialId(
        { raw_description: "Entity type: site\nEntity id: s-2" },
        "site",
      ),
    ).toBe("s-2");
    expect(
      resolveRequestEditorInitialId(
        { description: "Entity type: item\nEntity id: i-2" },
        "brand",
      ),
    ).toBeNull();
    expect(resolveRequestEditorInitialId({ description: "No ids here" }, "news")).toBeNull();
  });

  it("covers draft builders with fallback values, invalid resources, (none) placeholders, and inline bodies", () => {
    const fallbackItemDraft = buildItemRequestDraft({
      title: "Create item request: Fallback Item",
      raw_description: [
        "Rating: not-a-number",
        "Year: 2025",
        "Barcode type: UPC",
        "Barcode: 0123456789",
        "Images: (none)",
        "Resources: {invalid json",
        "Body line after metadata without blank separator",
      ].join("\n"),
    });
    expect(fallbackItemDraft).toEqual({
      name: "Fallback Item",
      rating: 3,
      year: 2025,
      model: "",
      scraping: false,
      barcode_type: "UPC",
      barcode: "0123456789",
      description: "Body line after metadata without blank separator",
      brand: undefined,
      family: undefined,
      resources: [],
      images: [],
    });

    const noneItemDraft = buildItemRequestDraft({
      title: "Plain title",
      description: [
        "Barcode type: (none)",
        "Barcode: (none)",
        'Resources: {"not":"an array"}',
        "",
        "   ",
      ].join("\n"),
    });
    expect(noneItemDraft).toMatchObject({
      name: "Plain title",
      barcode_type: undefined,
      barcode: undefined,
      resources: [],
      description: "",
    });
    expect(buildItemRequestDraft({}).name).toBe("");

    expect(
      buildSiteRequestDraft({
        title: "Create site request: Target",
        raw_description: [
          "URL: (none)",
          "Wiki query title: (none)",
          "Image: (none)",
        ].join("\n"),
      }),
    ).toEqual({
      name: "Target",
      url: "",
      wiki_query_title: "",
      image: null,
    });

    expect(
      buildNewsRequestDraft({
        title: "Create news request: Deal Title",
        raw_description: [
          "URL: https://example.com/fallback-url",
          "Incentive details: (none)",
        ].join("\n"),
      }),
    ).toMatchObject({
      title: "Deal Title",
      link: "https://example.com/fallback-url",
      price: "",
      shipping: "",
      rating: 4,
      timed: false,
      incentive_amount: "0",
      incentive_info: "",
      images: [],
      description: "",
    });

    expect(
      buildNewsRequestDraft({
        description: "Link: (none)",
      }).link,
    ).toBe("");

    expect(
      replaceRequestEntityReference("Entity type: news\nEntity id: n-1", null),
    ).toBe("Entity type: news\nEntity id: n-1");
    expect(
      replaceDirectRequestEntityReference("Site id: s-1", null, "Amazon"),
    ).toBe("Site id: s-1");
    expect(
      replaceRequestRelatedNames("Brand id: b-1\nFamily id: f-1", {}),
    ).toBe("Brand id: b-1\nFamily id: f-1");
    expect(parseRequestEntityReference("Entity type: event\nEntity id: ev-1")).toEqual({
      kind: "event",
      entityId: "ev-1",
    });
    expect(parseRequestEntityReference("Entity type: brand\nEntity id: br-1")).toEqual({
      kind: "brand",
      entityId: "br-1",
    });
    expect(parseRequestEntityReference("Entity type: site\nEntity id: st-1")).toEqual({
      kind: "site",
      entityId: "st-1",
    });
    expect(parseRequestEntityReference("Entity type: news\nEntity id: nw-1")).toEqual({
      kind: "news",
      entityId: "nw-1",
    });
  });

  it("enriches requests across entity references, failed family lookups, empty lookups, and display title fallbacks", async () => {
    const unwrapBackendData = <T,>(payload: T | { data?: T } | null): T | null =>
      payload && typeof payload === "object" && "data" in payload
        ? ((payload as { data?: T }).data ?? null)
        : (payload as T | null);

    const noLookupFetch = vi.fn();
    const emptyLookupResult = await enrichRequestsWithEntityNames(
      [
        { pkey: "req-create-no-title", description: "Request kind: create item" },
        { pkey: "req-update-no-title", description: "Request kind: update site" },
        { pkey: "req-update-with-title", title: "Refresh Site", description: "Request kind: update site" },
        { pkey: "req-plain-empty" },
      ],
      {
        fetchBackendWithAuth: noLookupFetch,
        unwrapBackendData,
        resolveEntityId: (entity, fallback = "") =>
          typeof entity.pkey === "string" ? entity.pkey : fallback,
        resolveEntityTitle: (entity, fallback) =>
          typeof entity.name === "string" ? entity.name : fallback,
      },
    );

    expect(noLookupFetch).not.toHaveBeenCalled();
    expect(emptyLookupResult.map((r) => r.display_title)).toEqual([
      "Create item",
      "Update site",
      "Refresh Site",
      "Untitled request",
    ]);

    const fetchWithEdgeCases = vi.fn().mockImplementation(async (path: string) => {
      if (path === "/search/type-pkeys") {
        return {
          data: [
            { type: "news", pkey: "news-1", entity: { pkey: "news-1", name: "Big Sale" } },
            { type: "brand", pkey: "brand-missing", entity: null },
            { type: undefined, pkey: "skip-me", entity: { pkey: "skip-me", name: "Skip" } },
          ],
        };
      }
      if (path === "/brand/families/brand-fail") {
        throw new Error("families failed");
      }
      if (path === "/brand/families/brand-missing") {
        return { data: [{ pkey: "other-family", name: "Other" }] };
      }
      return { data: [] };
    });

    const enriched = await enrichRequestsWithEntityNames(
      [
        {
          pkey: "req-entity-ref",
          description: "Entity type: news\nEntity id: news-1\nMore details",
        },
        {
          pkey: "req-change-unresolved",
          type: "brand",
          target_id: "brand-missing",
          description: "Brand id: brand-missing\nFamily id: fam-unknown",
        },
        {
          pkey: "req-family-error",
          description: "Brand id: brand-fail\nFamily id: fam-1",
          title: "Custom Brand Request",
        },
      ],
      {
        fetchBackendWithAuth: fetchWithEdgeCases,
        unwrapBackendData,
        resolveEntityId: (entity, fallback = "") =>
          typeof entity.pkey === "string" ? entity.pkey : fallback,
        resolveEntityTitle: (entity, fallback) =>
          typeof entity.name === "string" ? entity.name : fallback,
      },
    );

    expect(enriched[0]).toMatchObject({
      display_title: "Change news: Big Sale",
      description: "Entity: Big Sale\nMore details",
    });
    expect(enriched[1]).toMatchObject({
      display_title: "Change brand",
      description: "Brand id: brand-missing\nFamily id: fam-unknown",
    });
    expect(enriched[2]).toMatchObject({
      display_title: "Custom Brand Request",
      description: "Brand id: brand-fail\nFamily id: fam-1",
    });
  });
});
