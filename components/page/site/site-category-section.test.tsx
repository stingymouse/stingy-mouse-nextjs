import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

import { SiteCategorySection } from "./site-category-section";

const categories = [
  { pkey: "cat-1", name: "Computers" },
  { pkey: "cat-2", name: "Laptops", parent_pkey: "cat-1" },
  { pkey: "cat-3", name: "Appliances" },
];

describe("SiteCategorySection", () => {
  beforeEach(() => {
    push.mockClear();
  });

  it("filters the tree by category name and keeps ancestors of matching categories", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={categories}
        selectedCategory={null}
        selectedItems={[]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Categories" })).toBeInTheDocument();
    const search = screen.getByRole("textbox", { name: "Search categories" });
    fireEvent.change(search, { target: { value: " LAPTOP " } });

    const tree = within(screen.getByRole("tree"));
    expect(tree.getByText("Computers")).toBeInTheDocument();
    expect(tree.queryByText("Appliances")).not.toBeInTheDocument();

    fireEvent.click(tree.getByText("Laptops"));
    expect(push).toHaveBeenCalledExactlyOnceWith(
      "/site-detail/site-1?cid=cat-2",
      { scroll: false },
    );

    fireEvent.change(search, { target: { value: "unmatched" } });
    expect(screen.getByRole("status")).toHaveTextContent("No categories match your search.");

    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByRole("tree")).toHaveTextContent("Appliances");
  });

  it("opens the selected category's branch and shows the linked items in the same section", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={categories}
        selectedCategory={categories[1]}
        selectedItems={[{ pkey: "item-1", name: "MacBook Pro" }]}
      />,
    );

    expect(within(screen.getByRole("tree")).getByText("Laptops")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Items in Laptops" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "MacBook Pro" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );
  });

  it("shows one message when the store has no categories", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={[]}
        selectedCategory={null}
        selectedItems={[]}
      />,
    );

    expect(screen.getByText("No categories are available for this site yet.")).toBeInTheDocument();
    expect(screen.queryByRole("tree")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3 })).not.toBeInTheDocument();
  });
});
