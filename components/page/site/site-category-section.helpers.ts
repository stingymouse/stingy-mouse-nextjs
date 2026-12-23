import { buildCategoryTree as buildTaxonomyCategoryTree } from "@/components/page/taxonomy/taxonomy-tree.helpers";
import { resolveEntityId, resolveEntityTitle, type EntityRecord } from "@/lib/stingy-mouse-api";

export function buildCategoryHref(entityId: string, categoryId: string) {
  return `${buildAllCategoriesHref(entityId)}?cid=${encodeURIComponent(categoryId)}`;
}

export function buildAllCategoriesHref(entityId: string) {
  return `/site-detail/${encodeURIComponent(entityId)}`;
}

export function buildCategoryTree(categories: EntityRecord[]) {
  return buildTaxonomyCategoryTree(categories.map((category) => ({
    ...category,
    pkey: resolveEntityId(category, ""),
    name: resolveEntityTitle(category, "Category"),
  })));
}
