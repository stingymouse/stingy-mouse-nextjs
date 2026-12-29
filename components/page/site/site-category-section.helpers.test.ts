import { describe, expect, it } from "vitest";

import {
  buildAllCategoriesHref,
  buildCategoryHref,
  buildCategoryTree,
  filterCategoriesWithSiteItems,
} from "./site-category-section.helpers";

describe("site-category-section helpers", () => {
  it("builds category links", () => {
    expect(buildCategoryHref("site 1", "cat 1")).toBe(
      "/site-detail/site%201?cid=cat%201",
    );
    expect(buildAllCategoriesHref("site-1")).toBe("/site-detail/site-1");
  });

  it("builds a sorted nested category tree", () => {
    const tree = buildCategoryTree([
      { pkey: "cat-2", name: "Laptops", parent_pkey: "cat-1" },
      { pkey: "cat-1", name: "Computers" },
      { uuid: "cat-3", title: "Accessories" },
    ]);

    expect(tree).toMatchObject([
      { id: "cat-3", name: "Accessories", children: [] },
      {
        id: "cat-1",
        name: "Computers",
        children: [{ id: "cat-2", name: "Laptops", parentId: "cat-1", children: [] }],
      },
    ]);
  });

  it("prunes categories without items on the site while keeping ancestor chains", () => {
    const filtered = filterCategoriesWithSiteItems([
      { pkey: "cat-root", name: "Electronics", parent_pkey: null, items: [] },
      { pkey: "cat-child", name: "Laptops", parent_pkey: "cat-root", items: ["item-1"] },
      { pkey: "cat-empty-sibling", name: "Cameras", parent_pkey: "cat-root", items: [] },
      { pkey: "cat-empty-root", name: "Clothing", parent_pkey: null, items: [] },
    ]);

    expect(filtered.map((entry) => entry.pkey)).toEqual(["cat-root", "cat-child"]);
  });
});
