import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaxonomyManager } from "./taxonomy-manager";

const {
  useAuthMock,
  getFamiliesMock,
  getCategoriesMock,
  getEntityListMock,
  createFamilyMock,
  deleteCategoryMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  getFamiliesMock: vi.fn(),
  getCategoriesMock: vi.fn(),
  getEntityListMock: vi.fn(),
  createFamilyMock: vi.fn(),
  deleteCategoryMock: vi.fn(),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

// antd's static message API spins up its own React root asynchronously; when a
// test finishes right after a mutation, that root's work can land after jsdom
// teardown (ReferenceError: window is not defined in CI coverage runs).
vi.mock("antd", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    ...actual,
    message: { ...actual.message, success: vi.fn(), error: vi.fn() },
  };
});

vi.mock("@/lib/stingy-mouse-api", () => ({
  getFamilies: (...args: unknown[]) => getFamiliesMock(...args),
  getTaxonomyCategories: (...args: unknown[]) => getCategoriesMock(...args),
  getEntityList: (...args: unknown[]) => getEntityListMock(...args),
}));

vi.mock("@/lib/taxonomy-api", () => ({
  createFamily: (...args: unknown[]) => createFamilyMock(...args),
  updateFamily: vi.fn(),
  deleteFamily: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: (...args: unknown[]) => deleteCategoryMock(...args),
}));

const FAMILY_RECORDS = [
  { pkey: "f1", name: "Laptops", brand: "b1" },
  { pkey: "f2", name: "Ultrabooks", brand: "b1", parent_pkey: "f1" },
];

function mockGuestSession() {
  useAuthMock.mockReturnValue({ user: null, profile: null });
}

function mockModeratorSession() {
  useAuthMock.mockReturnValue({
    user: { uid: "u1" },
    profile: { pkey: "u1", Permission: { type: "moderator" } },
  });
}

describe("TaxonomyManager (families)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getFamiliesMock.mockResolvedValue(FAMILY_RECORDS);
    getEntityListMock.mockResolvedValue({
      items: [{ pkey: "b1", name: "Sony" }],
      totalCount: 1,
    });
  });

  it("shows the brand-grouped tree to guests without any management controls", async () => {
    mockGuestSession();
    render(<TaxonomyManager kind="family" />);

    expect(await screen.findByText("Sony")).toBeTruthy();
    expect(screen.getByText("Laptops")).toBeTruthy();
    expect(screen.getByText("Ultrabooks")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New family" })).toBeNull();
    expect(screen.getByText("Select a node to see details.")).toBeTruthy();
  });

  it("selecting a node shows details but no actions for guests", async () => {
    mockGuestSession();
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Laptops"));

    await waitFor(() => {
      expect(screen.queryByText("Manage the brand")).toBeNull();
    });
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add sub-family" })).toBeNull();
  });

  it("shows creation controls to moderators and opens the editor", async () => {
    mockModeratorSession();
    createFamilyMock.mockResolvedValue({ pkey: "f3" });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));

    expect(await screen.findByText("New family", { selector: ".ant-modal-title" })).toBeTruthy();
    fireEvent.change(screen.getByPlaceholderText("Name"), {
      target: { value: "Cameras" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createFamilyMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Cameras", brand: "b1" }),
      );
    });
  });

  it("narrows the tree by name search, keeping ancestors of matches", async () => {
    getFamiliesMock.mockResolvedValue([
      ...FAMILY_RECORDS,
      { pkey: "f3", name: "Phones", brand: "b1" },
    ]);
    mockGuestSession();
    render(<TaxonomyManager kind="family" />);

    fireEvent.change(await screen.findByPlaceholderText("Search families"), {
      target: { value: "ultra" },
    });

    await waitFor(() => {
      // "Ultrabooks" matches; "Laptops" survives as its ancestor; "Phones" drops.
      expect(screen.getByText("Ultrabooks")).toBeTruthy();
      expect(screen.getByText("Laptops")).toBeTruthy();
      expect(screen.queryByText("Phones")).toBeNull();
    });
  });
});

describe("TaxonomyManager (categories)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getCategoriesMock.mockResolvedValue([
      { pkey: "c1", name: "Audio", items: ["i1"] },
      { pkey: "c2", name: "Headphones", parent_pkey: "c1", items: [] },
    ]);
  });

  it("renders the category tree with item counts and hides actions from guests", async () => {
    mockGuestSession();
    render(<TaxonomyManager kind="category" />);

    expect(await screen.findByText("Audio")).toBeTruthy();
    expect(screen.getByText("(1)")).toBeTruthy();
    expect(screen.getByText("Headphones")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New category" })).toBeNull();
  });

  it("offers deletion to moderators on the selected node", async () => {
    mockModeratorSession();
    deleteCategoryMock.mockResolvedValue({ deleted: true });
    render(<TaxonomyManager kind="category" />);

    fireEvent.click(await screen.findByText("Headphones"));

    const deleteButton = await screen.findByRole("button", { name: "Delete" });
    expect(deleteButton).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add sub-category" })).toBeTruthy();
  });
});