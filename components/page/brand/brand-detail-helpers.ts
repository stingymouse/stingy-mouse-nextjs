import { EntityRecord, resolveEntityId, resolveEntityTitle } from "@/lib/stingy-mouse-api";

export type BrandFamilyNode = {
  id: string;
  title: string;
  children: BrandFamilyNode[];
};

export function buildBrandPath(
  entityId: string,
  view: "info" | "family" | "discussion" | "analytics",
  familyId?: string | null,
  year?: string | null,
) {
  if (view === "info") {
    return `/brand-detail/${encodeURIComponent(entityId)}`;
  }

  if (view === "family") {
    const parts = ["brand-detail", encodeURIComponent(entityId), "family"];
    if (familyId) {
      parts.push(encodeURIComponent(familyId));
    }
    if (year) {
      parts.push(encodeURIComponent(year));
    }
    return `/${parts.join("/")}`;
  }

  const routeView = view === "analytics" ? "analystics" : view;
  return `/brand-detail/${encodeURIComponent(entityId)}/${routeView}`;
}

export function buildBrandFamilyTree(families: EntityRecord[]) {
  const sorted = [...families].sort((left, right) =>
    resolveEntityTitle(left, "").localeCompare(resolveEntityTitle(right, "")),
  );
  const nodes = new Map<string, BrandFamilyNode>();
  const parentIds = new Map<string, string | null>();

  for (const family of sorted) {
    const id = resolveEntityId(family, "family");
    nodes.set(id, {
      id,
      title: resolveEntityTitle(family, "Family"),
      children: [],
    });
    parentIds.set(
      id,
      "parent_pkey" in family &&
        typeof family.parent_pkey === "string" &&
        family.parent_pkey.trim()
        ? family.parent_pkey
        : null,
    );
  }

  const roots: BrandFamilyNode[] = [];

  for (const [id, node] of nodes.entries()) {
    const parentId = parentIds.get(id);
    const parentNode = parentId ? nodes.get(parentId) : null;

    if (parentNode) {
      parentNode.children.push(node);
    } else {
      roots.push(node);
    }
  }

  return roots;
}
