import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaxonomyManager } from "./taxonomy-manager";

const {
  useAuthMock,
  fetchTaxonomyFamiliesMock,
  fetchTaxonomyCategoriesMock,
  fetchCategoryItemsMock,
  fetchFamilyItemsMock,
  getEntityListMock,
  createFamilyMock,
  updateFamilyMock,
  deleteFamilyMock,
  createCategoryMock,
  updateCategoryMock,
  deleteCategoryMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchTaxonomyFamiliesMock: vi.fn(),
  fetchTaxonomyCategoriesMock: vi.fn(),
  fetchCategoryItemsMock: vi.fn(),
  fetchFamilyItemsMock: vi.fn(),
  getEntityListMock: vi.fn(),
  createFamilyMock: vi.fn(),
  updateFamilyMock: vi.fn(),
  deleteFamilyMock: vi.fn(),
  createCategoryMock: vi.fn(),
  updateCategoryMock: vi.fn(),
  deleteCategoryMock: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/item-categories",
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

// antd's static message API spins up its own React root asynchronously; when a
// test finishes right after a mutation, that root's work can land after jsdom
// teardown (ReferenceError: window is not defined in CI coverage runs).
vi.mock("antd", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  const mockMessage = { ...actual.message, success: vi.fn(), error: vi.fn() };
  return {
    ...actual,
    App: {
      useApp: () => ({ message: mockMessage }),
    },
    message: mockMessage,
  };
});

vi.mock("@/lib/stingy-mouse-api", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/stingy-mouse-api")>();
  return {
    ...actual,
    getEntityList: (...args: unknown[]) => getEntityListMock(...args),
  };
});

vi.mock("@/lib/taxonomy-api", () => ({
  fetchTaxonomyFamilies: (...args: unknown[]) =>
    fetchTaxonomyFamiliesMock(...args),
  fetchTaxonomyCategories: (...args: unknown[]) =>
    fetchTaxonomyCategoriesMock(...args),
  fetchCategoryItems: (...args: unknown[]) => fetchCategoryItemsMock(...args),
  fetchFamilyItems: (...args: unknown[]) => fetchFamilyItemsMock(...args),
  createFamily: (...args: unknown[]) => createFamilyMock(...args),
  updateFamily: (...args: unknown[]) => updateFamilyMock(...args),
  deleteFamily: (...args: unknown[]) => deleteFamilyMock(...args),
  createCategory: (...args: unknown[]) => createCategoryMock(...args),
  updateCategory: (...args: unknown[]) => updateCategoryMock(...args),
  deleteCategory: (...args: unknown[]) => deleteCategoryMock(...args),
}));

const FAMILY_RECORDS = [
  { pkey: "f1", name: "Laptops", brand: "b1", items: ["i1"] },
  { pkey: "f2", name: "Ultrabooks", brand: "b1", parent_pkey: "f1", items: ["i2"] },
];

function mockGuestSession() {
  useAuthMock.mockReturnValue({ user: null, profile: null, loading: false });
}

function mockMemberSession() {
  useAuthMock.mockReturnValue({
    user: { uid: "u-member" },
    profile: { pkey: "u-member", Permission: { type: "default" } },
    loading: false,
  });
}

function mockModeratorSession() {
  useAuthMock.mockReturnValue({
    user: { uid: "u1" },
    profile: { pkey: "u1", Permission: { type: "moderator" } },
    loading: false,
  });
}

