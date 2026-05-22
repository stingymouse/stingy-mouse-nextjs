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

import { SiteDetailTabs } from "./site-detail-tabs";

describe("SiteDetailTabs", () => {
  it("routes tab changes to the expected site detail paths", () => {
    pushMock.mockReset();

    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="news"
        initialDiscussionCount={1}
      />,
    );

    fireEvent.click(screen.getByText("tab-discussion"));
    fireEvent.click(screen.getByText("tab-analytics"));
    fireEvent.click(screen.getByText("tab-news"));

    expect(pushMock).toHaveBeenNthCalledWith(1, "/site-detail/site-1/discussion", { scroll: false });
    expect(pushMock).toHaveBeenNthCalledWith(2, "/site-detail/site-1/analytics", { scroll: false });
    expect(pushMock).toHaveBeenNthCalledWith(3, "/site-detail/site-1/news", { scroll: false });
  });

  it("updates the discussion count from window events for the same site", () => {
    render(
      <SiteDetailTabs
        entityId="site-1"
        activeTab="news"
        initialDiscussionCount={1}
      />,
    );

    expect(screen.getByLabelText("Discussion")).toHaveTextContent("Discussion (1)");

    act(() => {
      window.dispatchEvent(
        new CustomEvent("site-discussion-count", {
          detail: { entityId: "site-1", discussionCount: 5 },
        }),
      );
    });

    expect(screen.getByLabelText("Discussion")).toHaveTextContent("Discussion (5)");
  });
});
