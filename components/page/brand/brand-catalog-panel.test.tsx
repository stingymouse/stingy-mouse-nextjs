import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("./brand-detail-data", () => ({
  getBrandCatalogData: vi.fn(),
}));

import { getBrandCatalogData } from "./brand-detail-data";
import { BrandCatalogPanel } from "./brand-catalog-panel";

describe("BrandCatalogPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads catalog items, filters locally, switches between grid and table, and paginates", async () => {
    vi.mocked(getBrandCatalogData)
      .mockResolvedValueOnce({
        items: [
          {
            pkey: "item-1",
            name: "MacBook Pro 16",
            year: 2026,
            Item_family: { name: "MacBook" },
            rating: { _avg: { rating: 9.2 } },
          },
          {
            pkey: "item-2",
            name: "iPhone 17",
            year: 2025,
            Item_family: { name: "iPhone" },
          },
        ],
        totalCount: 60,
        sort: "year",
      })
      .mockResolvedValueOnce({
        items: [{ pkey: "item-3", name: "iPad Air", year: 2024 }],
        totalCount: 60,
        sort: "year",
      });

    render(<BrandCatalogPanel entityId="brand-1" initialCatalog={null} />);

    expect(
      screen.getByText("No product families are available for this brand yet."),
    ).toBeInTheDocument();
    expect(await screen.findByText("60 items")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /MacBook Pro 16/ })).toHaveAttribute(
      "href",
      "/item-detail/item-1",
    );

    fireEvent.click(screen.getByRole("button", { name: "Table view" }));
    expect(screen.getByRole("table")).toBeInTheDocument();
    expect(screen.getByText("4.60 / 5")).toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Filter catalog items" }), {
      target: { value: "iphone" },
    });
    expect(screen.getByRole("link", { name: "iPhone 17" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "MacBook Pro 16" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("textbox", { name: "Filter catalog items" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));

    await waitFor(() => {
      expect(getBrandCatalogData).toHaveBeenCalledWith("brand-1", 2, "year");
      expect(screen.getByRole("link", { name: "iPad Air" })).toBeInTheDocument();
    });
  });

  it("shows product families sidebar and selected family items without fetching full catalog", () => {
    render(
      <BrandCatalogPanel
        entityId="brand-1"
        families={[
          { pkey: "fam-1", name: "MacBook" },
          { pkey: "fam-2", name: "iPhone", description: "Flagship smartphone lineup." },
        ]}
        selectedFamilyId="fam-2"
        selectedYear="2025"
        familyItems={[
          { pkey: "item-2025", name: "iPhone 17", year: 2025 },
          { pkey: "item-unknown", name: "iPhone Classic" },
        ]}
        initialCatalog={null}
      />,
    );

    const familyRegion = within(screen.getByRole("region", { name: "Product families" }));
    expect(familyRegion.getByRole("link", { name: /Full Catalog/ })).toHaveAttribute(
      "href",
      "/brand-detail/brand-1/catalog",
    );
    expect(screen.getByRole("heading", { level: 2, name: /Items in iPhone/ })).toBeInTheDocument();
    expect(screen.getByText("Flagship smartphone lineup.")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /iPhone 17/ })).toHaveAttribute(
      "href",
      "/item-detail/item-2025",
    );
    expect(getBrandCatalogData).not.toHaveBeenCalled();
  });
});
