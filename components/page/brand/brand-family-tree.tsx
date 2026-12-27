"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input, Tree } from "antd";
import type { DataNode } from "antd/es/tree";
import { useRouter } from "next/navigation";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import type { BrandFamilyNode } from "./brand-detail-helpers";
import {
  buildBrandFamilySelectionHref,
  buildExpandedKeys,
  buildSelectedPathKeys,
  familyKey,
} from "./brand-family-tree.helpers";

type BrandFamilyTreeProps = {
  entityId: string;
  families: BrandFamilyNode[];
  selectedFamilyId?: string | null;
};

type BrandTreeDataNode = Omit<DataNode, "children"> & {
  familyId: string;
  children: BrandTreeDataNode[];
};

function collectAllFamilyKeys(families: BrandFamilyNode[]): string[] {
  const keys: string[] = [];
  for (const family of families) {
    keys.push(familyKey(family.id));
    if (family.children.length) {
      keys.push(...collectAllFamilyKeys(family.children));
    }
  }
  return keys;
}

function buildTreeData(families: BrandFamilyNode[], searchTerm: string): BrandTreeDataNode[] {
  return families.flatMap((family) => {
    const index = family.title.toLowerCase().indexOf(searchTerm);
    const children = buildTreeData(family.children, searchTerm);
    if (index < 0 && !children.length) return [];

    return [
      {
        key: familyKey(family.id),
        title:
          searchTerm && index >= 0 ? (
            <span>
              {family.title.slice(0, index)}
              <mark className="rounded-[2px] bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]">
                {family.title.slice(index, index + searchTerm.length)}
              </mark>
              {family.title.slice(index + searchTerm.length)}
            </span>
          ) : (
            family.title
          ),
        familyId: family.id,
        children,
      },
    ];
  });
}

export function BrandFamilyTree({
  entityId,
  families,
  selectedFamilyId,
}: BrandFamilyTreeProps) {
  const router = useRouter();
  const locale = useLocaleOrDefault();
  const taxonomyMessages = getAppMessages(locale).taxonomy;
  const uiMessages = getCommonMessages(locale).ui;
  const [searchValue, setSearchValue] = useState("");
  const [expandMode, setExpandMode] = useState<"default" | "all" | "none">("default");
  const searchTerm = searchValue.trim().toLowerCase();
  const treeData = useMemo(() => buildTreeData(families, searchTerm), [families, searchTerm]);
  const allFamilyKeys = useMemo(() => collectAllFamilyKeys(families), [families]);
  const hasNestedFamilies = useMemo(
    () => families.some((family) => family.children.length > 0),
    [families],
  );
  const defaultExpandedKeys =
    expandMode === "all"
      ? allFamilyKeys
      : expandMode === "none"
        ? []
        : searchTerm
          ? buildExpandedKeys({
              families,
              selectedFamilyId,
              rawSearchTerm: searchTerm,
              userExpandedKeys: [],
            })
          : buildSelectedPathKeys(families, selectedFamilyId);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <Input
          placeholder={taxonomyMessages.searchFamily}
          aria-label={taxonomyMessages.searchFamily}
          prefix={<SearchOutlined aria-hidden="true" />}
          allowClear
          value={searchValue}
          onChange={(event) => setSearchValue(event.target.value)}
          className="flex-1"
        />
        {hasNestedFamilies ? (
          <button
            type="button"
            onClick={() =>
              setExpandMode((prev) => (prev === "all" ? "none" : "all"))
            }
            className="shrink-0 cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
          >
            {expandMode === "all" ? uiMessages.collapse : uiMessages.expand}
          </button>
        ) : null}
      </div>

      {treeData.length ? (
        <div className="md:max-h-[34rem] md:overflow-y-auto md:pr-1">
          <Tree<BrandTreeDataNode>
            key={`${searchTerm}:${expandMode}`}
            aria-label={uiMessages.productFamiliesAria}
            blockNode
            showLine
            defaultExpandedKeys={defaultExpandedKeys}
            selectedKeys={selectedFamilyId ? [familyKey(selectedFamilyId)] : []}
            treeData={treeData}
            onSelect={(_, { node }) => {
              router.push(
                buildBrandFamilySelectionHref(entityId, selectedFamilyId, node.familyId),
                {
                  scroll: false,
                },
              );
            }}
            className={[
              "min-w-0 [&_.ant-tree-node-content-wrapper]:py-1 [&_.ant-tree-title]:wrap-anywhere",
              "[&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[var(--sm-surface-tint)]!",
              "[&_.ant-tree-treenode-selected_.ant-tree-title]:font-semibold",
              "[&_.ant-tree-treenode-selected_.ant-tree-title]:text-[var(--sm-link)]",
            ].join(" ")}
          />
        </div>
      ) : (
        <p role="status" className="text-sm text-[var(--sm-text-muted)]">
          {taxonomyMessages.noMatches}
        </p>
      )}
    </div>
  );
}
