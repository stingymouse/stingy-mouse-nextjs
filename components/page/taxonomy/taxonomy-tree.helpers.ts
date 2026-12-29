import type { EntityRecord } from "@/lib/stingy-mouse-api";

export type TaxonomyTreeNode = {
  id: string;
  name: string;
  description?: string;
  parentId?: string | null;
  brand?: string | null;
  /** Number of items attached directly to this node (categories only). */
  itemCount?: number;
  /** Total unique items attached to this node or any descendant category. */
  totalItemCount?: number;
  /** Direct item IDs attached to this node (categories only). */
  itemIds?: string[];
  children: TaxonomyTreeNode[];
};

type FlatTaxonomyRecord = EntityRecord & {
  pkey?: string;
  name?: string;
  description?: string;
  parent_pkey?: string | null;
  brand?: string | null;
  items?: string[];
};

const UNGROUPED_LABEL = "Ungrouped";

function nodeKey(prefix: string, id: string) {
  return `${prefix}:${id}`;
}

function toOptionalString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function buildChildrenMap(records: FlatTaxonomyRecord[]) {
  const known = new Set(records.map((record) => record.pkey).filter(Boolean));
  const childrenByParent = new Map<string, FlatTaxonomyRecord[]>();

  for (const record of records) {
    const parentId = toOptionalString(record.parent_pkey);
    if (!parentId || !known.has(parentId)) {
      continue;
    }

    const list = childrenByParent.get(parentId) ?? [];
    list.push(record);
    childrenByParent.set(parentId, list);
  }

  return childrenByParent;
}

function attachChildren(
  record: FlatTaxonomyRecord,
  childrenByParent: Map<string, FlatTaxonomyRecord[]>,
  visiting: Set<string>,
): TaxonomyTreeNode {
  const id = String(record.pkey);
  // Guard against cyclic parent chains so a bad row cannot hang the page.
  const children = visiting.has(id)
    ? []
    : (childrenByParent.get(id) ?? []).map((child) => {
        const nextVisiting = new Set(visiting);
        nextVisiting.add(id);
        return attachChildren(child, childrenByParent, nextVisiting);
      });

  const itemIds = Array.isArray(record.items)
    ? record.items.filter(
        (entry): entry is string =>
          typeof entry === "string" && entry.trim().length > 0,
      )
    : undefined;
  const itemCount = itemIds ? itemIds.length : undefined;

  return {
    id,
    name: toOptionalString(record.name) ?? id,
    description: toOptionalString(record.description) ?? undefined,
    parentId: toOptionalString(record.parent_pkey),
    brand: toOptionalString(record.brand),
    itemCount,
    itemIds,
    children,
  };
}

function collectSubtreeItemIds(node: TaxonomyTreeNode, acc: Set<string>): boolean {
  let hasCategoryItems = false;
  if (Array.isArray(node.itemIds)) {
    hasCategoryItems = true;
    for (const id of node.itemIds) {
      acc.add(id);
    }
  }
  for (const child of node.children) {
    if (collectSubtreeItemIds(child, acc)) {
      hasCategoryItems = true;
    }
  }
  return hasCategoryItems;
}

function attachTotalItemCounts(nodes: TaxonomyTreeNode[]): TaxonomyTreeNode[] {
  return nodes.map((node) => {
    const children = attachTotalItemCounts(node.children);
    const ids = new Set<string>();
    const hasCategoryItems = collectSubtreeItemIds({ ...node, children }, ids);
    return {
      ...node,
      children,
      totalItemCount: hasCategoryItems ? ids.size : undefined,
    };
  });
}

function sortNodes(nodes: TaxonomyTreeNode[]): TaxonomyTreeNode[] {
  return [...nodes]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((node) => ({ ...node, children: sortNodes(node.children) }));
}

function collectAttachedIds(
  record: FlatTaxonomyRecord,
  childrenByParent: Map<string, FlatTaxonomyRecord[]>,
  attached: Set<string>,
) {
  const id = String(record.pkey);
  if (attached.has(id)) {
    return;
  }

  attached.add(id);
  for (const child of childrenByParent.get(id) ?? []) {
    collectAttachedIds(child, childrenByParent, attached);
  }
}

/**
 * Attaches the given roots, then promotes any nodes that were never reached
 * (e.g. members of a parent_pkey cycle) to roots so no row silently vanishes.
 */
function attachForest(
  valid: FlatTaxonomyRecord[],
  childrenByParent: Map<string, FlatTaxonomyRecord[]>,
  roots: FlatTaxonomyRecord[],
): TaxonomyTreeNode[] {
  const attached = new Set<string>();
  const nodes = roots.map((record) => {
    collectAttachedIds(record, childrenByParent, attached);
    return attachChildren(record, childrenByParent, new Set());
  });

  const unreached = valid.filter((record) => !attached.has(String(record.pkey)));
  return [...nodes, ...unreached.map((record) => attachChildren(record, childrenByParent, new Set()))];
}

