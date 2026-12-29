type BrandFamilyTreeFamily = {
  id: string;
  title: string;
  children?: BrandFamilyTreeFamily[];
};

export function buildBrandFamilyPath(
  entityId: string,
  familyId: string,
) {
  const parts = ["brand-detail", encodeURIComponent(entityId), "family", encodeURIComponent(familyId)];
  return `/${parts.join("/")}`;
}

export function buildBrandRootPath(entityId: string) {
  return `/brand-detail/${encodeURIComponent(entityId)}`;
}

export function buildBrandCatalogPath(entityId: string) {
  return `/brand-detail/${encodeURIComponent(entityId)}/catalog`;
}

export function familyKey(familyId: string) {
  return `family:${familyId}`;
}

export function buildBrandFamilySelectionHref(
  entityId: string,
  selectedFamilyId: string | null | undefined,
  familyId: string,
) {
  return selectedFamilyId === familyId
    ? buildBrandCatalogPath(entityId)
    : buildBrandFamilyPath(entityId, familyId);
}

export function buildSearchExpandedKeys(
  families: BrandFamilyTreeFamily[],
  rawSearchTerm: string,
) {
  const searchTerm = rawSearchTerm.trim().toLowerCase();

  if (!searchTerm) {
    return [];
  }

  const expanded = new Set<string>();

  const visit = (nodes: BrandFamilyTreeFamily[], parents: string[]) => {
    for (const node of nodes) {
      const nextParents = [...parents, familyKey(node.id)];

      if (node.title.toLowerCase().includes(searchTerm)) {
        nextParents.forEach((key) => expanded.add(key));
      }

      if (node.children?.length) {
        visit(node.children, nextParents);
      }
    }
  };

  visit(families, []);
  return [...expanded];
}

export function buildSelectedPathKeys(
  families: BrandFamilyTreeFamily[],
  selectedFamilyId?: string | null,
) {
  if (!selectedFamilyId) {
    return [];
  }

  const keys: string[] = [];

  const visit = (nodes: BrandFamilyTreeFamily[], parents: string[]) => {
    for (const node of nodes) {
      const nextParents = [...parents, familyKey(node.id)];

      if (node.id === selectedFamilyId) {
        keys.push(...nextParents);
        return true;
      }

      if (node.children?.length && visit(node.children, nextParents)) {
        return true;
      }
    }

    return false;
  };

  visit(families, []);
  return keys;
}

export function buildExpandedKeys(params: {
  families: BrandFamilyTreeFamily[];
  selectedFamilyId?: string | null;
  rawSearchTerm: string;
  userExpandedKeys: string[];
}) {
  const rootExpandedKeys = params.families.map((family) => familyKey(family.id));
  const selectedPathKeys = buildSelectedPathKeys(params.families, params.selectedFamilyId);
  const searchExpandedKeys = buildSearchExpandedKeys(params.families, params.rawSearchTerm);
  const searchTerm = params.rawSearchTerm.trim();

  return [
    ...new Set<string>([
      ...rootExpandedKeys,
      ...selectedPathKeys,
      ...(searchTerm ? searchExpandedKeys : params.userExpandedKeys),
    ]),
  ];
}
