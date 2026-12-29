import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { push, useAuthMock } = vi.hoisted(() => ({
  push: vi.fn(),
  useAuthMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push }),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
  useAuthOrGuest: () => useAuthMock(),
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
    useAuthMock.mockReturnValue({
      user: { uid: "member-1" },
      profile: { pkey: "member-1", Permission: { type: "default" } },
      loading: false,
    });
  });

  it("lets guests view site-scoped categories and items while hiding the global categories link", () => {
    useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });

    render(
      <SiteCategorySection
        entityId="site-1"
        categories={categories}
        selectedCategory={categories[1]}
        selectedItems={[{ pkey: "item-1", name: "MacBook Pro" }]}
        popularNews={[{ pkey: "pop-1", title: "OLED TV Steal", count: 520 }]}
        recentNews={[{ pkey: "rec-1", title: "Coffee Grinder Sale", price: 129 }]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Categories" })).toBeInTheDocument();
    expect(screen.getByRole("tree")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "MacBook Pro" })).toBeInTheDocument();
    expect(
      screen.queryByRole("link", { name: /View all items across all sites/ }),
    ).not.toBeInTheDocument();
  });

  it("filters the tree by category name, highlights matches, and lets users switch sort, type, and view for store deals", () => {
    window.localStorage.clear();
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={categories}
        selectedCategory={null}
        selectedItems={[]}
        popularNews={[
          {
            pkey: "pop-1",
            title: "OLED TV Steal",
            price: 899,
            created_at: new Date().toISOString(),
            count: 520,
            rating: { _avg: { rating: 9.2 } },
          },
          { pkey: "pop-disc", title: "Return Policy Chat", is_discussion: true },
        ]}
        recentNews={[
          {
            pkey: "rec-1",
            title: "Coffee Grinder Sale",
            price: 129,
            formal_price: 199,
            created_at: new Date().toISOString(),
          },
        ]}
      />,
    );

    expect(screen.getByRole("heading", { name: "Categories" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Popular Deals" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /OLED TV Steal/ })).toHaveAttribute(
      "href",
      "/news-detail/pop-1",
    );
    expect(screen.getByText("$899")).toBeInTheDocument();
    expect(screen.getByText("today")).toBeInTheDocument();
    expect(screen.queryByText(/520 views/i)).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Most viewed/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Browse all deals/i })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Recent Store Deals" })).not.toBeInTheDocument();

    // Switch View to List
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("link", { name: /OLED TV Steal/ })).toBeInTheDocument();

    // Switch Sort to Newest First (Recent Store Deals)
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort" }));
    fireEvent.click(screen.getByText("Newest First"));
    expect(screen.getByRole("heading", { name: "Recent Store Deals" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Coffee Grinder Sale/ })).toHaveAttribute(
      "href",
      "/news-detail/rec-1",
    );

    // Switch back to Popular and filter Type to Discussion only
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Sort" }));
    fireEvent.click(screen.getByText("Most Popular"));
    fireEvent.mouseDown(screen.getByRole("combobox", { name: "Type" }));
    fireEvent.click(screen.getByText("Discussion only"));
    expect(screen.getByRole("link", { name: /Return Policy Chat/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /OLED TV Steal/ })).not.toBeInTheDocument();

    const search = screen.getByRole("textbox", { name: "Search categories" });
    fireEvent.change(search, { target: { value: " LAPTOP " } });

    const tree = within(screen.getByRole("tree"));
    expect(tree.getByText("Computers")).toBeInTheDocument();
    expect(tree.queryByText("Appliances")).not.toBeInTheDocument();

    fireEvent.click(tree.getByText("Laptop"));
    expect(push).toHaveBeenCalledExactlyOnceWith(
      "/site-detail/site-1?cid=cat-2",
      { scroll: false },
    );

    fireEvent.change(search, { target: { value: "unmatched" } });
    expect(screen.getByRole("status")).toHaveTextContent("No categories match your search.");

    fireEvent.change(search, { target: { value: "" } });
    expect(screen.getByRole("tree")).toHaveTextContent("Appliances");
  });

  it("opens the selected category's branch and filters linked items when many exist", () => {
    render(
      <SiteCategorySection
        entityId="site-1"
        categories={categories}
        selectedCategory={categories[1]}
        selectedItems={[
          { pkey: "item-1", name: "MacBook Pro" },
          { pkey: "item-2", name: "ThinkPad X1" },
          { pkey: "item-3", name: "Dell XPS" },
          { pkey: "item-4", name: "Surface Laptop" },
        ]}
      />,
    );

    expect(within(screen.getByRole("tree")).getByText("Laptops")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Items in Laptops/ })).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /View all items across all sites/ }),
    ).toHaveAttribute("href", "/item-categories?cid=cat-2");
    expect(screen.getByRole("link", { name: "MacBook Pro" })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );

    fireEvent.change(screen.getByRole("textbox", { name: "Filter items in category" }), {
      target: { value: "thinkpad" },
    });
    expect(screen.getByRole("link", { name: "ThinkPad X1" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "MacBook Pro" })).not.toBeInTheDocument();
  });

  it("shows empty category message when the store has no categories", () => {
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
  });
});
