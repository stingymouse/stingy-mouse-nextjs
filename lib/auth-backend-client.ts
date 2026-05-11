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

async function fetchJsonWithAuth<T>(
  url: string,
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  const token = await getAccessToken();
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  startGlobalLoading();

  try {
    const response = await fetch(url, {
      ...init,
      headers,
    });

    if (!response.ok) {
      throw new BackendHttpError({
        status: response.status,
        statusText: response.statusText,
        path,
        payload: await readBackendErrorPayload(response),
      });
    }

    return (await response.json()) as T;
  } finally {
    stopGlobalLoading();
  }
}

type BackendErrorPayload = Record<string, unknown> | string | null;

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value ? (value as Record<string, unknown>) : null;
}

function readTrimmedString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function getErrorMessageFromPayload(payload: BackendErrorPayload) {
  if (!payload) {
    return null;
  }

  if (typeof payload === "string") {
    return readTrimmedString(payload);
  }

  const record = asRecord(payload);
  if (!record) {
    return null;
  }

  const directMessage = readTrimmedString(record.message) ?? readTrimmedString(record.error);
  if (directMessage) {
    return directMessage;
  }

  const dataRecord = asRecord(record.data);
  if (!dataRecord) {
    return null;
  }

  return readTrimmedString(dataRecord.message) ?? readTrimmedString(dataRecord.error);
}

async function readBackendErrorPayload(response: Response): Promise<BackendErrorPayload> {
  const rawText = await response.text();
  const trimmedText = rawText.trim();

  if (!trimmedText) {
    return null;
  }

  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(trimmedText) as Record<string, unknown>;
    } catch {
      return trimmedText;
    }
  }

  return trimmedText;
}

export class BackendHttpError extends Error {
  status: number;
  statusText: string;
  path: string;
  payload: BackendErrorPayload;

  constructor({
    status,
    statusText,
    path,
    payload,
  }: {
    status: number;
    statusText: string;
    path: string;
    payload: BackendErrorPayload;
  }) {
    super(getErrorMessageFromPayload(payload) ?? `${status} ${statusText}`);
    this.name = "BackendHttpError";
    this.status = status;
    this.statusText = statusText;
    this.path = path;
    this.payload = payload;
  }
}

export function isBackendHttpError(error: unknown): error is BackendHttpError {
  return error instanceof BackendHttpError;
}

export function getBackendErrorMessage(error: unknown, fallback: string) {
  if (isBackendHttpError(error)) {
    return getErrorMessageFromPayload(error.payload) ?? fallback;
  }

  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

export async function fetchBackendWithAuth<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  if (!backendOrigin) {
    return null;
  }

  return fetchJsonWithAuth<T>(`${backendOrigin}${path}`, path, init);
}

export async function fetchAppApiWithAuth<T>(
  path: string,
  init?: RequestInit,
): Promise<T | null> {
  return fetchJsonWithAuth<T>(path, path, init);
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
