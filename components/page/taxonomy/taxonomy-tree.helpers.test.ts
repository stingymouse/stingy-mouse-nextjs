import { describe, expect, it } from "vitest";

import {
  buildCategoryTree,
  buildFamilyTree,
  collectNodeIds,
  filterTree,
  findTaxonomyNode,
  taxonomyNodeKey,
} from "./taxonomy-tree.helpers";

describe("buildCategoryTree", () => {
  it("nests children under parents and sorts by name", () => {
    const tree = buildCategoryTree([
      { pkey: "c1", name: "Zebra" },
      { pkey: "c2", name: "Audio", items: ["i1", "i2"] },
      { pkey: "c3", name: "Headphones", parent_pkey: "c2" },
    ]);

    expect(tree.map((node) => node.name)).toEqual(["Audio", "Zebra"]);
    expect(tree[0].children.map((node) => node.name)).toEqual(["Headphones"]);
    expect(tree[0].itemCount).toBe(2);
  });

  it("keeps roots that have children and promotes orphans to roots", () => {
    const tree = buildCategoryTree([
      { pkey: "root", name: "Root" },
      { pkey: "child", name: "Child", parent_pkey: "root" },
      { pkey: "orphan", name: "Orphan", parent_pkey: "missing-parent" },
    ]);

    expect(tree.map((node) => node.name)).toEqual(["Orphan", "Root"]);
    expect(tree[1].children.map((node) => node.name)).toEqual(["Child"]);
  });

  it("survives cyclic parent references", () => {
    const tree = buildCategoryTree([
      { pkey: "a", name: "A", parent_pkey: "b" },
      { pkey: "b", name: "B", parent_pkey: "a" },
    ]);

    // Neither node is reachable from a clean root, so both are promoted to
    // roots instead of silently disappearing (and recursion cannot loop).
    expect(tree.map((node) => node.name)).toEqual(["A", "B"]);
  });
});

describe("buildFamilyTree", () => {
  it("groups families under their brand names", () => {
    const tree = buildFamilyTree(
      [
        { pkey: "f1", name: "Laptops", brand: "b1" },
        { pkey: "f2", name: "Ultrabooks", brand: "b1", parent_pkey: "f1" },
      ],
      [{ pkey: "b1", name: "Sony" }],
    );

    expect(tree).toHaveLength(1);
    expect(tree[0].name).toBe("Sony");
    expect(tree[0].children.map((node) => node.name)).toEqual(["Laptops"]);
    expect(tree[0].children[0].children.map((node) => node.name)).toEqual(["Ultrabooks"]);
  });

  it("places brand-less families into the Ungrouped bucket", () => {
    const tree = buildFamilyTree(
      [
        { pkey: "f1", name: "Orphan Family" },
        { pkey: "f2", name: "Ghost", brand: "missing-brand" },
      ],
      [{ pkey: "b1", name: "Sony" }],
    );

    expect(tree.map((node) => node.name)).toEqual(["Ungrouped"]);
    expect(tree[0].children.map((node) => node.name)).toEqual(["Ghost", "Orphan Family"]);
  });
});

describe("filterTree", () => {
  const nodes = buildCategoryTree([
    { pkey: "c1", name: "Audio" },
    { pkey: "c2", name: "Headphones", parent_pkey: "c1" },
    { pkey: "c3", name: "Cameras" },
  ]);

  it("returns the full tree for empty search", () => {
    expect(filterTree(nodes, "  ")).toEqual(nodes);
  });

  it("keeps matching nodes and their ancestors", () => {
    const filtered = filterTree(nodes, "headph");

    expect(filtered).toHaveLength(1);
    expect(filtered[0].name).toBe("Audio");
    expect(filtered[0].children.map((node) => node.name)).toEqual(["Headphones"]);
  });
});

describe("node utilities", () => {
  const tree = buildCategoryTree([
    { pkey: "c1", name: "Audio" },
    { pkey: "c2", name: "Headphones", parent_pkey: "c1" },
  ]);

  it("collects prefixed ids and finds nodes by id", () => {
    expect(collectNodeIds(tree)).toEqual([
      taxonomyNodeKey("c1"),
      taxonomyNodeKey("c2"),
    ]);
    expect(findTaxonomyNode(tree, "c2")?.name).toBe("Headphones");
    expect(findTaxonomyNode(tree, "nope")).toBeNull();
  });
});