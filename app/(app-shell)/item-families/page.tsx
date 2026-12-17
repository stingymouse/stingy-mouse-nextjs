import type { Metadata } from "next";

import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { buildPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = buildPageMetadata(
  "Item Families",
  "Browse and manage the brand and product family hierarchy on StingyMouse.",
);

export default function ItemFamiliesPage() {
  return <TaxonomyManager kind="family" />;
}