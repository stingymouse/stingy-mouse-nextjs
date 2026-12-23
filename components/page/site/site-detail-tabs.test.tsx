import React from "react";
import { act, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SiteDetailTabs } from "./site-detail-tabs";

describe("SiteDetailTabs", () => {
  it("links to each site detail section and exposes the current page", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="categories"
        initialDiscussionCount={1}
      />,
    );

    const navigation = within(screen.getByRole("navigation", { name: "Site detail sections" }));
    expect(navigation.getAllByRole("link").map((link) => link.textContent)).toEqual([
      "Categories",
      "Analytics",
      "Related News",
      "Discussion (1)",
    ]);
    expect(navigation.getByRole("link", { name: "Related News" }))
      .toHaveAttribute("href", "/site-detail/site-1/news");
    expect(navigation.getByRole("link", { name: "Categories", current: "page" }))
      .toHaveAttribute("href", "/site-detail/site-1/categories");
    expect(navigation.getByRole("link", { name: "Analytics" }))
      .toHaveAttribute("href", "/site-detail/site-1/analytics");
    expect(navigation.getByRole("link", { name: "Discussion (1)" }))
      .toHaveAttribute("href", "/site-detail/site-1/discussion");
  });

  it("updates the discussion count from window events for the same site", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="news"
        initialDiscussionCount={1}
      />,
    );

    act(() => {
      window.dispatchEvent(
        new CustomEvent("site-discussion-count", {
          detail: { entityId: "site-2", discussionCount: 9 },
        }),
      );
    });
    expect(screen.getByRole("link", { name: "Discussion (1)" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new CustomEvent("site-discussion-count", {
          detail: { entityId: "site-1", discussionCount: 5 },
        }),
      );
    });

    expect(screen.getByRole("link", { name: "Discussion (5)" })).toBeInTheDocument();
  });
});
