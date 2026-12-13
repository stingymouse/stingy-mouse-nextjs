import type { Metadata } from "next";

import {
  type EntityRecord,
  resolveEntityDescription,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

function truncateDescription(text: string, maxLength = 160) {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (cleaned.length <= maxLength) {
    return cleaned;
  }

  return `${cleaned.slice(0, maxLength - 1).trimEnd()}…`;
}

export function buildPageMetadata(title: string, description?: string): Metadata {
  const resolvedDescription =
    description ??
    "Track deals, compare historical pricing, watch items, and explore brand and store analytics on StingyMouse.";

  return {
    title,
    description: resolvedDescription,
    openGraph: {
      title: `${title} | StingyMouse`,
      description: resolvedDescription,
    },
  };
}

export function buildEntityMetadata(
  entity: EntityRecord | null,
  fallbackTitle: string,
  options?: {
    prefix?: string;
    price?: number | null;
  },
): Metadata {
  const rawTitle = entity ? resolveEntityTitle(entity, fallbackTitle) : fallbackTitle;
  const priceTag =
    typeof options?.price === "number" && Number.isFinite(options.price)
      ? ` ($${options.price % 1 === 0 ? options.price : options.price.toFixed(2)})`
      : "";
  const title = `${rawTitle}${priceTag}`;
  const rawDescription =
    (entity && resolveEntityDescription(entity)) ||
    `${options?.prefix ? `${options.prefix}: ` : ""}${rawTitle} on StingyMouse — pricing history, community ratings, and deal insights.`;
  const description = truncateDescription(rawDescription);
  const image = entity ? resolveEntityImage(entity) : null;

  return {
    title,
    description,
    openGraph: {
      title: `${title} | StingyMouse`,
      description,
      ...(image ? { images: [{ url: image, alt: rawTitle }] } : {}),
    },
  };
}
