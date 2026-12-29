import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  NewsFeedItem,
  NewsFeedPagination,
  computeSavingsPercent,
} from "./news-feed-item";

vi.mock("next/image", () => ({
  default: ({ alt, src, className }: { alt?: string; src?: string; className?: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img alt={alt ?? ""} src={typeof src === "string" ? src : ""} className={className} />
  ),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...rest
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("computeSavingsPercent", () => {
  it("computes rounded discount percentages of at least 5%", () => {
    expect(computeSavingsPercent(75, 100)).toBe(25);
    expect(computeSavingsPercent("49.99", "99.99")).toBe(50);
    expect(computeSavingsPercent(0, 100)).toBe(100);
  });

  it("returns null for tiny discounts, non-discounts, or invalid inputs", () => {
    expect(computeSavingsPercent(97, 100)).toBeNull();
    expect(computeSavingsPercent(100, 100)).toBeNull();
    expect(computeSavingsPercent(120, 100)).toBeNull();
    expect(computeSavingsPercent(-10, 100)).toBeNull();
    expect(computeSavingsPercent(50, 0)).toBeNull();
    expect(computeSavingsPercent("bad", 100)).toBeNull();
  });
});

describe("NewsFeedItem", () => {
  it("renders status badges, linked store/item, pricing, and children", () => {
    render(
      <NewsFeedItem
        id="deal 1"
        title="OLED Monitor Sale"
        image="https://cdn.example.com/oled.png"
        createdLabel="2 days ago"
        siteName="Best Buy"
        siteId="site-1"
        itemName="LG C4 42"
        itemId="item-1"
        averageRating={4.5}
        ratingCount={12}
        price="$799"
        formalPrice="$1,199"
        savingsPercent={33}
        shippingLabel="Shipping $10"
        bulkQuantityLabel="Min 2"
        expired
        expiredLabel="Expired"
        ymmv
        ymmvLabel="YMMV"
      >
        <span>Custom tag</span>
      </NewsFeedItem>,
    );

    expect(screen.getByRole("link", { name: "Open OLED Monitor Sale" })).toHaveAttribute(
      "href",
      "/news-detail/deal%201",
    );
    expect(screen.getByText("-33%")).toBeInTheDocument();
    expect(screen.getByText("YMMV")).toBeInTheDocument();
    expect(screen.getByText("Expired")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Best Buy" })).toHaveAttribute(
      "href",
      "/site-detail/site-1",
    );
    expect(screen.getByRole("link", { name: "LG C4 42" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
    expect(screen.getByText("$799")).toBeInTheDocument();
    expect(screen.getByText("$1,199")).toBeInTheDocument();
    expect(screen.getByText("Shipping $10")).toBeInTheDocument();
    expect(screen.getByText("Min 2")).toBeInTheDocument();
    expect(screen.getByText("Custom tag")).toBeInTheDocument();
  });

  it("renders unlinked metadata, popularity fallback, and custom no-image text", () => {
    render(
      <NewsFeedItem
        id="deal-2"
        title="Plain Deal"
        image={null}
        noImageLabel="Sin imagen"
        siteName="Local Store"
        itemName="Widget"
        popularityLabel="54 views"
      />,
    );

    expect(screen.getByText("Sin imagen")).toBeInTheDocument();
    expect(screen.getByText("Local Store")).toBeInTheDocument();
    expect(screen.getByText("Widget")).toBeInTheDocument();
    expect(screen.getByText("54 views")).toBeInTheDocument();
  });

  it("renders compact vertical cards in grid layout with right-aligned price/tags and no rating or item clutter", () => {
    const { container, rerender } = render(
      <NewsFeedItem
        id="grid-1"
        title="Grid Deal Card"
        image="https://cdn.example.com/grid.png"
        createdLabel="Today"
        siteName="Target"
        siteId="site-t"
        itemName="Headphones"
        itemId="item-h"
        averageRating={4.2}
        ratingCount={8}
        price="$129"
        priceLowBadges={<span>90-day low</span>}
        formalPrice="$199"
        savingsPercent={35}
        shippingLabel="Shipping $5"
        bulkQuantityLabel="Min 2"
        expired
        ymmv
        layout="grid"
      >
        <span>Military</span>
      </NewsFeedItem>,
    );

    expect(screen.getByRole("article")).toHaveClass(
      "flex-col",
      "opacity-80",
      "border-dashed",
      "bg-slate-200/75",
    );
    const overlayLink = screen.getByRole("link", { name: "Open Grid Deal Card" });
    expect(overlayLink).toHaveAttribute("href", "/news-detail/grid-1");
    expect(overlayLink).toHaveAttribute("title", "Expired");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Expired");
    expect(screen.getByText("-35%")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { name: "Grid Deal Card" });
    expect(heading).toHaveClass("line-through");
    const priceRow = container.querySelector("[data-grid-price-row]");
    const tagsRow = container.querySelector("[data-grid-tags-row]");
    const priceNode = screen.getByText("$129");
    const timeNode = screen.getByText("Today");
    expect(heading.compareDocumentPosition(priceNode) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(tagsRow!.compareDocumentPosition(priceRow!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(priceRow!.compareDocumentPosition(timeNode) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(priceRow).toHaveClass("justify-end");
    expect(priceRow).not.toHaveTextContent("Expired");
    expect(priceRow).not.toHaveTextContent("YMMV");
    expect(tagsRow).toHaveClass("flex-nowrap", "justify-end");
    expect(tagsRow).toContainElement(screen.getByText("YMMV"));
    expect(tagsRow).toContainElement(screen.getByText("90-day low"));
    expect(tagsRow).toContainElement(screen.getByText("Military"));
    expect(screen.getByText("$199")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Target" })).toHaveAttribute(
      "href",
      "/site-detail/site-t",
    );
    expect(timeNode).toBeInTheDocument();
    expect(screen.queryByText("4.20 (8)")).not.toBeInTheDocument();
    expect(screen.queryByText("Headphones")).not.toBeInTheDocument();
    expect(screen.queryByText("Shipping $5")).not.toBeInTheDocument();
    expect(screen.queryByText("Min 2")).not.toBeInTheDocument();

    rerender(
      <NewsFeedItem
        id="grid-2"
        title="Minimal Grid Deal"
        image={null}
        siteName="Local Market"
        createdLabel="Yesterday"
        layout="grid"
      />,
    );

    expect(screen.getByRole("article")).toHaveClass("flex-col");
    expect(screen.getByRole("article")).not.toHaveClass("opacity-80");
    expect(screen.getByRole("heading", { name: "Minimal Grid Deal" })).toBeInTheDocument();
    expect(screen.getByText("Local Market")).toBeInTheDocument();
    expect(screen.getByText("Yesterday")).toBeInTheDocument();

    rerender(
      <NewsFeedItem
        id="disc-1"
        title="General Shopping Discussion"
        image={null}
        isDiscussion
        discussionLabel="Discussion"
        layout="grid"
      />,
    );
    expect(screen.getByText("Discussion")).toBeInTheDocument();

    rerender(
      <NewsFeedItem
        id="disc-2"
        title="List Discussion"
        image={null}
        isDiscussion
        discussionLabel="Discussion"
        layout="list"
      />,
    );
    expect(screen.getByText("Discussion")).toBeInTheDocument();
  });
});

describe("NewsFeedPagination", () => {
  it("renders page indicator with optional total pages and navigation links", () => {
    const { rerender } = render(
      <NewsFeedPagination
        currentPage={2}
        totalPages={5}
        previousHref="/news?page=1"
        nextHref="/news?page=3"
      />,
    );

    expect(screen.getByText("Page 2 of 5")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Previous" })).toHaveAttribute(
      "href",
      "/news?page=1",
    );
    expect(screen.getByRole("link", { name: "Next" })).toHaveAttribute(
      "href",
      "/news?page=3",
    );

    rerender(
      <NewsFeedPagination
        currentPage={1}
        totalPages={null}
        previousHref={null}
        nextHref={null}
      />,
    );

    expect(screen.getByText("Page 1")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Previous" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Next" })).not.toBeInTheDocument();
  });
});
