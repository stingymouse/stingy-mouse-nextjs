import React from "react";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BrandDetailTabs } from "./brand-detail-tabs";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

describe("BrandDetailTabs", () => {
  beforeEach(() => {
    push.mockClear();
  });

  it("exposes the selected panel and navigates between ordered sections via keyboard or click", () => {
    const { rerender } = render(
      <BrandDetailTabs entityId="brand one" activeTab="general" initialDiscussionCount={2}>
        <h2>Product families</h2>
      </BrandDetailTabs>,
    );

    const tabList = within(screen.getByRole("tablist"));
    expect(tabList.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Analytics",
      "Related News",
      "Discussion (2)",
    ]);

    const general = tabList.getByRole("tab", { name: "General", selected: true });
    const analytics = tabList.getByRole("tab", { name: "Analytics" });
    const panel = screen.getByRole("tabpanel", { name: "General" });
    expect(general).toHaveAttribute("aria-controls", panel.id);
    expect(within(panel).getByRole("heading", { name: "Product families" })).toBeVisible();

    act(() => general.focus());
    fireEvent.keyDown(general, { key: "ArrowRight", code: "ArrowRight" });
    expect(analytics).toHaveFocus();
    fireEvent.keyDown(analytics, { key: "Enter", code: "Enter" });
    expect(push).toHaveBeenCalledExactlyOnceWith("/brand-detail/brand%20one/analytics", { scroll: false });

    rerender(
      <BrandDetailTabs entityId="brand one" activeTab="analytics" initialDiscussionCount={2}>
        <h2>Brand analytics</h2>
      </BrandDetailTabs>,
    );
    expect(screen.getByRole("tab", { selected: true })).toBe(analytics);
    expect(screen.getByRole("tabpanel", { name: /Analytics$/ })).toHaveTextContent("Brand analytics");

    for (const [name, path] of [
      ["Related News", "/brand-detail/brand%20one/news"],
      ["Discussion (2)", "/brand-detail/brand%20one/discussion"],
      ["General", "/brand-detail/brand%20one"],
    ]) {
      fireEvent.click(tabList.getByRole("tab", { name }));
      expect(push).toHaveBeenLastCalledWith(path, { scroll: false });
    }
  });

  it("updates the Discussion tab count only for the matching brand", () => {
    render(
      <BrandDetailTabs entityId="brand-1" activeTab="discussion" initialDiscussionCount={1}>
        <p>Brand discussion</p>
      </BrandDetailTabs>,
    );

    act(() => {
      window.dispatchEvent(new CustomEvent("brand-discussion-count", {
        detail: { entityId: "another-brand", discussionCount: 9 },
      }));
    });
    expect(screen.getByRole("tab", { name: "Discussion (1)", selected: true })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("brand-discussion-count", {
        detail: { entityId: "brand-1", discussionCount: 5 },
      }));
    });
    expect(screen.getByRole("tab", { name: "Discussion (5)", selected: true })).toBeInTheDocument();
  });
});
