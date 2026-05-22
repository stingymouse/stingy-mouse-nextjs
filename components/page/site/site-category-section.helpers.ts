import { EntityRecord, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

export type SiteCategoryTreeNode = EntityRecord & {
  children: SiteCategoryTreeNode[];
};

export function buildCategoryHref(entityId: string, categoryId: string) {
  return `/site-detail/${encodeURIComponent(entityId)}/categories?cid=${encodeURIComponent(categoryId)}`;
}

export function buildAllCategoriesHref(entityId: string) {
  return `/site-detail/${encodeURIComponent(entityId)}/categories`;
}

export function buildCategoryTree(categories: EntityRecord[]) {
  const byId = new Map<string, SiteCategoryTreeNode>();

  categories.forEach((category) => {
    byId.set(resolveEntityId(category), {
      ...category,
      children: [],
    });
  });

  const roots: SiteCategoryTreeNode[] = [];

  byId.forEach((category) => {
    const parent =
      typeof category.parent_pkey === "string" && category.parent_pkey
        ? byId.get(category.parent_pkey)
        : null;

    if (parent) {
      parent.children.push(category);
    } else {
      roots.push(category);
    }
  });

  return roots.sort((left, right) =>
    resolveEntityTitle(left, "Category").localeCompare(resolveEntityTitle(right, "Category")),
  );
}
