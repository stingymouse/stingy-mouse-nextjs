"use client";

import { useMemo, useState } from "react";
import { SearchOutlined } from "@ant-design/icons";
import { Input, Tree } from "antd";
import type { DataNode } from "antd/es/tree";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { EntityImage } from "@/components/page/shared/entity-image";
import {
  filterTree,
  taxonomyNodeKey,
  type TaxonomyTreeNode,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";
import {
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import {
  buildAllCategoriesHref,
  buildCategoryHref,
  buildCategoryTree,
} from "./site-category-section.helpers";

type SiteCategorySectionProps = {
  entityId: string;
  categories: EntityRecord[];
  selectedCategory: EntityRecord | null;
  selectedItems: EntityRecord[];
};

type CategoryTreeDataNode = Omit<DataNode, "children"> & {
  categoryId: string;
  children: CategoryTreeDataNode[];
};

function toTreeData(nodes: TaxonomyTreeNode[]): CategoryTreeDataNode[] {
  return nodes.map((node) => ({
    key: taxonomyNodeKey(node.id),
    title: node.name,
    categoryId: node.id,
    children: toTreeData(node.children),
  }));
}

export function SiteCategorySection({
  entityId,
  categories,
  selectedCategory,
  selectedItems,
}: SiteCategorySectionProps) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const searchTerm = query.trim().toLowerCase();
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const treeData = useMemo(() => toTreeData(filterTree(tree, searchTerm)), [tree, searchTerm]);
  const selectedId = selectedCategory ? resolveEntityId(selectedCategory, "") : null;
  const selectedKeys = selectedId ? [taxonomyNodeKey(selectedId)] : [];

  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold text-[var(--sm-text)]">Categories</h2>

      {tree.length ? (
        <div className="space-y-3">
          <Input
            aria-label="Search categories"
            placeholder="Search categories"
            prefix={<SearchOutlined aria-hidden="true" />}
            allowClear
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="max-w-sm"
          />
          {treeData.length ? (
            <Tree<CategoryTreeDataNode>
              key={searchTerm}
              aria-label="Categories"
              blockNode
              showLine
              defaultExpandAll={Boolean(searchTerm)}
              defaultExpandParent
              defaultExpandedKeys={selectedKeys}
              selectedKeys={selectedKeys}
              treeData={treeData}
              onSelect={(_, { node, selected }) => {
                const href = selected
                  ? buildCategoryHref(entityId, node.categoryId)
                  : buildAllCategoriesHref(entityId);
                router.push(href, { scroll: false });
              }}
              className="min-w-0 max-w-lg [&_.ant-tree-node-content-wrapper]:py-1 [&_.ant-tree-title]:wrap-anywhere [&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[var(--sm-surface-tint)]! [&_.ant-tree-treenode-selected_.ant-tree-title]:font-semibold [&_.ant-tree-treenode-selected_.ant-tree-title]:text-[var(--sm-link)]"
            />
          ) : (
            <p role="status" className="text-sm text-[var(--sm-text-muted)]">
              No categories match your search.
            </p>
          )}
        </div>
      ) : (
        <p className="text-sm text-[var(--sm-text-muted)]">
          No categories are available for this site yet.
        </p>
      )}

      {selectedCategory ? (
        <div className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-4">
          <h3 className="font-semibold text-[var(--sm-text)]">
            Items in {resolveEntityTitle(selectedCategory, "Category")}
          </h3>
          {selectedItems.length ? (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {selectedItems.map((item, index) => {
                const id = resolveEntityId(item);
                const title = resolveEntityTitle(item, `Item ${index + 1}`);
                const image = resolveEntityImage(item);

                return (
                  <li key={id}>
                    <Link
                      href={`/item-detail/${encodeURIComponent(id)}`}
                      prefetch={false}
                      className="flex h-full items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] px-3 py-2 text-sm font-medium wrap-anywhere text-[var(--sm-link)] hover:bg-[var(--sm-surface-subtle)] hover:underline"
                    >
                      {image ? (
                        <EntityImage src={image} alt="" className="size-12 shrink-0 object-contain" />
                      ) : null}
                      {title}
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-[var(--sm-text-muted)]">
              No published items are linked to this category yet.
            </p>
          )}
        </div>
      ) : null}
    </section>
  );
}
