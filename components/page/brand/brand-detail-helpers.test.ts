import { describe, expect, it } from "vitest";

import {
  buildBrandFamilyTree,
  buildBrandPath,
  getDefaultBrandFamilyId,
} from "./brand-detail-helpers";

describe("brand-detail-helpers", () => {
  it("builds canonical brand detail paths for each view", () => {
    expect(buildBrandPath("brand-1", "info")).toBe("/brand-detail/brand-1");
    expect(buildBrandPath("brand-1", "discussion")).toBe("/brand-detail/brand-1/discussion");
    expect(buildBrandPath("brand-1", "analytics")).toBe("/brand-detail/brand-1/analytics");
    expect(buildBrandPath("brand-1", "news")).toBe("/brand-detail/brand-1/news");
    expect(buildBrandPath("brand-1", "family", "family-1", "2026")).toBe(
      "/brand-detail/brand-1/family/family-1/2026",
    );
  });

  it("builds a sorted family tree and ignores self-parent cycles", () => {
    const tree = buildBrandFamilyTree([
      { pkey: "family-2", name: "MacBook Air", parent_pkey: "family-1" },
      { pkey: "family-1", name: "MacBook" },
      { pkey: "family-3", name: "Studio", parent_pkey: "family-3" },
      { pkey: "family-4", name: "iMac", parent_pkey: "missing-parent" },
    ]);

    expect(tree).toEqual([
      {
        id: "family-4",
        title: "iMac",
        children: [],
      },
      {
        id: "family-1",
        title: "MacBook",
        children: [
          {
            id: "family-2",
            title: "MacBook Air",
            children: [],
          },
        ],
      },
      {
        id: "family-3",
        title: "Studio",
        children: [],
      },
    ]);
  });

  it("uses the first root family as the default selection", () => {
    expect(
      getDefaultBrandFamilyId([
        { pkey: "family-2", name: "MacBook Air", parent_pkey: "family-1" },
        { pkey: "family-1", name: "MacBook" },
      ]),
    ).toBe("family-1");
    expect(getDefaultBrandFamilyId([])).toBeNull();
  });
});
