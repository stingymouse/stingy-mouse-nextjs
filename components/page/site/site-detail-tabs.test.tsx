import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pathnameMock } = vi.hoisted(() => ({
  pathnameMock: vi.fn<() => string>(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
}));

import { SiteDetailTabs } from "./site-detail-tabs";

describe("SiteDetailTabs", () => {
  beforeEach(() => {
    pathnameMock.mockReturnValue("/site-detail/site-1");
    window.history.replaceState(null, "", "/site-detail/site-1");
  });

  it("renders General, Analytics, and Related News tabs and exposes active content", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="categories"
        generalHref="/site-detail/site-1"
        analyticsPanel={<div>Store analytics</div>}
        newsPanel={<div>Store deals</div>}
      >
        <h2>Store categories</h2>
      </SiteDetailTabs>,
    );

    const tabList = within(screen.getByRole("tablist"));
    expect(tabList.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Analytics",
      "Related News",
    ]);
    const selectedTab = tabList.getByRole("tab", { name: "General", selected: true });
    const panel = screen.getByRole("tabpanel", { name: "General" });
    expect(selectedTab).toHaveAttribute("aria-controls", panel.id);
    expect(within(panel).getByRole("heading", { name: "Store categories" })).toBeVisible();
  });

  it("updates browser history in place when switching tabs and syncs with pathname", () => {
    const pushStateSpy = vi.spyOn(window.history, "pushState");
    pathnameMock.mockReturnValue("/site-detail/store%20one");

    const { rerender } = render(
      <SiteDetailTabs
        entityId="store one"
        activeTab="categories"
        generalHref="/site-detail/store%20one?cid=cat-1"
        analyticsPanel={<p>Store analytics</p>}
        newsPanel={<p>Store deals</p>}
      >
        <p>Store categories</p>
      </SiteDetailTabs>,
    );

    const generalTab = screen.getByRole("tab", { name: "General" });
    const analyticsTab = screen.getByRole("tab", { name: "Analytics" });
    act(() => generalTab.focus());
    fireEvent.keyDown(generalTab, { key: "ArrowRight", code: "ArrowRight" });
    expect(analyticsTab).toHaveFocus();
    fireEvent.keyDown(analyticsTab, { key: "Enter", code: "Enter" });

    expect(pushStateSpy).toHaveBeenCalledWith(null, "", "/site-detail/store%20one/analytics");

    pathnameMock.mockReturnValue("/site-detail/store%20one/analytics");
    rerender(
      <SiteDetailTabs
        entityId="store one"
        activeTab="categories"
        generalHref="/site-detail/store%20one?cid=cat-1"
        analyticsPanel={<p>Store analytics</p>}
        newsPanel={<p>Store deals</p>}
      >
        <p>Store categories</p>
      </SiteDetailTabs>,
    );

    expect(screen.getByRole("tab", { name: /Analytics$/, selected: true })).toBeInTheDocument();

    fireEvent.click(generalTab);
    expect(pushStateSpy).toHaveBeenLastCalledWith(
      null,
      "",
      "/site-detail/store%20one?cid=cat-1",
    );
    pushStateSpy.mockRestore();
  });
});
