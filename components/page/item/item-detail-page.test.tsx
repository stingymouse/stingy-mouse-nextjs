import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/page/item/item-analytics-section", () => ({
  ItemAnalyticsSection: () => <div>item-analytics-section</div>,
}));

vi.mock("@/components/page/item/item-detail-tabs", () => ({
  ItemDetailTabs: () => <div>item-detail-tabs</div>,
}));

vi.mock("@/components/page/item/item-discussion-panel", () => ({
  ItemDiscussionPanel: () => <div>item-discussion-panel</div>,
}));

vi.mock("@/components/page/item/item-detail-panels", () => ({
  ItemNewsPanel: () => <div>item-news-panel</div>,
  ItemResourcesPanel: () => <div>item-resources-panel</div>,
}));

vi.mock("@/components/page/shared/detail-hero-stats", () => ({
  DetailHeroStats: () => <div>detail-hero-stats</div>,
}));

vi.mock("@/components/page/shared/entity-social-actions", () => ({
  EntitySocialActions: () => <div>entity-social-actions</div>,
}));

vi.mock("@/components/page/shared/entity-image-carousel", () => ({
  EntityImageCarousel: () => <div>entity-image-carousel</div>,
}));

vi.mock("@/components/page/shared/entity-management-panel", () => ({
  EntityManagementPanel: () => <div>entity-management-panel</div>,
}));

vi.mock("@/components/page/shared/markdown-content", () => ({
  MarkdownContent: ({ content }: { content?: string }) => <div>{content}</div>,
}));

import { ItemDetailPage } from "./item-detail-page";

describe("ItemDetailPage", () => {
  it("renders the resources shell in interactive mode", () => {
    render(
      <ItemDetailPage
        entityId="item-1"
        entity={{
          title: "MacBook Pro",
          published: true,
        }}
        analytics={{
          itemStats: null,
          brandStats: null,
          pricingRecords: [],
          recentBrandNews: [],
        }}
        recommendations={[]}
        experiences={null}
        newsList={null}
        currentView="resources"
        currentNewsPage={1}
      />,
    );

    expect(screen.getByText("item-detail-tabs")).toBeInTheDocument();
    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    expect(screen.getByText("item-resources-panel")).toBeInTheDocument();
    expect(screen.queryByText("item-news-panel")).not.toBeInTheDocument();
  });

  it("hides interactive controls in preview mode and renders the selected item view", () => {
    render(
      <ItemDetailPage
        entityId="item-1"
        entity={{
          title: "MacBook Pro",
          published: false,
        }}
        analytics={{
          itemStats: null,
          brandStats: null,
          pricingRecords: [],
          recentBrandNews: [],
        }}
        recommendations={[]}
        experiences={null}
        newsList={null}
        currentView="news"
        currentNewsPage={2}
        isPreview
      />,
    );

    expect(screen.getByText("This item is unpublished")).toBeInTheDocument();
    expect(screen.getByText("item-news-panel")).toBeInTheDocument();
    expect(screen.queryByText("item-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
  });
});
