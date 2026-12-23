"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input, Tree } from "antd";
import type { DataNode } from "antd/es/tree";
import { useRouter } from "next/navigation";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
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

function buildTreeData(families: BrandFamilyNode[], searchTerm: string): BrandTreeDataNode[] {
  return families.flatMap((family) => {
    const index = family.title.toLowerCase().indexOf(searchTerm);
    const children = buildTreeData(family.children, searchTerm);
    if (index < 0 && !children.length) return [];

    return [{
      key: familyKey(family.id),
      title: searchTerm && index >= 0 ? (
        <span>
          {family.title.slice(0, index)}
          <mark className="bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]">
            {family.title.slice(index, index + searchTerm.length)}
          </mark>
          {family.title.slice(index + searchTerm.length)}
        </span>
      ) : family.title,
      familyId: family.id,
      children,
    }];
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
  const [searchValue, setSearchValue] = useState("");
  const searchTerm = searchValue.trim().toLowerCase();
  const treeData = useMemo(() => buildTreeData(families, searchTerm), [families, searchTerm]);
  const defaultExpandedKeys = searchTerm
    ? buildExpandedKeys({ families, selectedFamilyId, rawSearchTerm: searchTerm, userExpandedKeys: [] })
    : buildSelectedPathKeys(families, selectedFamilyId);

  return (
    <div className="space-y-3">
      <Input
        placeholder={taxonomyMessages.searchFamily}
        aria-label={taxonomyMessages.searchFamily}
        prefix={<SearchOutlined aria-hidden="true" />}
        allowClear
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        className="max-w-sm"
      />
      {treeData.length ? (
        <Tree<BrandTreeDataNode>
          key={searchTerm}
          aria-label="Product families"
          blockNode
          showLine
          defaultExpandedKeys={defaultExpandedKeys}
          selectedKeys={selectedFamilyId ? [familyKey(selectedFamilyId)] : []}
          treeData={treeData}
          onSelect={(_, { node }) => {
            router.push(buildBrandFamilySelectionHref(entityId, selectedFamilyId, node.familyId), {
              scroll: false,
            });
          }}
          className={[
            "min-w-0 max-w-lg [&_.ant-tree-node-content-wrapper]:py-1 [&_.ant-tree-title]:wrap-anywhere",
            "[&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[var(--sm-surface-tint)]!",
            "[&_.ant-tree-treenode-selected_.ant-tree-title]:font-semibold",
            "[&_.ant-tree-treenode-selected_.ant-tree-title]:text-[var(--sm-link)]",
          ].join(" ")}
        />
      ) : (
        <p role="status" className="text-sm text-[var(--sm-text-muted)]">
          {taxonomyMessages.noMatches}
        </p>
      )}
    </div>
  );
}
