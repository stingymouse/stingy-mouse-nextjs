import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { routerPushMock, getSearchBrandResultsMock, getSearchSiteResultsMock } =
  vi.hoisted(() => ({
    routerPushMock: vi.fn(),
    getSearchBrandResultsMock: vi.fn(),
    getSearchSiteResultsMock: vi.fn(),
  }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPushMock }),
}));

vi.mock("@/lib/stingy-mouse-api", () => ({
  getSearchBrandResults: (...args: unknown[]) =>
    getSearchBrandResultsMock(...args),
  getSearchSiteResults: (...args: unknown[]) =>
    getSearchSiteResultsMock(...args),
  resolveEntityId: (record: Record<string, unknown>, fallback = "") =>
    typeof record.pkey === "string" ? record.pkey : fallback,
  resolveEntityTitle: (record: Record<string, unknown>, fallback = "") =>
    typeof record.name === "string" ? record.name : fallback,
}));

import { EntityCatalogListControls } from "./entity-catalog-list-controls";

describe("EntityCatalogListControls", () => {
  beforeEach(() => {
    routerPushMock.mockReset();
    getSearchBrandResultsMock.mockReset();
    getSearchSiteResultsMock.mockReset();
  });

  it("searches brands, jumps to brand detail on select, filters on Enter, and clears", async () => {
    getSearchBrandResultsMock.mockResolvedValue({
      items: [{ pkey: "brand-apple", name: "Apple" }],
      totalCount: 1,
      page: 1,
    });

    render(
      <EntityCatalogListControls
        kind="brand"
        sortOptions={[
          { label: "Newest", href: "/brand-list/page/1/sort/created_at", active: true },
          { label: "Rating", href: "/brand-list/page/1/sort/rating", active: false },
        ]}
        groupLabel="Sort"
        baseHref="/brand-list/page/1/sort/created_at"
        currentQuery="App"
        searchLabel="Brand Search"
        searchPlaceholder="Type 3+ letters to search brands"
        searchHint="Enter at least 3 characters."
        searchLoadingText="Searching brands…"
        searchEmptyText="No matching brands found."
        searchClearLabel="Clear"
      />,
    );

    await waitFor(() => {
      expect(getSearchBrandResultsMock).toHaveBeenCalledWith("App", 1);
    });

    const input = screen.getByPlaceholderText("Type 3+ letters to search brands");
    fireEvent.mouseDown(input);
    const options = await screen.findAllByText("Apple");
    fireEvent.click(options[options.length - 1]);
    expect(routerPushMock).toHaveBeenCalledWith("/brand-detail/brand-apple");

    fireEvent.change(input, { target: { value: "Sony" } });
    fireEvent.keyDown(input, { key: "Enter", code: "Enter", keyCode: 13 });
    expect(routerPushMock).toHaveBeenLastCalledWith(
      "/brand-list/page/1/sort/created_at?q=Sony",
      { scroll: false },
    );

    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(routerPushMock).toHaveBeenLastCalledWith(
      "/brand-list/page/1/sort/created_at",
      { scroll: false },
    );
  });

  it("searches sites and jumps to site detail on select", async () => {
    getSearchSiteResultsMock.mockResolvedValue({
      items: [{ pkey: "site-costco", name: "Costco" }],
      totalCount: 1,
      page: 1,
    });

    render(
      <EntityCatalogListControls
        kind="site"
        sortOptions={[
          { label: "Newest", href: "/site-list/page/1/sort/created_at", active: true },
        ]}
        groupLabel="Sort"
        baseHref="/site-list/page/1/sort/created_at"
        searchLabel="Site Search"
        searchPlaceholder="Type 3+ letters to search sites"
        searchHint="Enter at least 3 characters."
        searchLoadingText="Searching sites…"
        searchEmptyText="No matching sites found."
        searchClearLabel="Clear"
      />,
    );

    const input = screen.getByPlaceholderText("Type 3+ letters to search sites");
    fireEvent.change(input, { target: { value: "Cos" } });

    await waitFor(() => {
      expect(getSearchSiteResultsMock).toHaveBeenCalledWith("Cos", 1);
    });

    const options = await screen.findAllByText("Costco");
    fireEvent.click(options[options.length - 1]);
    expect(routerPushMock).toHaveBeenCalledWith("/site-detail/site-costco");
  });
});
