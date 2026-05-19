"use client";

import React from "react";
import { Input, Tree } from "antd";
import { useRouter } from "next/navigation";
import type { DataNode } from "antd/es/tree";

type BrandFamilyTreeFamily = {
  id: string;
  title: string;
  children?: BrandFamilyTreeFamily[];
};

type BrandFamilyTreeProps = {
  entityId: string;
  families: BrandFamilyTreeFamily[];
  selectedFamilyId?: string | null;
};

type BrandTreeDataNode = DataNode & {
  href?: string;
  familyId?: string;
  children?: BrandTreeDataNode[];
};

function buildBrandFamilyPath(
  entityId: string,
  familyId: string,
) {
  const parts = ["brand-detail", encodeURIComponent(entityId), "family", encodeURIComponent(familyId)];
  return `/${parts.join("/")}`;
}

function buildBrandRootPath(entityId: string) {
  return `/brand-detail/${encodeURIComponent(entityId)}`;
}

function familyKey(familyId: string) {
  return `family:${familyId}`;
}

export function BrandFamilyTree({
  entityId,
  families,
  selectedFamilyId,
}: BrandFamilyTreeProps) {
  const router = useRouter();
  const [searchValue, setSearchValue] = React.useState("");
  const [userExpandedKeys, setUserExpandedKeys] = React.useState<string[]>([]);

  const searchTerm = searchValue.trim().toLowerCase();

  const searchExpandedKeys = React.useMemo(() => {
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
  }, [families, searchTerm]);

  const treeData = React.useMemo<BrandTreeDataNode[]>(
    () =>
      families.map(function buildNode(family): BrandTreeDataNode {
        const familyChildren: BrandTreeDataNode[] = family.children?.map(buildNode) ?? [];
        const index = searchTerm ? family.title.toLowerCase().indexOf(searchTerm) : -1;
        const textBlock =
          index >= 0
            ? (
              <span>
                {family.title.slice(0, index)}
                <span className="bg-[#dff7f7] font-semibold text-[#0b7178]">
                  {family.title.slice(index, index + searchTerm.length)}
                </span>
                {family.title.slice(index + searchTerm.length)}
              </span>
            )
            : family.title;

        return {
          key: familyKey(family.id),
          title: (
            <span
              role="link"
              tabIndex={0}
              className="block cursor-pointer"
              onClick={(event) => {
                event.preventDefault();
                event.stopPropagation();
                router.push(
                  selectedFamilyId === family.id
                    ? buildBrandRootPath(entityId)
                    : buildBrandFamilyPath(entityId, family.id),
                  { scroll: false },
                );
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") {
                  return;
                }

                event.preventDefault();
                event.stopPropagation();
                router.push(
                  selectedFamilyId === family.id
                    ? buildBrandRootPath(entityId)
                    : buildBrandFamilyPath(entityId, family.id),
                  { scroll: false },
                );
              }}
            >
              {textBlock}
            </span>
          ),
          href: buildBrandFamilyPath(entityId, family.id),
          familyId: family.id,
          children: familyChildren,
        };
      }),
    [entityId, families, router, searchTerm, selectedFamilyId],
  );

  const selectedKeys = React.useMemo(() => {
    if (selectedFamilyId) {
      return [familyKey(selectedFamilyId)];
    }

    return [];
  }, [selectedFamilyId]);

  const selectedPathKeys = React.useMemo(() => {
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
  }, [families, selectedFamilyId]);

  const rootExpandedKeys = React.useMemo(
    () => families.map((family) => familyKey(family.id)),
    [families],
  );

  const expandedKeys = React.useMemo(() => {
    const merged = new Set<string>([
      ...rootExpandedKeys,
      ...selectedPathKeys,
      ...(searchTerm ? searchExpandedKeys : userExpandedKeys),
    ]);
    return [...merged];
  }, [rootExpandedKeys, searchExpandedKeys, searchTerm, selectedPathKeys, userExpandedKeys]);

  return (
    <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-4">
      <Input.Search
        placeholder="Search product family"
        allowClear
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        className="mb-3"
      />
      <Tree
        blockNode
        autoExpandParent
        selectedKeys={selectedKeys}
        expandedKeys={expandedKeys}
        onExpand={(keys) => setUserExpandedKeys(keys.map(String))}
        treeData={treeData}
        onSelect={(_, info) => {
          const familyId =
            typeof (info.node as { familyId?: unknown }).familyId === "string"
              ? ((info.node as { familyId?: string }).familyId ?? null)
              : null;
          const href = familyId
            ? selectedFamilyId === familyId
              ? buildBrandRootPath(entityId)
              : buildBrandFamilyPath(entityId, familyId)
            : null;
          if (href) {
            router.push(href, { scroll: false });
          }
        }}
        className={[
          "[&_.ant-tree-list-holder-inner]:gap-1",
          "[&_.ant-tree-node-content-wrapper]:rounded-none",
          "[&_.ant-tree-node-content-wrapper]:px-2",
          "[&_.ant-tree-node-content-wrapper]:py-1.5",
          "[&_.ant-tree-node-content-wrapper]:text-sm",
          "[&_.ant-tree-node-content-wrapper]:font-medium",
          "[&_.ant-tree-node-content-wrapper]:text-[#33585f]",
          "[&_.ant-tree-node-content-wrapper:hover]:bg-[#eefbfb]",
          "[&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[#dff7f7]",
          "[&_.ant-tree-switcher]:text-[#76a8ae]",
        ].join(" ")}
      />
    </div>
  );
}
