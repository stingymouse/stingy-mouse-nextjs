import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { pushMock } = vi.hoisted(() => ({ pushMock: vi.fn() }));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock }),
}));

import { BrandFamilyTree } from "./brand-family-tree";

const families = [
  {
    id: "family-1",
    title: "MacBook",
    children: [
      { id: "family-2", title: "MacBook Air", children: [] },
      { id: "family-3", title: "MacBook Pro", children: [] },
    ],
  },
  { id: "family-4", title: "iPhone", children: [] },
];

describe("BrandFamilyTree", () => {
  beforeEach(() => {
    pushMock.mockClear();
  });

  it("navigates to the catalog when the selected family is clicked again", () => {
    render(
      <BrandFamilyTree entityId="brand-1" selectedFamilyId="family-1" families={families} />,
    );

    fireEvent.click(within(screen.getByRole("tree")).getByText("MacBook"));

    expect(pushMock).toHaveBeenCalledExactlyOnceWith("/brand-detail/brand-1/catalog", {
      scroll: false,
    });
  });

  it("keeps matching descendants and their ancestors when filtering, and selects the result", () => {
    render(<BrandFamilyTree entityId="brand-1" families={families} />);

    const search = screen.getByRole("textbox", { name: "Search product family" });
    fireEvent.change(search, { target: { value: " AIR " } });

    const tree = within(screen.getByRole("tree"));
    expect(tree.getByRole("treeitem", { name: /MacBook$/ })).toBeInTheDocument();
    expect(tree.queryByText("MacBook Pro")).not.toBeInTheDocument();
    expect(tree.queryByText("iPhone")).not.toBeInTheDocument();

    fireEvent.click(tree.getByText("Air"));
    expect(pushMock).toHaveBeenCalledExactlyOnceWith(
      "/brand-detail/brand-1/family/family-2",
      { scroll: false },
    );

    fireEvent.change(search, { target: { value: "camera" } });
    expect(screen.getByRole("status")).toHaveTextContent("No matches.");
    fireEvent.change(search, { target: { value: "" } });
    expect(within(screen.getByRole("tree")).getByText("iPhone")).toBeInTheDocument();
  });

  it("opens a nested family using the tree keyboard controls", () => {
    render(<BrandFamilyTree entityId="brand-1" families={families} />);

    const tree = screen.getByRole("tree");
    fireEvent.keyDown(tree, { key: "Home" });
    fireEvent.keyDown(tree, { key: "ArrowRight" });
    fireEvent.keyDown(tree, { key: "ArrowDown" });
    fireEvent.keyDown(tree, { key: "Enter" });

    expect(pushMock).toHaveBeenCalledExactlyOnceWith(
      "/brand-detail/brand-1/family/family-2",
      { scroll: false },
    );
  });
});
