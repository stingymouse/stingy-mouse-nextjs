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

import { SiteCategorySection } from "./site-category-section";

describe("SiteCategorySection", () => {
  it("renders category navigation and selected item cards", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={[
          { pkey: "cat-1", name: "Computers" },
          { pkey: "cat-2", name: "Laptops", parent_pkey: "cat-1" },
        ]}
        selectedCategory={{ pkey: "cat-1", name: "Computers" }}
        selectedItems={[{ pkey: "item-1", name: "MacBook Pro" }]}
      />,
    );

    expect(screen.getByRole("link", { name: "All categories" })).toHaveAttribute(
      "href",
      "/site-detail/site-1/categories",
    );
    expect(screen.getByRole("link", { name: "Computers" })).toHaveAttribute(
      "href",
      "/site-detail/site-1/categories?cid=cat-1",
    );
    expect(screen.getByRole("link", { name: /MacBook Pro/ })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
  });

  it("shows the empty-state prompt when no category is selected", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={[]}
        selectedCategory={null}
        selectedItems={[]}
      />,
    );

    expect(screen.getByText("No categories are available for this site yet.")).toBeInTheDocument();
    expect(screen.getByText("Pick a category to inspect the linked products.")).toBeInTheDocument();
  });
});
