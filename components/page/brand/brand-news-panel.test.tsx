import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { BrandNewsPanel } from "./brand-news-panel";

describe("BrandNewsPanel", () => {
  it("links news, items, and sellers, renders summary metrics, and filters by seller", () => {
    render(
      <BrandNewsPanel
        items={[
          {
            pkey: "news 1",
            title: "iPhone deal",
            price: "499.99",
            formal_price: 599.99,
            Item: { pkey: "item 1", name: "iPhone" },
            Site: { pkey: "site 1", name: "Example Store" },
          },
          {
            pkey: "news 2",
            title: "MacBook deal",
            price: 999,
            Item: { pkey: "item 2", name: "MacBook" },
            Site: { pkey: "site 2", name: "MegaMart" },
          },
        ]}
      />,
    );

    expect(screen.getByText("Recent Deals")).toBeInTheDocument();
    expect(screen.getByText("Lowest Price")).toBeInTheDocument();
    const table = within(screen.getByRole("table", { name: "Related News" }));
    expect(table.getAllByRole("columnheader").map((header) => header.textContent))
      .toEqual(["Title", "Item", "Seller", "Price"]);
    expect(table.getByRole("link", { name: "iPhone deal" })).toHaveAttribute("href", "/news-detail/news%201");
    expect(table.getByRole("link", { name: "iPhone" })).toHaveAttribute("href", "/item-detail/item%201");
    expect(table.getByRole("link", { name: "Example Store" })).toHaveAttribute("href", "/site-detail/site%201");
    expect(table.getByText("$499.99")).toBeInTheDocument();
    expect(table.getByText("-17%")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "MegaMart (1)" }));
    expect(screen.getByRole("link", { name: "MacBook deal" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "iPhone deal" })).not.toBeInTheDocument();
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
