import { describe, expect, it, vi } from "vitest";

import { enrichRequestsWithEntityNames } from "./settings-page-client.helpers";

describe("settings request enrichment", () => {
  it("hydrates request display titles and replaces stored ids with resolved names", async () => {
    const unwrapBackendData = <T,>(payload: T | { data?: T } | null): T | null =>
      payload && typeof payload === "object" && "data" in payload
        ? ((payload as { data?: T }).data ?? null)
        : (payload as T | null);

    const fetchBackendWithAuth = vi.fn().mockImplementation(async (path: string) => {
      if (path === "/search/type-pkeys") {
        return {
          data: [
            { type: "item", pkey: "item-1", entity: { pkey: "item-1", name: "MacBook Pro" } },
            { type: "brand", pkey: "brand-1", entity: { pkey: "brand-1", name: "Apple" } },
            { type: "site", pkey: "site-1", entity: { pkey: "site-1", name: "Amazon" } },
          ],
        };
      }

      if (path === "/brand/families/brand-1") {
        return {
          data: [{ pkey: "family-1", name: "Laptops" }],
        };
      }

      return { data: [] };
    });

    const requests = await enrichRequestsWithEntityNames(
      [
        {
          pkey: "request-1",
          title: "Request to change: item",
          type: "item",
          entity_id: "item-1",
          description: "Brand id: brand-1\nFamily id: family-1",
        },
        {
          pkey: "request-2",
          title: "Create site request: Example",
          description: "Site id: site-1",
        },
      ],
      {
        fetchBackendWithAuth,
        unwrapBackendData,
        resolveEntityId: (entity, fallback = "") =>
          typeof entity.pkey === "string" ? entity.pkey : fallback,
        resolveEntityTitle: (entity, fallback) =>
          typeof entity.name === "string" ? entity.name : fallback,
      },
    );

    expect(fetchBackendWithAuth).toHaveBeenCalledWith(
      "/search/type-pkeys",
      expect.objectContaining({ method: "POST" }),
    );
    expect(requests).toEqual([
      expect.objectContaining({
        pkey: "request-1",
        raw_description: "Brand id: brand-1\nFamily id: family-1",
        display_title: "Change item: MacBook Pro",
        display_type: "item",
        display_action: "change",
        description: "Brand: Apple\nFamily: Laptops",
      }),
      expect.objectContaining({
        pkey: "request-2",
        display_title: "Amazon",
        display_type: "unknown",
        display_action: null,
        description: "Site: Amazon",
      }),
    ]);
  });

  it("falls back cleanly when enrichment lookups fail", async () => {
    const unwrapBackendData = <T,>(payload: T | { data?: T } | null): T | null =>
      payload && typeof payload === "object" && "data" in payload
        ? ((payload as { data?: T }).data ?? null)
        : (payload as T | null);

    const requests = await enrichRequestsWithEntityNames(
      [
        {
          pkey: "request-1",
          title: "Request to create: brand",
          type: "brand",
          description: "Brand id: brand-1",
        },
      ],
      {
        fetchBackendWithAuth: vi.fn().mockRejectedValue(new Error("network")),
        unwrapBackendData,
        resolveEntityId: (entity, fallback = "") =>
          typeof entity.pkey === "string" ? entity.pkey : fallback,
        resolveEntityTitle: (entity, fallback) =>
          typeof entity.name === "string" ? entity.name : fallback,
      },
    );

    expect(requests).toEqual([
      expect.objectContaining({
        pkey: "request-1",
        display_title: "Request to create: brand",
        display_type: "brand",
        display_action: "create",
        description: "Brand id: brand-1",
      }),
    ]);
  });
});
