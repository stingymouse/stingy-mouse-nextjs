import React from "react";
import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { managedPanelPropsMock } = vi.hoisted(() => ({
  managedPanelPropsMock: vi.fn(),
}));

vi.mock("@/components/page/shared/entity-managed-discussion-panel", () => ({
  EntityManagedDiscussionPanel: (props: Record<string, unknown>) => {
    managedPanelPropsMock(props);
    return <div data-testid="managed-discussion-panel" />;
  },
}));

import {
  buildEntityDiscussionCopy,
  buildEntityDiscussionPanel,
} from "./entity-discussion-panel-factory";
import { BrandDiscussionPanel } from "@/components/page/brand/brand-discussion-panel";
import { ItemDiscussionPanel } from "@/components/page/item/item-discussion-panel";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";

describe("buildEntityDiscussionCopy", () => {
  it("interpolates the entity label into the entity-specific strings", () => {
    const copy = buildEntityDiscussionCopy("brand");

    expect(copy.noTags).toContain("for this brand yet");
    expect(copy.noFeed).toContain("for this brand yet");
    expect(copy.signInCard).toContain("on this brand");
    expect(copy.composer.description).toContain("for this brand");
  });

  it("produces the indexed experience fallback label", () => {
    const copy = buildEntityDiscussionCopy("item");

    expect(copy.experienceFallback(0)).toBe("Experience 1");
    expect(copy.experienceFallback(2)).toBe("Experience 3");
  });

  it("keeps the shared length-limit warning identical across entities", () => {
    expect(buildEntityDiscussionCopy("brand").messages.contentTooLong).toBe(
      buildEntityDiscussionCopy("site").messages.contentTooLong,
    );
  });
});

describe("buildEntityDiscussionPanel", () => {
  beforeEach(() => {
    managedPanelPropsMock.mockClear();
  });

  it("wires the entity panel to the managed discussion panel", () => {
    const Panel = buildEntityDiscussionPanel({
      label: "site",
      countEventName: "site-discussion-count",
    });

    render(<Panel entityId="s1" initialExperiences={null} />);

    expect(screen.getByTestId("managed-discussion-panel")).toBeTruthy();
    expect(managedPanelPropsMock).toHaveBeenCalledWith(
      expect.objectContaining({
        entityId: "s1",
        countEventName: "site-discussion-count",
        countMode: "comments",
        copy: expect.objectContaining({
          noTags: expect.stringContaining("for this site yet"),
        }),
      }),
    );
  });

  it("exposes brand/item/site wrappers with their own labels and count events", () => {
    render(<BrandDiscussionPanel entityId="b1" initialExperiences={null} initialDiscussionCount={0} />);
    expect(managedPanelPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        countEventName: "brand-discussion-count",
        copy: expect.objectContaining({ noFeed: expect.stringContaining("for this brand yet") }),
      }),
    );

    render(<ItemDiscussionPanel entityId="i1" initialExperiences={null} />);
    expect(managedPanelPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        countEventName: "item-discussion-count",
        copy: expect.objectContaining({ noFeed: expect.stringContaining("for this item yet") }),
      }),
    );

    render(<SiteDiscussionPanel entityId="s1" initialExperiences={null} />);
    expect(managedPanelPropsMock).toHaveBeenLastCalledWith(
      expect.objectContaining({
        countEventName: "site-discussion-count",
        copy: expect.objectContaining({ noFeed: expect.stringContaining("for this site yet") }),
      }),
    );
  });

  it("updates the brand discussion heading with the count for the current brand", () => {
    render(<BrandDiscussionPanel entityId="b1" initialExperiences={null} initialDiscussionCount={2} />);
    const heading = screen.getByRole("heading", { name: "Discussion 2" });

    act(() => {
      window.dispatchEvent(new CustomEvent("brand-discussion-count", {
        detail: { entityId: "another-brand", discussionCount: 9 },
      }));
    });
    expect(heading).toHaveTextContent(/Discussion\s*2/);

    act(() => {
      window.dispatchEvent(new CustomEvent("brand-discussion-count", {
        detail: { entityId: "b1", discussionCount: 5 },
      }));
    });
    expect(heading).toHaveTextContent(/Discussion\s*5/);
  });
});
