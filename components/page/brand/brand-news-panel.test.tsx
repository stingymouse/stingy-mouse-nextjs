import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandNewsPanel } from "./brand-news-panel";

describe("BrandNewsPanel", () => {
  it("links news, items, and sellers and formats the price", () => {
    render(
      <BrandNewsPanel
        items={[
          {
            pkey: "news 1",
            title: "iPhone deal",
            price: "499.99",
            Item: { pkey: "item 1", name: "iPhone" },
            Site: { pkey: "site 1", name: "Example Store" },
          },
        ]}
      />,
    );

    const table = within(screen.getByRole("table", { name: "Related News" }));
    expect(table.getAllByRole("columnheader").map((header) => header.textContent))
      .toEqual(["Title", "Item", "Seller", "Price"]);
    expect(table.getByRole("link", { name: "iPhone deal" })).toHaveAttribute("href", "/news-detail/news%201");
    expect(table.getByRole("link", { name: "iPhone" })).toHaveAttribute("href", "/item-detail/item%201");
    expect(table.getByRole("link", { name: "Example Store" })).toHaveAttribute("href", "/site-detail/site%201");
    expect(table.getByRole("cell", { name: "$499.99" })).toBeInTheDocument();
  });

  it("shows incomplete records without inventing links or prices", () => {
    render(
      <BrandNewsPanel
        items={[
          { title: "Unlinked story", Site: { name: "Example Store" }, price: " " },
          { pkey: "story-2", title: "Freebie", price: 0 },
        ]}
      />,
    );

    const row = within(screen.getByRole("row", { name: /Unlinked story/ }));
    expect(row.queryByRole("link")).not.toBeInTheDocument();
    expect(row.getAllByRole("cell").map((cell) => cell.textContent))
      .toEqual(["Unlinked story", "—", "Example Store", "—"]);
    expect(screen.getByRole("cell", { name: "$0" })).toBeInTheDocument();
  });

  it("shows an empty state when recent brand news is unavailable", () => {
    render(<BrandNewsPanel items={[]} />);

    expect(screen.getByText("No recent news is available for this brand.")).toBeInTheDocument();
  });
});
