import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { SiteDetailTabs } from "./site-detail-tabs";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

describe("SiteDetailTabs", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("renders the sections in order and exposes the selected tab's content", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="categories"
        initialDiscussionCount={1}
      >
        <h2>Store categories</h2>
      </SiteDetailTabs>,
    );

    const tabList = within(screen.getByRole("tablist"));
    expect(tabList.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Analytics",
      "Related News",
      "Discussion (1)",
    ]);
    const selectedTab = tabList.getByRole("tab", { name: "General", selected: true });
    const panel = screen.getByRole("tabpanel", { name: "General" });
    expect(selectedTab).toHaveAttribute("aria-controls", panel.id);
    expect(within(panel).getByRole("heading", { name: "Store categories" })).toBeVisible();
  });

  it("supports keyboard navigation and displays the new server-rendered panel", () => {
    const { rerender } = render(
      <SiteDetailTabs entityId="store one" activeTab="categories" initialDiscussionCount={0}>
        <p>Store categories</p>
      </SiteDetailTabs>,
    );

    const generalTab = screen.getByRole("tab", { name: "General" });
    const analyticsTab = screen.getByRole("tab", { name: "Analytics" });
    act(() => generalTab.focus());
    fireEvent.keyDown(generalTab, { key: "ArrowRight", code: "ArrowRight" });
    expect(analyticsTab).toHaveFocus();
    fireEvent.keyDown(analyticsTab, { key: "Enter", code: "Enter" });

    expect(pushMock).toHaveBeenCalledExactlyOnceWith("/site-detail/store%20one/analytics", { scroll: false });

    rerender(
      <SiteDetailTabs entityId="store one" activeTab="analytics" initialDiscussionCount={0}>
        <p>Store analytics</p>
      </SiteDetailTabs>,
    );

    expect(screen.getByRole("tab", { selected: true })).toBe(analyticsTab);
    expect(screen.getByRole("tabpanel", { name: /Analytics$/ })).toHaveTextContent("Store analytics");

    fireEvent.click(generalTab);
    expect(pushMock).toHaveBeenLastCalledWith("/site-detail/store%20one", { scroll: false });
  });

  it("updates the discussion count from window events for the same site", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="news"
        initialDiscussionCount={1}
      >
        <p>Store deals</p>
      </SiteDetailTabs>,
    );

    act(() => {
      window.dispatchEvent(
        new CustomEvent("site-discussion-count", {
          detail: { entityId: "site-2", discussionCount: 9 },
        }),
      );
    });
    expect(screen.getByRole("tab", { name: "Discussion (1)" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(
        new CustomEvent("site-discussion-count", {
          detail: { entityId: "site-1", discussionCount: 5 },
        }),
      );
    });

    expect(screen.getByRole("tab", { name: "Discussion (5)" })).toBeInTheDocument();
  });
});
