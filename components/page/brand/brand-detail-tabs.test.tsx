import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrandDetailTabs } from "./brand-detail-tabs";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
}));

const basePath = "/brand-detail/brand%20one";
const familyPath = `${basePath}/family/family%20one/2024`;

function tabs(
  catalogHref = `${basePath}/catalog`,
  activeTab: "general" | "catalog" | "analytics" | "news" = "general",
) {
  return (
    <BrandDetailTabs
      entityId="brand one"
      activeTab={activeTab}
      catalogHref={catalogHref}
      catalogPanel={
        <>
          <h2>Product families</h2>
          <input aria-label="Search families" />
        </>
      }
      analyticsPanel={<h2>Brand analytics</h2>}
      newsPanel={<h2>Recent brand deals</h2>}
    >
      <h2>Popular items</h2>
    </BrandDetailTabs>
  );
}

describe("BrandDetailTabs", () => {
  beforeEach(() => {
    window.history.replaceState(null, "", `${familyPath}?campaign=feed#products`);
  });

  afterEach(() => {
    window.history.replaceState(null, "", "/");
  });

  it("keeps the panels mounted while keyboard and click navigation update history", async () => {
    const { rerender } = render(tabs(familyPath, "catalog"));
    const tabList = screen.getByRole("tablist");
    expect(within(tabList).getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Catalog",
      "Analytics",
      "Related News",
    ]);

    const general = within(tabList).getByRole("tab", { name: "General" });
    const catalog = within(tabList).getByRole("tab", { name: "Catalog", selected: true });
    const catalogPanel = screen.getByRole("tabpanel", { name: "Catalog" });
    expect(catalog).toHaveAttribute("aria-controls", catalogPanel.id);
    expect(within(catalogPanel).getByRole("heading", { name: "Product families" })).toBeVisible();

    const familySearch = within(catalogPanel).getByRole("textbox", { name: "Search families" });
    fireEvent.change(familySearch, { target: { value: "headphones" } });
    act(() => catalog.focus());
    fireEvent.keyDown(catalog, { key: "ArrowLeft", code: "ArrowLeft" });
    expect(general).toHaveFocus();
    fireEvent.keyDown(general, { key: "Enter", code: "Enter" });
    expect(window.location.pathname + window.location.search).toBe(
      `${basePath}?campaign=feed`,
    );
    expect(window.location.hash).toBe("");
    rerender(tabs(familyPath, "catalog"));
    expect(screen.getByRole("tabpanel", { name: /General$/ })).toHaveTextContent("Popular items");

    fireEvent.click(within(tabList).getByRole("tab", { name: "Related News" }));
    expect(window.location.pathname + window.location.search).toBe(
      `${basePath}/news?campaign=feed`,
    );
    rerender(tabs(familyPath, "catalog"));
    expect(screen.getByRole("tabpanel", { name: /Related News$/ })).toHaveTextContent(
      "Recent brand deals",
    );

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe(basePath));
    rerender(tabs(familyPath, "catalog"));
    expect(screen.getByRole("tab", { name: /General$/, selected: true })).toBe(general);

    fireEvent.click(catalog);
    expect(window.location.pathname + window.location.search).toBe(
      `${familyPath}?campaign=feed`,
    );
    rerender(tabs(familyPath, "catalog"));
    expect(screen.getByRole("tabpanel", { name: /Catalog$/ })).toBe(catalogPanel);
    await waitFor(() => expect(familySearch).toBeVisible());
    expect(familySearch).toHaveValue("headphones");
  });

  it.each([
    ["/catalog", "Catalog"],
    ["/family/family%20one", "Catalog"],
    ["/analytics", "Analytics"],
    ["/analystics/", "Analytics"],
    ["/news", "Related News"],
    ["/discussion", "General"],
    ["", "General"],
  ])("selects the linked tab for %s", (suffix, name) => {
    window.history.replaceState(null, "", `${basePath}${suffix}`);
    render(tabs());

    expect(screen.getByRole("tab", { name, selected: true })).toBeInTheDocument();
  });

  it("keeps the server's selected tab when the pathname belongs to a different brand", () => {
    window.history.replaceState(null, "", "/brand-detail/brand%20one-other/analytics");
    render(tabs(`${basePath}/catalog`, "news"));

    expect(
      screen.getByRole("tab", { name: "Related News", selected: true }),
    ).toBeInTheDocument();
  });
});
