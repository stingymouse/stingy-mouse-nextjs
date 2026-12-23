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
      <BrandDetailTabs entityId="brand one" activeTab="general">
        <h2>Product families</h2>
      </BrandDetailTabs>,
    );

    const tabList = within(screen.getByRole("tablist"));
    expect(tabList.getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Analytics",
      "Related News",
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
      <BrandDetailTabs entityId="brand one" activeTab="analytics">
        <h2>Brand analytics</h2>
      </BrandDetailTabs>,
    );
    expect(screen.getByRole("tab", { selected: true })).toBe(analytics);
    expect(screen.getByRole("tabpanel", { name: /Analytics$/ })).toHaveTextContent("Brand analytics");

    for (const [name, path] of [
      ["Related News", "/brand-detail/brand%20one/news"],
      ["General", "/brand-detail/brand%20one"],
    ]) {
      fireEvent.click(tabList.getByRole("tab", { name }));
      expect(push).toHaveBeenLastCalledWith(path, { scroll: false });
    }
  });
});
