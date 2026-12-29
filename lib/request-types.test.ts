import { describe, expect, it } from "vitest";

import {
  CATALOG_REQUEST_TYPES,
  getRequestTypeLabel,
  getRequestTypeTagColor,
  normalizeRequestType,
  resolveCatalogRequestType,
  resolveRequestAdminTab,
  resolveRequestEntityLink,
  resolveRequestStatus,
} from "./request-types";

describe("request-types helpers", () => {
  it("normalizes and resolves catalog request type aliases", () => {
    expect(CATALOG_REQUEST_TYPES).toEqual([
      "program",
      "category",
      "family",
      "brand",
      "site",
      "item",
      "event",
      "others",
    ]);
    expect(normalizeRequestType("  Category ")).toBe("category");
    expect(normalizeRequestType(null)).toBe("");

    expect(resolveCatalogRequestType("item-category")).toBe("category");
    expect(resolveCatalogRequestType("item-family")).toBe("family");
    expect(resolveCatalogRequestType("programs")).toBe("program");
    expect(resolveCatalogRequestType("unknown-type")).toBe("others");
    expect(resolveCatalogRequestType("unknown-type", "brand")).toBe("brand");
  });

  it("maps request types to tag colors and localized labels", () => {
    expect(getRequestTypeTagColor("program")).toBe("purple");
    expect(getRequestTypeTagColor("category")).toBe("cyan");
    expect(getRequestTypeTagColor("family")).toBe("geekblue");
    expect(getRequestTypeTagColor("brand")).toBe("blue");
    expect(getRequestTypeTagColor("site")).toBe("volcano");
    expect(getRequestTypeTagColor("item")).toBe("green");
    expect(getRequestTypeTagColor("event")).toBe("gold");
    expect(getRequestTypeTagColor("news")).toBe("lime");
    expect(getRequestTypeTagColor("suggestion")).toBe("processing");
    expect(getRequestTypeTagColor("bug")).toBe("magenta");
    expect(getRequestTypeTagColor("enhancement")).toBe("orange");
    expect(getRequestTypeTagColor("delete-account")).toBe("red");
    expect(getRequestTypeTagColor("others")).toBe("default");

    const labels = { category: "Item Category", program: "Program" };
    expect(getRequestTypeLabel("Category", labels, "Unknown")).toBe("Item Category");
    expect(getRequestTypeLabel("custom", labels, "Unknown")).toBe("custom");
    expect(getRequestTypeLabel("", labels, "Unknown")).toBe("Unknown");
  });

  it("resolves request statuses and admin tab targets", () => {
    expect(resolveRequestStatus({ status: "denied", completed: true })).toBe("denied");
    expect(resolveRequestStatus({ status: "accepted", completed: true })).toBe("accepted");
    expect(resolveRequestStatus({ completed: true })).toBe("accepted");
    expect(resolveRequestStatus({ status: "pending", completed: false })).toBe("pending");

    expect(resolveRequestAdminTab("category", false)).toBe("category");
    expect(resolveRequestAdminTab("family", false)).toBe("family");
    expect(resolveRequestAdminTab("program", false)).toBe("programs");
    expect(resolveRequestAdminTab("brand", true)).toBe("catalog");
    expect(resolveRequestAdminTab("brand", false)).toBe("entities");
    expect(resolveRequestAdminTab("site", true)).toBe("catalog");
    expect(resolveRequestAdminTab("item", true)).toBe("entities");
    expect(resolveRequestAdminTab("event", false)).toBe("event");
    expect(resolveRequestAdminTab("news", false)).toBe("news");
    expect(resolveRequestAdminTab("delete-account", true)).toBe("user");
    expect(resolveRequestAdminTab("delete-account", false)).toBeNull();
    expect(resolveRequestAdminTab("others", true)).toBeNull();
  });

  it("resolves entity links from nested Entity records and entity_id fallback", () => {
    expect(
      resolveRequestEntityLink({
        Entity: { Brand_Brand_pkeyToEntity: { pkey: "b-1", name: "Sony" } },
      }),
    ).toEqual({ href: "/brand-detail/b-1", label: "Sony" });

    expect(
      resolveRequestEntityLink({
        Entity: { Site_Site_pkeyToEntity: { pkey: "s-1", name: "Costco" } },
      }),
    ).toEqual({ href: "/site-detail/s-1", label: "Costco" });

    expect(
      resolveRequestEntityLink({
        Entity: { Item_Item_pkeyToEntity: { pkey: "i-1", name: "Alpha A7" } },
      }),
    ).toEqual({ href: "/item-detail/i-1", label: "Alpha A7" });

    expect(
      resolveRequestEntityLink({
        Entity: { Event_Event_pkeyToEntity: { pkey: "e-1", name: "Prime Day" } },
      }),
    ).toEqual({ href: "/event-list/view/e-1", label: "Prime Day" });

    expect(
      resolveRequestEntityLink({
        Entity: { News_News_pkeyToEntity: { pkey: "n-1", title: "Big Sale" } },
      }),
    ).toEqual({ href: "/news-detail/n-1", label: "Big Sale" });

    expect(resolveRequestEntityLink({ entity_id: "b-2", type: "brand" })).toEqual({
      href: "/brand-detail/b-2",
      label: null,
    });
    expect(resolveRequestEntityLink({ entity_id: "s-2", type: "site" })).toEqual({
      href: "/site-detail/s-2",
      label: null,
    });
    expect(resolveRequestEntityLink({ entity_id: "i-2", type: "item" })).toEqual({
      href: "/item-detail/i-2",
      label: null,
    });
    expect(resolveRequestEntityLink({ entity_id: "e-2", type: "event" })).toEqual({
      href: "/event-list/view/e-2",
      label: null,
    });
    expect(resolveRequestEntityLink({ entity_id: "n-2", type: "news" })).toEqual({
      href: "/news-detail/n-2",
      label: null,
    });
    expect(resolveRequestEntityLink({ entity_id: "c-2", type: "category" })).toBeNull();
    expect(resolveRequestEntityLink({})).toBeNull();
  });
});
