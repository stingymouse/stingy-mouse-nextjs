"use client";

import { getFirebaseAuth } from "@/lib/firebase-client";
import { startGlobalLoading, stopGlobalLoading } from "@/lib/global-loading-events";

const backendOrigin = (
  process.env.NEXT_PUBLIC_BACKEND_ORIGIN ??
  process.env.BACKEND_ORIGIN ??
  ""
).replace(/\/$/, "");

async function getAccessToken() {
  const auth = getFirebaseAuth();
  return auth?.currentUser ? auth.currentUser.getIdToken() : null;
}

export async function fetchBackendWithAuth<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  if (!backendOrigin) {
    return null;
  }

  const token = await getAccessToken();
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  startGlobalLoading();

  try {
    const response = await fetch(`${backendOrigin}${path}`, {
      ...init,
      headers,
    });

    if (!response.ok) {
      throw new Error(`${response.status} ${response.statusText}`);
    }

    return (await response.json()) as T;
  } finally {
    stopGlobalLoading();
  }
}

export function unwrapBackendData<T>(
  payload: T | { data?: T } | null,
): T | null {
  if (!payload) {
    return null;
  }

  if (typeof payload === "object" && payload && "data" in payload) {
    return (payload as { data?: T }).data ?? null;
  }

  return payload as T;
}
