import type { Metadata } from "next";

import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Item Categories",
  "Browse and manage the site and product category hierarchy on StingyMouse.",
);

export default function ItemCategoriesPage() {
  return <TaxonomyManager kind="category" />;
}