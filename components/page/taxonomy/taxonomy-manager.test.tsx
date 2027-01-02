import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { TaxonomyManager } from "./taxonomy-manager";

const {
  useAuthMock,
  fetchFamilyBrandsMock,
  fetchFamilyDetailMock,
  fetchTaxonomyFamiliesMock,
  fetchTaxonomyCategoriesMock,
  fetchCategoryItemsMock,
  fetchFamilyItemsMock,
  createFamilyMock,
  updateFamilyMock,
  deleteFamilyMock,
  createCategoryMock,
  updateCategoryMock,
  deleteCategoryMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchFamilyBrandsMock: vi.fn(),
  fetchFamilyDetailMock: vi.fn(),
  fetchTaxonomyFamiliesMock: vi.fn(),
  fetchTaxonomyCategoriesMock: vi.fn(),
  fetchCategoryItemsMock: vi.fn(),
  fetchFamilyItemsMock: vi.fn(),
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

vi.mock("@/lib/taxonomy-api", () => ({
  fetchFamilyBrands: (...args: unknown[]) => fetchFamilyBrandsMock(...args),
  fetchFamilyDetail: (...args: unknown[]) => fetchFamilyDetailMock(...args),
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

const SONY_BRAND = { pkey: "b1", name: "Sony", image: null, familyCount: 2 };
const APPLE_BRAND = { pkey: "b2", name: "Apple", image: null, familyCount: 1 };

const SONY_FAMILY_RECORDS = [
  { pkey: "f1", name: "Laptops", brand: "b1", items: ["i1"] },
  {
    pkey: "f2",
    name: "Ultrabooks",
    brand: "b1",
    parent_pkey: "f1",
    items: ["i2"],
  },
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

async function openSonyBrand() {
  const brandButtons = await screen.findAllByRole("button", { name: /Sony/ });
  fireEvent.click(brandButtons[0]);
  await screen.findAllByText("Laptops");
}

describe("TaxonomyManager (families 2-level tree)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.history.replaceState(null, "", "/item-families");
    fetchFamilyBrandsMock.mockResolvedValue({
      brands: [SONY_BRAND],
      totalCount: 1,
    });
    fetchFamilyDetailMock.mockResolvedValue(null);
    fetchTaxonomyFamiliesMock.mockResolvedValue(SONY_FAMILY_RECORDS);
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

  it("renders the standalone page chrome and only fetches Level 1 brands upfront", async () => {
    mockModeratorSession();
    const { container } = render(<TaxonomyManager kind="family" />);

    expect(
      await screen.findByRole("button", { name: "New family" }),
    ).toBeTruthy();
    expect(container.querySelector("main")).toBeNull();
    expect(screen.getByRole("heading", { name: "Item Families" })).toBeTruthy();
    expect(await screen.findByText("1 brands")).toBeTruthy();

    // Level 2 families are NOT fetched until a brand is selected
    expect(fetchFamilyBrandsMock).toHaveBeenCalledWith({
      search: undefined,
      offset: 0,
      num: 30,
    });
    expect(fetchTaxonomyFamiliesMock).not.toHaveBeenCalled();
  });

  it("blocks guests from seeing global item families and does not fetch taxonomy data", () => {
    mockGuestSession();
    render(<TaxonomyManager kind="family" />);

    expect(
      screen.getByRole("heading", { name: "Sign in to browse item families" }),
    ).toBeTruthy();
    expect(fetchFamilyBrandsMock).not.toHaveBeenCalled();
    expect(fetchTaxonomyFamiliesMock).not.toHaveBeenCalled();
  });

  it("searches Level 1 brands, lazily loads a brand's families, and supports Level 2 family search and item viewing", async () => {
    fetchFamilyBrandsMock.mockImplementation(
      async (opts?: { search?: string }) => {
        if (opts?.search?.toLowerCase().includes("son")) {
          return { brands: [SONY_BRAND], totalCount: 1 };
        }
        return { brands: [APPLE_BRAND, SONY_BRAND], totalCount: 2 };
      },
    );
    fetchTaxonomyFamiliesMock.mockResolvedValue([
      ...SONY_FAMILY_RECORDS,
      { pkey: "f3", name: "Phones", brand: "b1", items: [] },
    ]);

    mockMemberSession();
    render(<TaxonomyManager kind="family" />);

    expect((await screen.findAllByText("Apple")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "New family" })).toBeNull();

    // Level 1: Search brands
    const brandSearch = screen.getByPlaceholderText("Search brands");
    fireEvent.change(brandSearch, { target: { value: "son" } });

    await waitFor(() => {
      expect(fetchFamilyBrandsMock).toHaveBeenCalledWith({
        search: "son",
        offset: 0,
        num: 30,
      });
    });

    // Click Sony to enter Level 2
    await openSonyBrand();
    expect(fetchTaxonomyFamiliesMock).toHaveBeenCalledWith("b1");
    expect(screen.getAllByText("Ultrabooks").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Phones").length).toBeGreaterThan(0);

    // Level 2: Search within Sony's item families (keeps ancestors, drops non-matching)
    fireEvent.change(screen.getByPlaceholderText("Search Sony families"), {
      target: { value: "ultra" },
    });

    await waitFor(() => {
      expect(screen.getAllByText("Ultrabooks").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Laptops").length).toBeGreaterThan(0);
      expect(screen.queryByText("Phones")).toBeNull();
    });

    // Select Laptops to view its items
    fireEvent.click(screen.getAllByText("Laptops")[0]);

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

    // Return to Level 1 Brands and re-enter Sony -> uses cache (still only 1 fetch)
    fireEvent.click(screen.getAllByRole("button", { name: /All brands/ })[0]);
    expect(await screen.findByPlaceholderText("Search brands")).toBeTruthy();
    await openSonyBrand();
    expect(fetchTaxonomyFamiliesMock).toHaveBeenCalledTimes(1);
  });

  it("loads more brands when totalCount exceeds the first page", async () => {
    fetchFamilyBrandsMock
      .mockResolvedValueOnce({ brands: [APPLE_BRAND], totalCount: 2 })
      .mockResolvedValueOnce({ brands: [SONY_BRAND], totalCount: 2 });

    mockMemberSession();
    render(<TaxonomyManager kind="family" />);

    const loadMoreButtons = await screen.findAllByRole("button", {
      name: "Load more brands",
    });
    fireEvent.click(loadMoreButtons[0]);

    await waitFor(() => {
      expect(fetchFamilyBrandsMock).toHaveBeenCalledWith({
        search: undefined,
        offset: 1,
        num: 30,
      });
    });
    expect((await screen.findAllByText("Sony")).length).toBeGreaterThan(0);
  });

  it("hydrates deep-linked ?fid= without fetching all families", async () => {
    window.history.replaceState(null, "", "/item-families?fid=f1");
    fetchFamilyDetailMock.mockResolvedValue({
      pkey: "f1",
      name: "Laptops",
      brand: "b1",
      Brand: { pkey: "b1", name: "Sony", image: null },
    });

    mockMemberSession();
    render(<TaxonomyManager kind="family" />);

    await waitFor(() => {
      expect(fetchFamilyDetailMock).toHaveBeenCalledWith("f1");
      expect(fetchTaxonomyFamiliesMock).toHaveBeenCalledWith("b1");
      expect(fetchFamilyItemsMock).toHaveBeenCalledWith(
        expect.objectContaining({ familyId: "f1" }),
      );
    });
    expect(await screen.findByText("VAIO Pro")).toBeTruthy();
  });

  it("shows creation controls to moderators and picks a brand via autocomplete", async () => {
    mockModeratorSession();
    createFamilyMock.mockResolvedValue({ pkey: "f3" });
    fetchFamilyBrandsMock.mockImplementation(
      async (opts?: { search?: string; includeEmpty?: boolean }) => {
        if (opts?.includeEmpty && opts?.search?.toLowerCase().includes("app")) {
          return { brands: [APPLE_BRAND], totalCount: 1 };
        }
        return { brands: [SONY_BRAND], totalCount: 1 };
      },
    );
    render(<TaxonomyManager kind="family" />);

    await screen.findAllByRole("button", { name: /Sony/ });
    const callsBeforeModal = fetchFamilyBrandsMock.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "New family" }));

    expect(
      await screen.findByText("New family", { selector: ".ant-modal-title" }),
    ).toBeTruthy();
    // Opening the modal does NOT eagerly download a long dropdown of brands
    expect(fetchFamilyBrandsMock.mock.calls.length).toBe(callsBeforeModal);

    fireEvent.change(screen.getByPlaceholderText("Name"), {
      target: { value: "MacBook" },
    });

    const brandAutocomplete = screen.getByRole("combobox", { name: "Brand" });
    fireEvent.change(brandAutocomplete, { target: { value: "App" } });

    await waitFor(() => {
      expect(fetchFamilyBrandsMock).toHaveBeenCalledWith({
        search: "App",
        offset: 0,
        num: 10,
        includeEmpty: true,
      });
    });

    const appleOptions = await screen.findAllByText("Apple");
    fireEvent.click(appleOptions[appleOptions.length - 1]);
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() => {
      expect(createFamilyMock).toHaveBeenCalledWith(
        expect.objectContaining({ name: "MacBook", brand: "b2" }),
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

  it("blocks creation when no brand is selected", async () => {
    mockModeratorSession();
    fetchFamilyBrandsMock.mockResolvedValue({ brands: [], totalCount: 0 });
    render(<TaxonomyManager kind="family" />);

    fireEvent.click(await screen.findByRole("button", { name: "New family" }));
    const nameInput = await screen.findByPlaceholderText("Name");
    fireEvent.change(nameInput, { target: { value: "Cameras" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(
      await screen.findByText("Pick a brand for the new family."),
    ).toBeTruthy();
    expect(createFamilyMock).not.toHaveBeenCalled();
  });

  it("edits a family under a selected brand", async () => {
    mockModeratorSession();
    updateFamilyMock.mockResolvedValue({ pkey: "f1" });
    render(<TaxonomyManager kind="family" />);

    await openSonyBrand();

    fireEvent.click(screen.getAllByText("Laptops")[0]);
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

  it("creates a sub-family under a selected family and inherits its brand", async () => {
    mockModeratorSession();
    createFamilyMock.mockResolvedValue({ pkey: "f3" });
    render(<TaxonomyManager kind="family" />);

    await openSonyBrand();

    fireEvent.click(screen.getAllByText("Laptops")[0]);
    fireEvent.click(
      await screen.findByRole("button", { name: "Add sub-family" }),
    );
    expect(await screen.findByText(/Under:/)).toBeTruthy();
    fireEvent.change(await screen.findByPlaceholderText("Name"), {
      target: { value: "Workstations" },
    });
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

  it("deletes a family after Popconfirm confirmation", async () => {
    mockModeratorSession();
    deleteFamilyMock.mockResolvedValue({ deleted: true });
    render(<TaxonomyManager kind="family" />);

    await openSonyBrand();

    fireEvent.click(screen.getAllByText("Laptops")[0]);
    const deleteTriggers = await screen.findAllByRole("button", {
      name: "Delete",
    });
    fireEvent.click(deleteTriggers[0]);
    const confirm = (
      await screen.findAllByRole("button", { name: "Delete" })
    ).at(-1);
    fireEvent.click(confirm as Element);

    await waitFor(() => {
      expect(deleteFamilyMock).toHaveBeenCalledWith("f1");
    });
  });

  it("preserves parent_pkey when editing a child family", async () => {
    mockModeratorSession();
    updateFamilyMock.mockResolvedValue({ pkey: "f2" });
    render(<TaxonomyManager kind="family" />);

    await openSonyBrand();
    fireEvent.click(screen.getAllByText("Ultrabooks")[0]);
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

  it("surfaces brand load, save, and delete failures cleanly", async () => {
    mockMemberSession();
    fetchFamilyBrandsMock.mockRejectedValueOnce(new Error("backend down"));
    const { unmount } = render(<TaxonomyManager kind="family" />);
    expect(await screen.findByText("backend down")).toBeTruthy();
    unmount();

    mockModeratorSession();
    fetchFamilyBrandsMock.mockResolvedValue({
      brands: [SONY_BRAND],
      totalCount: 1,
    });
    createFamilyMock.mockRejectedValueOnce(new Error("save rejected"));
    deleteFamilyMock.mockRejectedValueOnce(new Error("delete blocked"));
    render(<TaxonomyManager kind="family" />);

    await openSonyBrand();

    fireEvent.click(screen.getByRole("button", { name: "New family" }));
    fireEvent.change(await screen.findByPlaceholderText("Name"), {
      target: { value: "Cameras" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("save rejected")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    fireEvent.click(screen.getAllByText("Laptops")[0]);
    const deleteTriggers = await screen.findAllByRole("button", {
      name: "Delete",
    });
    fireEvent.click(deleteTriggers[0]);
    const confirm = (
      await screen.findAllByRole("button", { name: "Delete" })
    ).at(-1);
    fireEvent.click(confirm as Element);
    expect(await screen.findByText("delete blocked")).toBeTruthy();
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
