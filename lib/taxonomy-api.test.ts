import { beforeEach, describe, expect, it, vi } from "vitest";

const { fetchBackendWithAuthMock } = vi.hoisted(() => ({
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("@/lib/auth-backend-client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth-backend-client")>(
    "@/lib/auth-backend-client",
  );
  return {
    ...actual,
    fetchBackendWithAuth: (...args: unknown[]) => fetchBackendWithAuthMock(...args),
  };
});

import {
  createCategory,
  createFamily,
  deleteCategory,
  deleteFamily,
  updateCategory,
  updateFamily,
} from "./taxonomy-api";

describe("taxonomy-api", () => {
  beforeEach(() => {
    fetchBackendWithAuthMock.mockReset();
  });

  it("creates a family through POST /family with a JSON body", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "f1" } });

    const result = await createFamily({ name: "Laptops", brand: "b1", parent_pkey: null });

    expect(result).toEqual({ pkey: "f1" });
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/family", {
      method: "POST",
      body: JSON.stringify({ name: "Laptops", brand: "b1", parent_pkey: null }),
    });
  });

  it("updates a family through PUT /family", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "f1" } });

    await updateFamily({ pkey: "f1", name: "Laptops", description: "Moved" });

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/family", {
      method: "PUT",
      body: JSON.stringify({ pkey: "f1", name: "Laptops", description: "Moved" }),
    });
  });

  it("deletes a family through DELETE /family/:id", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: { deleted: true } });

    const result = await deleteFamily("f-1");

    expect(result).toEqual({ deleted: true });
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/family/f-1", {
      method: "DELETE",
    });
  });

  it("creates a category through POST /category", async () => {
    fetchBackendWithAuthMock.mockResolvedValue({ data: { pkey: "c1" } });

    await createCategory({ name: "Audio", parent_pkey: null });

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/category", {
      method: "POST",
      body: JSON.stringify({ name: "Audio", parent_pkey: null }),
    });
  });

  it("updates a category through PUT /category", async () => {
    fetchBackendWithAuthMock.mockResolvedValue(null);

    await updateCategory({ pkey: "c1", name: "Audio", parent_pkey: "root" });

    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/category", {
      method: "PUT",
      body: JSON.stringify({ pkey: "c1", name: "Audio", parent_pkey: "root" }),
    });
  });

  it("deletes a category through DELETE /category/:id and tolerates a null response", async () => {
    fetchBackendWithAuthMock.mockResolvedValue(null);

    const result = await deleteCategory("c1");

    expect(result).toBeNull();
    expect(fetchBackendWithAuthMock).toHaveBeenCalledWith("/category/c1", {
      method: "DELETE",
    });
  });
});