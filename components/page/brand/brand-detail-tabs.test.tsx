import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { BrandDetailTabs } from "./brand-detail-tabs";

vi.mock("next/navigation", () => ({
  usePathname: () => window.location.pathname,
}));

const basePath = "/brand-detail/brand%20one";
const familyPath = `${basePath}/family/family%20one/2024`;

function tabs(
  generalHref = basePath,
  activeTab: "general" | "catalog" | "analytics" | "news" = "general",
) {
  return (
    <BrandDetailTabs
      entityId="brand one"
      activeTab={activeTab}
      generalHref={generalHref}
      catalogPanel={<h2>Brand catalog</h2>}
      analyticsPanel={<h2>Brand analytics</h2>}
      newsPanel={<h2>Recent brand deals</h2>}
    >
      <h2>Product families</h2>
      <input aria-label="Search families" />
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
    const { rerender } = render(tabs(familyPath));
    const tabList = screen.getByRole("tablist");
    expect(within(tabList).getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "General",
      "Catalog",
      "Analytics",
      "Related News",
    ]);

    const general = within(tabList).getByRole("tab", { name: "General", selected: true });
    const catalog = within(tabList).getByRole("tab", { name: "Catalog" });
    const generalPanel = screen.getByRole("tabpanel", { name: "General" });
    expect(general).toHaveAttribute("aria-controls", generalPanel.id);
    expect(within(generalPanel).getByRole("heading", { name: "Product families" })).toBeVisible();

    const familySearch = within(generalPanel).getByRole("textbox", { name: "Search families" });
    fireEvent.change(familySearch, { target: { value: "headphones" } });
    act(() => general.focus());
    fireEvent.keyDown(general, { key: "ArrowRight", code: "ArrowRight" });
    expect(catalog).toHaveFocus();
    fireEvent.keyDown(catalog, { key: "Enter", code: "Enter" });
    expect(window.location.pathname + window.location.search).toBe(
      `${basePath}/catalog?campaign=feed`,
    );
    expect(window.location.hash).toBe("");
    rerender(tabs(familyPath));
    expect(screen.getByRole("tabpanel", { name: /Catalog$/ })).toHaveTextContent("Brand catalog");

    fireEvent.click(within(tabList).getByRole("tab", { name: "Related News" }));
    expect(window.location.pathname + window.location.search).toBe(
      `${basePath}/news?campaign=feed`,
    );
    rerender(tabs(familyPath));
    expect(screen.getByRole("tabpanel", { name: /Related News$/ })).toHaveTextContent(
      "Recent brand deals",
    );

    window.history.back();
    await waitFor(() => expect(window.location.pathname).toBe(`${basePath}/catalog`));
    rerender(tabs(familyPath));
    expect(screen.getByRole("tab", { name: /Catalog$/, selected: true })).toBe(catalog);

    fireEvent.click(general);
    expect(window.location.pathname + window.location.search).toBe(
      `${familyPath}?campaign=feed`,
    );
    rerender(tabs(familyPath));
    expect(screen.getByRole("tabpanel", { name: /General$/ })).toBe(generalPanel);
    await waitFor(() => expect(familySearch).toBeVisible());
    expect(familySearch).toHaveValue("headphones");
  });

  it.each([
    ["/catalog", "Catalog"],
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
    render(tabs(basePath, "news"));

    expect(
      screen.getByRole("tab", { name: "Related News", selected: true }),
    ).toBeInTheDocument();
  });
});