describe("TaxonomyManager (families)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/item-families");
    fetchTaxonomyFamiliesMock.mockResolvedValue(FAMILY_RECORDS);
    getEntityListMock.mockResolvedValue({
      items: [{ pkey: "b1", name: "Sony" }],
      totalCount: 1,
    });
    fetchFamilyItemsMock.mockResolvedValue({
      items: [
        { pkey: "i1", name: "VAIO Pro" },
        { pkey: "i2", name: "VAIO Z" },
      ],
      totalCount: 2,
    });
  });

  it("renders embedded without the standalone page chrome", async () => {
    mockModeratorSession();
    const { container } = render(<TaxonomyManager kind="family" embedded />);

    expect(
      await screen.findByRole("button", { name: "New family" }),
    ).toBeTruthy();
    expect(container.querySelector("main")).toBeNull();
    expect(screen.queryByRole("heading", { name: "Item Families" })).toBeNull();
  });

  it("renders the standalone page chrome by default", async () => {
    mockModeratorSession();
    const { container } = render(<TaxonomyManager kind="family" />);

    expect(
      await screen.findByRole("button", { name: "New family" }),
    ).toBeTruthy();
    expect(container.querySelector("main")).toBeNull();
    expect(screen.getByRole("heading", { name: "Item Families" })).toBeTruthy();
  });

  it("blocks guests from seeing global item families and does not fetch taxonomy data", () => {
    mockGuestSession();
    render(<TaxonomyManager kind="family" />);

    expect(
      screen.getByRole("heading", { name: "Sign in to browse item families" }),
    ).toBeTruthy();
    expect(fetchTaxonomyFamiliesMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Laptops")).toBeNull();
  });

  it("shows the brand-grouped tree, total item count, and family items to signed-in members read-only", async () => {
    mockMemberSession();
    render(<TaxonomyManager kind="family" />);

    expect(await screen.findByText("2 total items")).toBeTruthy();
    expect(screen.getAllByText("Sony").length).toBeGreaterThan(0);
    expect(screen.getByText("Laptops")).toBeTruthy();
    expect(screen.getByText("Ultrabooks")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New family" })).toBeNull();

    // Drill into Sony brand card, then select Laptops family to view all items
    fireEvent.click(screen.getByRole("button", { name: /Sony/ }));
    fireEvent.click(screen.getByRole("button", { name: /Laptops/ }));

    await waitFor(() => {
      expect(fetchFamilyItemsMock).toHaveBeenCalledWith({
        familyId: "f1",
        page: 1,
        pageSize: 24,
        orderBy: "created_at",
        desc: true,
      });
    });

    expect(await screen.findByText("VAIO Pro")).toBeTruthy();
    expect(screen.getByText("VAIO Z")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
  });

  it("selecting a node shows details but no edit actions for regular members", async () => {
    mockMemberSession();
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

  it("blocks saving a new family without a name", async () => {
    mockModeratorSession();
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));
    fireEvent.click(await screen.findByRole("button", { name: "Save" }));

    expect(await screen.findByText("A name is required.")).toBeTruthy();
    expect(createFamilyMock).not.toHaveBeenCalled();
  });

  it("edits a family and calls updateFamily", async () => {
    mockModeratorSession();
    updateFamilyMock.mockResolvedValue({ pkey: "f1" });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Laptops"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));

    const nameInput = await screen.findByPlaceholderText("Name");
    expect((nameInput as HTMLInputElement).value).toBe("Laptops");
    fireEvent.change(nameInput, { target: { value: "Laptop Computers" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(updateFamilyMock).toHaveBeenCalledWith(
        expect.objectContaining({ pkey: "f1", name: "Laptop Computers" }),
      );
    });
  });

  it("creates a sub-family under the selected node and inherits parent brand", async () => {
    mockModeratorSession();
    createFamilyMock.mockResolvedValue({ pkey: "f3" });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Laptops"));
    fireEvent.click(await screen.findByRole("button", { name: "Add sub-family" }));

    expect(await screen.findByText(/Under:/)).toBeTruthy();
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Workstations" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createFamilyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          name: "Workstations",
          parent_pkey: "f1",
          brand: "b1",
        }),
      );
    });
  });

  it("preserves parent_pkey when editing a child family", async () => {
    mockModeratorSession();
    updateFamilyMock.mockResolvedValue({ pkey: "f2" });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Ultrabooks"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));

    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Thin Ultrabooks" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(updateFamilyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          pkey: "f2",
          name: "Thin Ultrabooks",
          parent_pkey: "f1",
        }),
      );
    });
  });

  it("deletes a family after Popconfirm confirmation", async () => {
    mockModeratorSession();
    deleteFamilyMock.mockResolvedValue({ deleted: true });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Laptops"));
    const deleteTriggers = await screen.findAllByRole("button", { name: "Delete" });
    fireEvent.click(deleteTriggers[0]);

    const confirm = (await screen.findAllByRole("button", { name: "Delete" })).at(-1);
    fireEvent.click(confirm as Element);

    await waitFor(() => {
      expect(deleteFamilyMock).toHaveBeenCalledWith("f1");
    });
  });

  it("surfaces a load failure as an alert", async () => {
    mockMemberSession();
    fetchTaxonomyFamiliesMock.mockRejectedValue(new Error("backend down"));
    render(<TaxonomyManager kind="family" />);

    expect(await screen.findByText("backend down")).toBeTruthy();
  });

  it("blocks creation when no brands are available", async () => {
    mockModeratorSession();
    getEntityListMock.mockResolvedValue({ items: [], totalCount: 0 });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Cameras" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Pick a brand for the new family.")).toBeTruthy();
    expect(createFamilyMock).not.toHaveBeenCalled();
  });

  it("surfaces a save failure as an error in the editor", async () => {
    mockModeratorSession();
    createFamilyMock.mockRejectedValue(new Error("save rejected"));
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Cameras" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByText("save rejected")).toBeTruthy();
  });

  it("surfaces a delete failure as an error", async () => {
    mockModeratorSession();
    deleteFamilyMock.mockRejectedValue(new Error("delete blocked"));
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByText("Laptops"));
    const deleteTriggers = await screen.findAllByRole("button", { name: "Delete" });
    fireEvent.click(deleteTriggers[0]);
    const confirm = (await screen.findAllByRole("button", { name: "Delete" })).at(-1);
    fireEvent.click(confirm as Element);

    expect(await screen.findByText("delete blocked")).toBeTruthy();
  });

  it("captures description and brand changes and supports cancelling", async () => {
    mockModeratorSession();
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));
    const descriptionInput = await screen.findByPlaceholderText("Description (optional)");
    fireEvent.change(descriptionInput, { target: { value: "All Sony laptops" } });

    const brandSelect = screen.getByRole("combobox", { name: "Brand" }) as HTMLSelectElement;
    fireEvent.change(brandSelect, { target: { value: "b1" } });
    expect(brandSelect.value).toBe("b1");

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
  });

  it("narrows the tree by name search, keeping ancestors of matches", async () => {
    fetchTaxonomyFamiliesMock.mockResolvedValue([
      ...FAMILY_RECORDS,
      { pkey: "f3", name: "Phones", brand: "b1" },
    ]);
    mockMemberSession();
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
    window.history.replaceState(null, "", "/item-categories");
    fetchTaxonomyCategoriesMock.mockResolvedValue([
      { pkey: "c1", name: "Audio", items: ["i1"] },
      { pkey: "c2", name: "Headphones", parent_pkey: "c1", items: ["i2"] },
    ]);
    fetchCategoryItemsMock.mockResolvedValue({
      items: [
        { pkey: "i1", name: "Sonos Era 300" },
        { pkey: "i2", name: "Sony WH-1000XM5" },
      ],
      totalCount: 2,
    });
  });

  it("blocks guests from seeing categories and does not fetch taxonomy data", () => {
    mockGuestSession();
    render(<TaxonomyManager kind="category" />);

    expect(
      screen.getByRole("heading", { name: "Sign in to browse item categories" }),
    ).toBeTruthy();
    expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute(
      "href",
      "/login?redirect=%2Fitem-categories",
    );
    expect(fetchTaxonomyCategoriesMock).not.toHaveBeenCalled();
    expect(screen.queryByText("Audio")).toBeNull();
  });

  it("lets signed-in members browse global categories and view all linked items read-only", async () => {
    mockMemberSession();
    render(<TaxonomyManager kind="category" />);

    expect(
      await screen.findByRole("heading", { name: "Browse top-level categories" }),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "New category" })).toBeNull();

    // Select Audio (rolled-up count = 2 across Audio + Headphones)
    fireEvent.click(screen.getByRole("button", { name: /Audio/ }));

    await waitFor(() => {
      expect(fetchCategoryItemsMock).toHaveBeenCalledWith({
        categoryId: "c1",
        page: 1,
        pageSize: 24,
        orderBy: "created_at",
        desc: true,
      });
    });

    expect(await screen.findByText("Sonos Era 300")).toBeTruthy();
    expect(screen.getByText("Sony WH-1000XM5")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Delete" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Add sub-category" })).toBeNull();
  });

  it("offers creation, editing, and deletion to moderators on the selected node", async () => {
    mockModeratorSession();
    deleteCategoryMock.mockResolvedValue({ deleted: true });
    render(<TaxonomyManager kind="category" />);

    fireEvent.click(await screen.findByRole("button", { name: "Expand all" }));
    fireEvent.click(await screen.findByText("Headphones"));

    const deleteButton = await screen.findByRole("button", { name: "Delete" });
    expect(deleteButton).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Add sub-category" })).toBeTruthy();
  });

  it("creates a category from the header button", async () => {
    mockModeratorSession();
    createCategoryMock.mockResolvedValue({ pkey: "c3" });
    render(<TaxonomyManager kind="category" />);

    fireEvent.click(await screen.findByRole("button", { name: "New category" }));
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Wearables" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createCategoryMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Wearables", parent_pkey: null }),
      );
    });
  });

  it("updates and deletes a category", async () => {
    mockModeratorSession();
    updateCategoryMock.mockResolvedValue({ pkey: "c2" });
    render(<TaxonomyManager kind="category" />);

    fireEvent.click(await screen.findByRole("button", { name: "Expand all" }));
    fireEvent.click(await screen.findByText("Headphones"));
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Earphones" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(updateCategoryMock).toHaveBeenCalledWith(
        expect.objectContaining({
          pkey: "c2",
          name: "Earphones",
          parent_pkey: "c1",
        }),
      );
    });

    fireEvent.click(await screen.findByRole("button", { name: "Delete" }));
    const confirm = (await screen.findAllByRole("button", { name: "Delete" })).at(-1);
    fireEvent.click(confirm as Element);

    await waitFor(() => {
      expect(deleteCategoryMock).toHaveBeenCalledWith("c2");
    });
  });

  it("loads additional brand pages beyond page 1 when totalCount exceeds the first page", async () => {
    mockModeratorSession();
    getEntityListMock.mockImplementation(async (_kind: string, page: number) =>
      page === 1
        ? { items: [{ pkey: "b1", name: "Sony" }], totalCount: 2 }
        : { items: [{ pkey: "b2", name: "Apple" }], totalCount: 2 },
    );

    render(<TaxonomyManager kind="family" />);
    fireEvent.click(await screen.findByRole("button", { name: "New family" }));

    const brandSelect = await screen.findByLabelText("Brand");
    expect(brandSelect).toHaveTextContent("Sony");
    expect(brandSelect).toHaveTextContent("Apple");
  });

  it("lets signed-in regular users open the request modal to request a new category or change a selected one", async () => {
    mockMemberSession();
    render(<TaxonomyManager kind="category" />);

    const requestNewBtn = await screen.findByRole("button", {
      name: "Request category",
    });
    fireEvent.click(requestNewBtn);
    expect(await screen.findByText("Request new Item Category")).toBeTruthy();

    // Close modal via cancel button
    const cancelBtn = screen.getByRole("button", { name: "Cancel" });
    fireEvent.click(cancelBtn);

    // Select a node and open Request change modal
    fireEvent.click(await screen.findByRole("button", { name: "Expand all" }));
    fireEvent.click(await screen.findByText("Headphones"));
    const requestChangeBtn = await screen.findByRole("button", {
      name: "Request change",
    });
    fireEvent.click(requestChangeBtn);
    expect(await screen.findByText("Request change: Headphones")).toBeTruthy();
  });
});