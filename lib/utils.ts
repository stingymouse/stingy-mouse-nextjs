import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toSafeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return null;
    }
    return trimmed;
  } catch {
    return null;
  }
}

export function normalizeHttpHref(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed) {
    return null;
  }

  const hasScheme = /^[a-z][a-z\d+\-.]*:/i.test(trimmed);
  if (hasScheme) {
    return toSafeHttpUrl(trimmed);
  }

  if (trimmed.startsWith("//")) {
    return toSafeHttpUrl(`https:${trimmed}`);
  }

  return toSafeHttpUrl(`https://${trimmed}`);
}
