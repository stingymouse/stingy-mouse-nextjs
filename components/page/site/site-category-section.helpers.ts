import { buildCategoryTree as buildTaxonomyCategoryTree } from "@/components/page/taxonomy/taxonomy-tree.helpers";
import { resolveEntityId, resolveEntityTitle, type EntityRecord } from "@/lib/stingy-mouse-api";

export function buildCategoryHref(entityId: string, categoryId: string) {
  return `${buildAllCategoriesHref(entityId)}?cid=${encodeURIComponent(categoryId)}`;
}

export function buildAllCategoriesHref(entityId: string) {
  return `/site-detail/${encodeURIComponent(entityId)}`;
}

export function filterCategoriesWithSiteItems(categories: EntityRecord[]): EntityRecord[] {
  const hasExplicitItems = categories.some((category) => Array.isArray(category.items));
  if (!hasExplicitItems) {
    return categories;
  }

  const byId = new Map<string, EntityRecord>();
  for (const category of categories) {
    const id = resolveEntityId(category, "");
    if (id) {
      byId.set(id, category);
    }
  }

  const includedIds = new Set<string>();
  for (const category of categories) {
    const items = Array.isArray(category.items) ? category.items : [];
    if (items.length === 0) {
      continue;
    }

    let cursor: EntityRecord | undefined = category;
    while (cursor) {
      const id = resolveEntityId(cursor, "");
      if (!id || includedIds.has(id)) {
        break;
      }
      includedIds.add(id);
      const parentId: string | null =
        typeof cursor.parent_pkey === "string" && cursor.parent_pkey.trim()
          ? cursor.parent_pkey.trim()
          : null;
      cursor = parentId ? byId.get(parentId) : undefined;
    }
  }

  return categories.filter((category) => includedIds.has(resolveEntityId(category, "")));
}

export function buildCategoryTree(categories: EntityRecord[]) {
  return buildTaxonomyCategoryTree(
    filterCategoriesWithSiteItems(categories).map((category) => ({
      ...category,
      pkey: resolveEntityId(category, ""),
      name: resolveEntityTitle(category, "Category"),
    })),
  );
}
