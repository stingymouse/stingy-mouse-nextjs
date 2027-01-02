"use client";

import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type TaxonomyMutationResult = {
  pkey?: string;
  deleted?: boolean;
} | null;

export type CategoryItemsPageResult = {
  items: EntityRecord[];
  totalCount: number | null;
};

export type FamilyBrandSummary = {
  pkey: string;
  name: string;
  image?: string | null;
  familyCount: number;
};

export type FamilyBrandsPageResult = {
  brands: FamilyBrandSummary[];
  totalCount: number;
};

export type FamilyDetailRecord = EntityRecord & {
  pkey: string;
  name: string;
  description?: string | null;
  parent_pkey?: string | null;
  brand?: string | null;
  Brand?: {
    pkey: string;
    name: string;
    image?: string | null;
  } | null;
};

async function mutate(path: string, init?: RequestInit): Promise<TaxonomyMutationResult> {
  const response = await fetchBackendWithAuth<{ data?: TaxonomyMutationResult } | TaxonomyMutationResult | null>(
    path,
    init,
  );
  return unwrapBackendData<TaxonomyMutationResult>(response);
}

export async function fetchTaxonomyCategories(siteId?: string): Promise<EntityRecord[]> {
  const trimmedSiteId = siteId?.trim();
  const query = trimmedSiteId ? `?site=${encodeURIComponent(trimmedSiteId)}` : "";
  const response = await fetchBackendWithAuth<{ data?: EntityRecord[] } | EntityRecord[] | null>(
    `/category${query}`,
    { method: "GET" },
  );
  const unwrapped = unwrapBackendData<EntityRecord[]>(response);
  return Array.isArray(unwrapped) ? unwrapped : [];
}

export async function fetchTaxonomyFamilies(brandId?: string): Promise<EntityRecord[]> {
  const trimmedBrandId = brandId?.trim();
  const query = trimmedBrandId ? `?brand=${encodeURIComponent(trimmedBrandId)}` : "";
  const response = await fetchBackendWithAuth<{ data?: EntityRecord[] } | EntityRecord[] | null>(
    `/family${query}`,
    { method: "GET" },
  );
  const unwrapped = unwrapBackendData<EntityRecord[]>(response);
  return Array.isArray(unwrapped) ? unwrapped : [];
}

export async function fetchFamilyBrands(input?: {
  search?: string;
  offset?: number;
  num?: number;
  includeEmpty?: boolean;
}): Promise<FamilyBrandsPageResult> {
  const params = new URLSearchParams();
  const trimmedSearch = input?.search?.trim();
  if (trimmedSearch) {
    params.set("search", trimmedSearch);
  }
  if (typeof input?.offset === "number" && input.offset > 0) {
    params.set("offset", String(Math.trunc(input.offset)));
  }
  if (typeof input?.num === "number" && input.num > 0) {
    params.set("num", String(Math.trunc(input.num)));
  }
  if (input?.includeEmpty) {
    params.set("includeEmpty", "true");
  }
  const query = params.toString() ? `?${params.toString()}` : "";
  const response = await fetchBackendWithAuth<{
    data?: FamilyBrandSummary[];
    totalCount?: number;
  } | null>(`/family/brands${query}`, { method: "GET" });

  const brands = Array.isArray(response?.data) ? response.data : [];
  const totalCount =
    typeof response?.totalCount === "number" ? response.totalCount : brands.length;

  return { brands, totalCount };
}

export async function fetchFamilyDetail(familyId: string): Promise<FamilyDetailRecord | null> {
  const trimmedId = familyId.trim();
  if (!trimmedId) {
    return null;
  }
  const response = await fetchBackendWithAuth<
    { data?: FamilyDetailRecord | null } | FamilyDetailRecord | null
  >(`/family/detail/${encodeURIComponent(trimmedId)}`, { method: "GET" });
  const unwrapped = unwrapBackendData<FamilyDetailRecord | null>(response);
  return unwrapped && typeof unwrapped === "object" ? unwrapped : null;
}

async function fetchTaxonomyItemsList(body: Record<string, unknown>): Promise<CategoryItemsPageResult> {
  const payload = await fetchBackendWithAuth<{
    data?: EntityRecord[];
    totalCount?: number;
    count?: number;
  } | null>("/item/list", {
    method: "POST",
    body: JSON.stringify(body),
  });

  const items = Array.isArray(payload?.data) ? payload.data : [];
  const rawTotal =
    typeof payload?.totalCount === "number"
      ? payload.totalCount
      : typeof payload?.count === "number"
        ? payload.count
        : null;

  return {
    items,
    totalCount: rawTotal,
  };
}

export async function fetchCategoryItems(input: {
  categoryId: string;
  page?: number;
  pageSize?: number;
  orderBy?: string;
  desc?: boolean;
}): Promise<CategoryItemsPageResult> {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.max(1, input.pageSize ?? 24);
  return fetchTaxonomyItemsList({
    category_id: input.categoryId,
    offset: (page - 1) * pageSize,
    num: pageSize,
    orderBy: input.orderBy ?? "created_at",
    desc: input.desc ?? true,
  });
}

export async function fetchFamilyItems(input: {
  familyId: string;
  page?: number;
  pageSize?: number;
  orderBy?: string;
  desc?: boolean;
}): Promise<CategoryItemsPageResult> {
  const page = Math.max(1, input.page ?? 1);
  const pageSize = Math.max(1, input.pageSize ?? 24);
  return fetchTaxonomyItemsList({
    family_id: input.familyId,
    offset: (page - 1) * pageSize,
    num: pageSize,
    orderBy: input.orderBy ?? "created_at",
    desc: input.desc ?? true,
  });
}

export async function createFamily(input: {
  name: string;
  brand: string;
  parent_pkey?: string | null;
  description?: string | null;
}) {
  return mutate("/family", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateFamily(input: {
  pkey: string;
  name: string;
  parent_pkey?: string | null;
  description?: string | null;
}) {
  return mutate("/family", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function deleteFamily(pkey: string) {
  return mutate(`/family/${encodeURIComponent(pkey)}`, { method: "DELETE" });
}

export async function createCategory(input: {
  name: string;
  parent_pkey?: string | null;
}) {
  return mutate("/category", {
    method: "POST",
    body: JSON.stringify(input),
  });
}

export async function updateCategory(input: {
  pkey: string;
  name: string;
  parent_pkey?: string | null;
}) {
  return mutate("/category", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function deleteCategory(pkey: string) {
  return mutate(`/category/${encodeURIComponent(pkey)}`, { method: "DELETE" });
}
