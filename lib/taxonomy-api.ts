"use client";

import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

export type TaxonomyMutationResult = {
  pkey?: string;
  deleted?: boolean;
} | null;

async function mutate(path: string, init?: RequestInit): Promise<TaxonomyMutationResult> {
  const response = await fetchBackendWithAuth<{ data?: TaxonomyMutationResult } | TaxonomyMutationResult | null>(
    path,
    init,
  );
  return unwrapBackendData<TaxonomyMutationResult>(response);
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
  site?: string | null;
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
  site?: string | null;
}) {
  return mutate("/category", {
    method: "PUT",
    body: JSON.stringify(input),
  });
}

export async function deleteCategory(pkey: string) {
  return mutate(`/category/${encodeURIComponent(pkey)}`, { method: "DELETE" });
}