import { act, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ItemDiscussionHeading } from "./item-discussion-heading";

describe("ItemDiscussionHeading", () => {
  it("shows the initial count and updates it for the current item", () => {
    render(<ItemDiscussionHeading entityId="item-1" initialDiscussionCount={2} />);

    expect(screen.getByRole("heading", { name: "Discussion (2)" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("item-discussion-count", {
        detail: { entityId: "item-1", discussionCount: 7 },
      }));
    });

    expect(screen.getByRole("heading", { name: "Discussion (7)" })).toBeInTheDocument();
  });

  it("ignores other items' updates and uses the initial count on item changes", () => {
    const { rerender } = render(
      <ItemDiscussionHeading entityId="item-1" initialDiscussionCount={2} />,
    );

    act(() => {
      window.dispatchEvent(new CustomEvent("item-discussion-count", {
        detail: { entityId: "item-2", discussionCount: 9 },
      }));
      window.dispatchEvent(new CustomEvent("item-discussion-count"));
    });
    expect(screen.getByRole("heading", { name: "Discussion (2)" })).toBeInTheDocument();

    act(() => {
      window.dispatchEvent(new CustomEvent("item-discussion-count", {
        detail: { entityId: "item-1", discussionCount: 7 },
      }));
    });
    rerender(<ItemDiscussionHeading entityId="item-2" initialDiscussionCount={3} />);

    expect(screen.getByRole("heading", { name: "Discussion (3)" })).toBeInTheDocument();
  });
});
