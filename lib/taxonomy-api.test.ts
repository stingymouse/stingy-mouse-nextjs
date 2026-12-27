import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock } = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (value: { data?: unknown } | unknown) =>
    value && typeof value === "object" && "data" in value
      ? (value as { data?: unknown }).data
      : value,
}));

import {
  createCategory,
  createFamily,
  deleteCategory,
  deleteFamily,
  fetchCategoryItems,
  fetchTaxonomyCategories,
  updateCategory,
  updateFamily,
} from "@/lib/taxonomy-api";
import {
  buildCategoryTree,
  collectCategorySubtreeItemIds,
  findTaxonomyPath,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";

describe("taxonomy authenticated category queries & tree helpers", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("fetches global and site-scoped categories with auth", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: [{ pkey: "c1", name: "Electronics", items: ["i1"] }],
    });
    await expect(fetchTaxonomyCategories()).resolves.toEqual([
      { pkey: "c1", name: "Electronics", items: ["i1"] },
    ]);
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/category", {
      method: "GET",
    });

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: [] });
    await expect(fetchTaxonomyCategories("site-1")).resolves.toEqual([]);
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith(
      "/category?site=site-1",
      { method: "GET" },
    );
  });

  it("fetches paginated category items across all sites", async () => {
    fetchBackendWithAuthMock.mockResolvedValueOnce({
      data: [{ pkey: "i1", name: "RTX 4090" }],
      totalCount: 42,
    });

    await expect(
      fetchCategoryItems({
        categoryId: "cat-gpu",
        page: 2,
        pageSize: 24,
        orderBy: "name",
        desc: false,
      }),
    ).resolves.toEqual({
      items: [{ pkey: "i1", name: "RTX 4090" }],
      totalCount: 42,
    });

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/item/list", {
      method: "POST",
      body: JSON.stringify({
        category_id: "cat-gpu",
        offset: 24,
        num: 24,
        orderBy: "name",
        desc: false,
      }),
    });

    fetchBackendWithAuthMock.mockResolvedValueOnce({ data: [], count: 0 });
    await expect(fetchCategoryItems({ categoryId: "cat-empty" })).resolves.toEqual({
      items: [],
      totalCount: 0,
    });

    fetchBackendWithAuthMock.mockResolvedValueOnce(null);
    await expect(fetchCategoryItems({ categoryId: "cat-null" })).resolves.toEqual({
      items: [],
      totalCount: null,
    });
  });

  it("delegates family and category CRUD mutations through fetchBackendWithAuth", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "id-1" } });

    await expect(
      createFamily({ name: "MacBook", brand: "apple", parent_pkey: null }),
    ).resolves.toEqual({ pkey: "id-1" });
    await expect(
      updateFamily({ pkey: "id-1", name: "MacBook Pro" }),
    ).resolves.toEqual({ pkey: "id-1" });
    await expect(deleteFamily("id-1")).resolves.toEqual({ pkey: "id-1" });

    await expect(
      createCategory({ name: "Audio", parent_pkey: null }),
    ).resolves.toEqual({ pkey: "id-1" });
    await expect(
      updateCategory({ pkey: "id-1", name: "Audio & Hi-Fi" }),
    ).resolves.toEqual({ pkey: "id-1" });
    await expect(deleteCategory("id-1")).resolves.toEqual({ pkey: "id-1" });
  });

  it("rolls up unique descendant item counts and builds category paths", () => {
    const tree = buildCategoryTree([
      { pkey: "root", name: "Computers", items: ["i1"] },
      { pkey: "mid", name: "PC Components", parent_pkey: "root", items: [] },
      { pkey: "leaf", name: "GPUs", parent_pkey: "mid", items: ["i1", "i2"] },
    ]);

    expect(tree).toHaveLength(1);
    expect(tree[0].totalItemCount).toBe(2);
    expect(collectCategorySubtreeItemIds(tree[0]).sort()).toEqual(["i1", "i2"]);
    expect(findTaxonomyPath(tree, "leaf").map((n) => n.name)).toEqual([
      "Computers",
      "PC Components",
      "GPUs",
    ]);
    expect(findTaxonomyPath(tree, "missing")).toEqual([]);
  });
});
