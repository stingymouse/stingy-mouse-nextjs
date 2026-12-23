import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
  useRouter: () => ({ push: pushMock }),
}));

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
  afterEach(() => {
    pushMock.mockClear();
    window.history.replaceState(null, "", "/");
  });

  it("renders the resources shell in interactive mode", () => {
    render(
      <ItemDetailPage
        entityId="item-1"
        entity={{
          title: "MacBook Pro",
          published: true,
        }}
        analytics={null}
        recommendations={[]}
        experiences={null}
        newsList={null}
        currentView="resources"
        currentNewsPage={1}
      />,
    );

    expect(screen.getByText("item-detail-tabs")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Description", selected: true })).toBeInTheDocument();
    expect(screen.getByText("entity-social-actions")).toBeInTheDocument();
    expect(screen.getByText("item-resources-panel")).toBeInTheDocument();
    expect(screen.queryByText("item-news-panel")).not.toBeInTheDocument();
  });

  it("switches between the description and analytics while keeping discussion available", () => {
    const itemPath = "/item-detail/item-1";
    const search = "?source=catalog";
    window.history.replaceState(null, "", `${itemPath}/analytics${search}`);

    function renderPage() {
      return (
        <ItemDetailPage
          entityId="item-1"
          entity={{ title: "MacBook Pro", description: "MacBook details", published: true }}
          analytics={{ itemStats: null, brandStats: null, pricingRecords: [] }}
          recommendations={[]}
          experiences={null}
          newsList={null}
          currentView="analytics"
          currentNewsPage={1}
        />
      );
    }

    const { rerender } = render(renderPage());
    expect(screen.getByRole("tabpanel", { name: "Analytics" })).toHaveTextContent("item-analytics-section");
    expect(screen.getByText("item-discussion-panel")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Description" }));
    rerender(renderPage());
    expect(window.location.pathname + window.location.search).toBe(`${itemPath}${search}`);
    expect(screen.getByRole("tabpanel", { name: "Description" })).toHaveTextContent("MacBook details");

    fireEvent.click(screen.getByRole("tab", { name: "Analytics" }));
    rerender(renderPage());
    expect(window.location.pathname + window.location.search).toBe(`${itemPath}/analytics${search}`);
    expect(screen.getByRole("tabpanel", { name: "Analytics" })).toHaveTextContent("item-analytics-section");
  });

  it("loads related news into its body tab with the current filters", () => {
    const itemPath = "/item-detail/item-1";
    const search = "?page=2&sort=popular&includeCrawled=1";
    window.history.replaceState(null, "", `${itemPath}${search}`);

    function renderPage(currentView: "overview" | "news") {
      return (
        <ItemDetailPage
          entityId="item-1"
          entity={{ title: "MacBook Pro", description: "MacBook details", published: true }}
          analytics={null}
          recommendations={[]}
          experiences={null}
          newsList={currentView === "news" ? { items: [], totalCount: 0, sort: "popular", includeCrawled: true } : null}
          currentView={currentView}
          currentNewsPage={2}
        />
      );
    }

    const { rerender } = render(renderPage("overview"));
    fireEvent.click(screen.getByRole("tab", { name: "Related News" }));
    expect(pushMock).toHaveBeenCalledExactlyOnceWith(`${itemPath}/news${search}`, { scroll: false });

    window.history.replaceState(null, "", `${itemPath}/news${search}`);
    rerender(renderPage("news"));
    const panel = screen.getByRole("tabpanel", { name: "Related News" });
    expect(panel).toHaveTextContent("item-news-panel");
    expect(panel).not.toContainElement(screen.getByText("item-discussion-panel"));

    fireEvent.click(screen.getByRole("tab", { name: "Description" }));
    rerender(renderPage("news"));
    expect(screen.getByRole("tabpanel", { name: "Description" })).toHaveTextContent("MacBook details");

    fireEvent.click(screen.getByRole("tab", { name: "Related News" }));
    rerender(renderPage("news"));
    expect(window.location.pathname + window.location.search).toBe(`${itemPath}/news${search}`);
    expect(screen.getByRole("tabpanel", { name: "Related News" })).toHaveTextContent("item-news-panel");
    expect(pushMock).toHaveBeenCalledTimes(1);
  });

  it("hides interactive controls in preview mode and renders the selected item view", () => {
    render(
      <ItemDetailPage
        entityId="item-1"
        entity={{
          title: "MacBook Pro",
          published: false,
        }}
        analytics={null}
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
    expect(screen.queryByRole("tablist")).not.toBeInTheDocument();
    expect(screen.queryByText("item-detail-tabs")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-social-actions")).not.toBeInTheDocument();
    expect(screen.queryByText("entity-management-panel")).not.toBeInTheDocument();
  });
});
