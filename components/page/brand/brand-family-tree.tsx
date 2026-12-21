"use client";

import React from "react";
import { Input, Tree } from "antd";
import { useRouter } from "next/navigation";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { DataNode } from "antd/es/tree";
import {
  buildBrandFamilyPath,
  buildBrandFamilySelectionHref,
  buildExpandedKeys,
  familyKey,
} from "./brand-family-tree.helpers";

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

export function BrandFamilyTree({
  entityId,
  families,
  selectedFamilyId,
}: BrandFamilyTreeProps) {
  const router = useRouter();
  const locale = useLocaleOrDefault();
  const taxonomyMessages = getAppMessages(locale).taxonomy;
  const [searchValue, setSearchValue] = React.useState("");
  const [userExpandedKeys, setUserExpandedKeys] = React.useState<string[]>([]);

  const searchTerm = searchValue.trim().toLowerCase();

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
                router.push(buildBrandFamilySelectionHref(entityId, selectedFamilyId, family.id), {
                  scroll: false,
                });
              }}
              onKeyDown={(event) => {
                if (event.key !== "Enter" && event.key !== " ") {
                  return;
                }

                event.preventDefault();
                event.stopPropagation();
                router.push(buildBrandFamilySelectionHref(entityId, selectedFamilyId, family.id), {
                  scroll: false,
                });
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

  const expandedKeys = React.useMemo(() => {
    return buildExpandedKeys({
      families,
      selectedFamilyId,
      rawSearchTerm: searchValue,
      userExpandedKeys,
    });
  }, [families, searchValue, selectedFamilyId, userExpandedKeys]);

  return (
    <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-4">
      <Input.Search
        placeholder={taxonomyMessages.searchFamily}
        aria-label={taxonomyMessages.searchFamily}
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
            ? buildBrandFamilySelectionHref(entityId, selectedFamilyId, familyId)
            : null;
          if (href) {
            router.push(href, { scroll: false });
          }
        }}
        className={[
          "[&_.ant-tree-list-holder-inner]:gap-1",
          "[&_.ant-tree-node-content-wrapper]:rounded-[var(--sm-radius-sm)]",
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
