import { describe, expect, it } from "vitest";

import {
  buildAllCategoriesHref,
  buildCategoryHref,
  buildCategoryTree,
} from "./site-category-section.helpers";

describe("site-category-section helpers", () => {
  it("builds category links", () => {
    expect(buildCategoryHref("site 1", "cat 1")).toBe(
      "/site-detail/site%201/categories?cid=cat%201",
    );
    expect(buildAllCategoriesHref("site-1")).toBe("/site-detail/site-1/categories");
  });

  it("builds a sorted nested category tree", () => {
    const tree = buildCategoryTree([
      { pkey: "cat-2", name: "Laptops", parent_pkey: "cat-1" },
      { pkey: "cat-1", name: "Computers" },
      { pkey: "cat-3", name: "Accessories" },
    ]);

    expect(tree).toEqual([
      { pkey: "cat-3", name: "Accessories", children: [] },
      {
        pkey: "cat-1",
        name: "Computers",
        children: [{ pkey: "cat-2", name: "Laptops", parent_pkey: "cat-1", children: [] }],
      },
    ]);
  });
});
