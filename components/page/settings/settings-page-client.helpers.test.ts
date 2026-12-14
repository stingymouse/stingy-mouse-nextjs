import { describe, expect, it } from "vitest";

import { getCommonMessages } from "@/i18n/get-common-messages";
import {
  buildOptionsKey,
  buildItemRequestDraft,
  buildNewsRequestDraft,
  buildRequestEntityHref,
  buildSiteRequestDraft,
  canOpenRequestDraftEditor,
  classifyPermissionRecord,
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
});
