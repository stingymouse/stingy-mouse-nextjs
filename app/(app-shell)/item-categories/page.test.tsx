import React from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import ItemCategoriesPage, { metadata } from "./page";

vi.mock("@/components/page/taxonomy/taxonomy-manager", () => ({
  TaxonomyManager: ({ kind }: { kind: string }) => (
    <div data-testid="taxonomy-manager">{kind}</div>
  ),
}));

describe("item-categories route", () => {
  it("exposes page metadata", () => {
    expect(metadata).toBeTruthy();
  });

  it("renders the category taxonomy manager", () => {
    render(<ItemCategoriesPage />);

    expect(screen.getByTestId("taxonomy-manager").textContent).toBe("category");
  });
});