export function buildCategoryTree(records: EntityRecord[]): TaxonomyTreeNode[] {
  const typed = records as FlatTaxonomyRecord[];
  const valid = typed.filter((record) => toOptionalString(record.pkey));
  const known = new Set(valid.map((record) => String(record.pkey)));
  const childrenByParent = buildChildrenMap(valid);

  const roots = valid.filter((record) => {
    const parentId = toOptionalString(record.parent_pkey);
    return !parentId || !known.has(parentId);
  });

  return attachTotalItemCounts(
    sortNodes(attachForest(valid, childrenByParent, roots)),
  );
}

/**
 * Builds the nested item family hierarchy for a single brand without adding an
 * outer brand-group wrapper node.
 */
export function buildBrandFamiliesTree(records: EntityRecord[]): TaxonomyTreeNode[] {
  return buildCategoryTree(records);
}

export function buildFamilyTree(
  records: EntityRecord[],
  brands: EntityRecord[],
): TaxonomyTreeNode[] {
  const typed = records as FlatTaxonomyRecord[];
  const valid = typed.filter((record) => toOptionalString(record.pkey));
  const childrenByParent = buildChildrenMap(valid);

  const brandNames = new Map<string, string>();
  for (const brand of brands) {
    const id = toOptionalString((brand as FlatTaxonomyRecord).pkey);
    const name = toOptionalString((brand as FlatTaxonomyRecord).name);
    if (id && name) {
      brandNames.set(id, name);
    }
  }

  const known = new Set(valid.map((record) => String(record.pkey)));

  const roots = valid.filter((record) => {
    const parentId = toOptionalString(record.parent_pkey);
    return !parentId || !known.has(parentId);
  });

  const forest = attachForest(valid, childrenByParent, roots);
  const nodeById = new Map(forest.map((node) => [node.id, node]));

  const groups = new Map<string, TaxonomyTreeNode[]>();

  for (const record of roots) {
    const brandId = toOptionalString(record.brand);
    const groupKey = brandId && brandNames.has(brandId) ? brandId : UNGROUPED_LABEL;
    const node = nodeById.get(String(record.pkey));
    if (!node) {
      continue;
    }

    const list = groups.get(groupKey) ?? [];
    list.push(node);
    groups.set(groupKey, list);
  }

  return attachTotalItemCounts(
    sortNodes(
      [...groups.entries()].map(([key, families]) => ({
        id: nodeKey("brand-group", key),
        name: brandNames.get(key) ?? key,
        children: sortNodes(families),
      })),
    ),
  );
}

export function filterTree(nodes: TaxonomyTreeNode[], searchTerm: string): TaxonomyTreeNode[] {
  const term = searchTerm.trim().toLowerCase();
  if (!term) {
    return nodes;
  }

  const visit = (node: TaxonomyTreeNode): TaxonomyTreeNode | null => {
    const children = node.children.map(visit).filter((child): child is TaxonomyTreeNode => Boolean(child));
    const matches = node.name.toLowerCase().includes(term);

    if (!matches && children.length === 0) {
      return null;
    }

    return { ...node, children };
  };

  return nodes.map(visit).filter((node): node is TaxonomyTreeNode => Boolean(node));
}

export function collectNodeIds(nodes: TaxonomyTreeNode[]): string[] {
  const ids: string[] = [];
  const visit = (node: TaxonomyTreeNode) => {
    ids.push(nodeKey("taxonomy", node.id));
    node.children.forEach(visit);
  };
  nodes.forEach(visit);
  return ids;
}

export function taxonomyNodeKey(id: string) {
  return nodeKey("taxonomy", id);
}

export function findTaxonomyNode(
  nodes: TaxonomyTreeNode[],
  id: string,
): TaxonomyTreeNode | null {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }

    const match = findTaxonomyNode(node.children, id);
    if (match) {
      return match;
    }
  }

  return null;
}

export function findTaxonomyPath(
  nodes: TaxonomyTreeNode[],
  id: string,
): TaxonomyTreeNode[] {
  for (const node of nodes) {
    if (node.id === id) {
      return [node];
    }

    const childPath = findTaxonomyPath(node.children, id);
    if (childPath.length > 0) {
      return [node, ...childPath];
    }
  }

  return [];
}

export function collectCategorySubtreeItemIds(node: TaxonomyTreeNode): string[] {
  const ids = new Set<string>();
  collectSubtreeItemIds(node, ids);
  return [...ids];
}

export function countUniqueTaxonomyItems(nodes: TaxonomyTreeNode[]): number | null {
  const ids = new Set<string>();
  let hasItems = false;
  for (const node of nodes) {
    if (collectSubtreeItemIds(node, ids)) {
      hasItems = true;
    }
  }
  return hasItems ? ids.size : null;
}