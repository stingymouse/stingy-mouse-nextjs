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

export async function fetchTaxonomyFamilies(): Promise<EntityRecord[]> {
  const response = await fetchBackendWithAuth<{ data?: EntityRecord[] } | EntityRecord[] | null>(
    "/family",
    { method: "GET" },
  );
  const unwrapped = unwrapBackendData<EntityRecord[]>(response);
  return Array.isArray(unwrapped) ? unwrapped : [];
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
