import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const { pushMock } = vi.hoisted(() => ({
  pushMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    push: pushMock,
  }),
}));

vi.mock("antd", () => ({
  Tabs: ({
    items = [],
    onChange,
  }: {
    items?: Array<{ key: string; label: React.ReactNode }>;
    onChange?: (key: string) => void;
  }) => (
    <div>
      {items.map((item) => (
        <div key={item.key}>
          <div>{item.label}</div>
          <button type="button" onClick={() => onChange?.(item.key)}>
            tab-{item.key}
          </button>
        </div>
      ))}
    </div>
  ),
}));

import { ItemDetailTabs } from "./item-detail-tabs";

describe("ItemDetailTabs", () => {
  it("routes tab changes to the expected item detail paths", () => {
    pushMock.mockReset();

    render(
      <ItemDetailTabs
        entityId="item-1"
        activeTab="discussion"
        initialDiscussionCount={2}
      />,
    );

    fireEvent.click(screen.getByText("tab-analytics"));
    fireEvent.click(screen.getByText("tab-news"));
    fireEvent.click(screen.getByText("tab-resources"));
    fireEvent.click(screen.getByText("tab-discussion"));

    expect(pushMock).toHaveBeenNthCalledWith(1, "/item-detail/item-1/analytics", { scroll: false });
    expect(pushMock).toHaveBeenNthCalledWith(2, "/item-detail/item-1/news", { scroll: false });
    expect(pushMock).toHaveBeenNthCalledWith(3, "/item-detail/item-1/resources", { scroll: false });
    expect(pushMock).toHaveBeenNthCalledWith(4, "/item-detail/item-1", { scroll: false });
  });

  it("updates the discussion count from window events for the same item", () => {
    render(
      <ItemDetailTabs
        entityId="item-1"
        activeTab="discussion"
        initialDiscussionCount={2}
      />,
    );

    expect(screen.getByLabelText("Discussion")).toHaveTextContent("Discussion (2)");

    act(() => {
      window.dispatchEvent(
        new CustomEvent("item-discussion-count", {
          detail: { entityId: "item-1", discussionCount: 7 },
        }),
      );
    });

    expect(screen.getByLabelText("Discussion")).toHaveTextContent("Discussion (7)");
  });
});
