import { describe, expect, it } from "vitest";

import {
  buildBrandFamilyPath,
  buildBrandFamilySelectionHref,
  buildBrandRootPath,
  buildExpandedKeys,
  buildSearchExpandedKeys,
  buildSelectedPathKeys,
  familyKey,
} from "./brand-family-tree.helpers";

const families = [
  {
    id: "family-1",
    title: "MacBook",
    children: [
      {
        id: "family-2",
        title: "MacBook Air",
      },
    ],
  },
  {
    id: "family-3",
    title: "iMac",
  },
];

describe("brand-family-tree helpers", () => {
  it("builds brand family and root paths", () => {
    expect(buildBrandFamilyPath("brand 1", "family 2")).toBe(
      "/brand-detail/brand%201/family/family%202",
    );
    expect(buildBrandRootPath("brand-1")).toBe("/brand-detail/brand-1");
    expect(familyKey("family-1")).toBe("family:family-1");
    expect(buildBrandFamilySelectionHref("brand-1", "family-1", "family-1")).toBe(
      "/brand-detail/brand-1/catalog",
    );
  });

  it("builds search and selected expansion keys for nested families", () => {
    expect(buildSearchExpandedKeys(families, "air")).toEqual([
      "family:family-1",
      "family:family-2",
    ]);
    expect(buildSelectedPathKeys(families, "family-2")).toEqual([
      "family:family-1",
      "family:family-2",
    ]);
  });

  it("merges root, selected, and search-expanded keys", () => {
    expect(
      buildExpandedKeys({
        families,
        selectedFamilyId: "family-2",
        rawSearchTerm: "",
        userExpandedKeys: ["family:custom"],
      }),
    ).toEqual([
      "family:family-1",
      "family:family-3",
      "family:family-2",
      "family:custom",
    ]);
    expect(
      buildExpandedKeys({
        families,
        selectedFamilyId: null,
        rawSearchTerm: "air",
        userExpandedKeys: ["family:custom"],
      }),
    ).toEqual([
      "family:family-1",
      "family:family-3",
      "family:family-2",
    ]);
  });
});
