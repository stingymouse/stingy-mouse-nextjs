"use client";

import { useMemo, useState } from "react";
import { ArrowRightOutlined, SearchOutlined } from "@ant-design/icons";
import { Input, Tree } from "antd";
import type { DataNode } from "antd/es/tree";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
import {
  formatPrice,
  readAverageRating,
  readNumber,
} from "@/components/page/shared/entity-detail-format";
import {
  filterTree,
  taxonomyNodeKey,
  type TaxonomyTreeNode,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { useAuthOrGuest } from "@/components/providers/auth-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import {
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  resolveNestedEntity,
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
  popularNews?: EntityRecord[];
  recentNews?: EntityRecord[];
  overviewStatus?: "loading" | "error";
};

type CategoryTreeDataNode = Omit<DataNode, "children"> & {
  categoryId: string;
  children: CategoryTreeDataNode[];
};

function collectAllKeys(nodes: TaxonomyTreeNode[]): string[] {
  const keys: string[] = [];
  for (const node of nodes) {
    keys.push(taxonomyNodeKey(node.id));
    if (node.children.length) {
      keys.push(...collectAllKeys(node.children));
    }
  }
  return keys;
}

function toTreeData(nodes: TaxonomyTreeNode[], searchTerm: string): CategoryTreeDataNode[] {
  return nodes.map((node) => {
    const index = searchTerm ? node.name.toLowerCase().indexOf(searchTerm) : -1;
    const title =
      searchTerm && index >= 0 ? (
        <span>
          {node.name.slice(0, index)}
          <mark className="rounded-[2px] bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]">
            {node.name.slice(index, index + searchTerm.length)}
          </mark>
          {node.name.slice(index + searchTerm.length)}
        </span>
      ) : (
        node.name
      );

    return {
      key: taxonomyNodeKey(node.id),
      title,
      categoryId: node.id,
      children: toTreeData(node.children, searchTerm),
    };
  });
}

type SiteCategoriesCopy = ReturnType<
  typeof getEntityDetailMessages
>["siteDetail"]["categories"];

function DealSpotlightGrid({
  deals,
  emptyMessage,
  variant,
  copy,
}: {
  deals: EntityRecord[];
  emptyMessage: string;
  variant: "popular" | "recent";
  copy: SiteCategoriesCopy;
}) {
  if (!deals.length) {
    return (
      <p className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-6 text-sm text-[var(--sm-text-muted)]">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {deals.slice(0, 6).map((deal, index) => {
        const id = resolveEntityId(deal, "");
        const title = resolveEntityTitle(
          deal,
          formatMessage(copy.dealFallback, { index: index + 1 }),
        );
        const image = resolveEntityImage(deal);
        const price = readNumber(
          typeof deal.price === "string" ? deal.price.trim() || null : deal.price,
        );
        const formalPrice = readNumber(
          typeof deal.formal_price === "string"
            ? deal.formal_price.trim() || null
            : deal.formal_price,
        );
        const savingsPercent = computeSavingsPercent(price, formalPrice);
        const views = readNumber(deal.count ?? deal.page_view);
        const rating = readAverageRating(deal, "rating");
        const item = resolveNestedEntity(deal, "Item");
        const itemName = item ? resolveEntityTitle(item, "") : "";
        const href = id ? `/news-detail/${encodeURIComponent(id)}` : null;

        const cardContent = (
          <article className="flex h-full flex-col overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] transition group-hover:-translate-y-0.5 group-hover:border-[var(--sm-brand-500)] group-hover:shadow-sm">
            <div className="flex aspect-[16/10] items-center justify-center bg-[var(--sm-surface-subtle)] p-3">
              <EntityImage
                src={image}
                alt={title}
                className="max-h-full max-w-full object-contain transition duration-300 group-hover:scale-105"
                fallback={
                  <EntityImagePlaceholder className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--sm-text-muted)]" />
                }
              />
            </div>
            <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
              <div>
                <h4 className="line-clamp-2 text-sm leading-5 font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                  {title}
                </h4>
                {itemName ? (
                  <p className="mt-1 truncate text-xs text-[var(--sm-text-muted)]">
                    {itemName}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sm-border-subtle)] pt-2 text-xs">
                {price !== null ? (
                  <span className="sm-numeral font-bold text-[var(--sm-text)]">
                    {formatPrice(price)}
                    {savingsPercent ? (
                      <span className="ml-1.5 rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--sm-accent-emerald)]">
                        -{savingsPercent}%
                      </span>
                    ) : null}
                  </span>
                ) : variant === "popular" && views !== null ? (
                  <span className="sm-numeral font-semibold text-[var(--sm-text-secondary)]">
                    {formatMessage(copy.viewsCount, {
                      count: views.toLocaleString(),
                    })}
                  </span>
                ) : (
                  <span className="text-[var(--sm-text-muted)]">{copy.viewDeal}</span>
                )}

                {rating !== null ? (
                  <span className="sm-numeral rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 font-semibold text-[var(--sm-link)]">
                    ★ {rating.toFixed(1)}
                  </span>
                ) : null}
              </div>
            </div>
          </article>
        );

        return href ? (
          <Link key={id || `deal-${index}`} href={href} prefetch={false} className="group block h-full">
            {cardContent}
          </Link>
        ) : (
          <div key={`deal-${index}`} className="h-full">
            {cardContent}
          </div>
        );
      })}
    </div>
  );
}

export function SiteCategorySection({
  entityId,
  categories,
  selectedCategory,
  selectedItems,
  popularNews = [],
  recentNews = [],
  overviewStatus,
}: SiteCategorySectionProps) {
  const router = useRouter();
  const auth = useAuthOrGuest();
  const canViewCategories = Boolean(auth.user || auth.profile);
  const locale = useLocaleOrDefault();
  const copy = getEntityDetailMessages(locale).siteDetail.categories;
  const [query, setQuery] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [expandMode, setExpandMode] = useState<"default" | "all" | "none">("default");
  const searchTerm = query.trim().toLowerCase();
  const tree = useMemo(() => buildCategoryTree(categories), [categories]);
  const filteredTree = useMemo(() => filterTree(tree, searchTerm), [tree, searchTerm]);
  const treeData = useMemo(
    () => toTreeData(filteredTree, searchTerm),
    [filteredTree, searchTerm],
  );
  const allTreeKeys = useMemo(() => collectAllKeys(tree), [tree]);
  const selectedId = selectedCategory ? resolveEntityId(selectedCategory, "") : null;
  const selectedKeys = selectedId ? [taxonomyNodeKey(selectedId)] : [];

  const filteredItems = useMemo(() => {
    const term = itemFilter.trim().toLowerCase();
    if (!term) {
      return selectedItems;
    }
    return selectedItems.filter((item) =>
      resolveEntityTitle(item, "").toLowerCase().includes(term),
    );
  }, [selectedItems, itemFilter]);

  const treeKey = `${searchTerm}:${expandMode}`;
  const defaultExpandedKeys =
    expandMode === "all" || Boolean(searchTerm)
      ? allTreeKeys
      : expandMode === "none"
        ? []
        : selectedKeys;

  const effectiveSelectedCategory = canViewCategories ? selectedCategory : null;

  return (
    <div
      className={
        canViewCategories
          ? "grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]"
          : "space-y-6"
      }
    >
      {canViewCategories ? (
      <section aria-label={copy.heading} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">{copy.heading}</h2>
            {categories.length > 0 ? (
              <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                {categories.length}
              </span>
            ) : null}
          </div>

          {tree.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                setExpandMode((prev) => (prev === "all" ? "none" : "all"))
              }
              className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
            >
              {expandMode === "all" ? copy.collapseAll : copy.expandAll}
            </button>
          ) : null}
        </div>

        {tree.length ? (
          <div className="space-y-3">
            <Input
              aria-label={copy.searchPlaceholder}
              placeholder={copy.searchPlaceholder}
              prefix={<SearchOutlined aria-hidden="true" />}
              allowClear
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {selectedCategory ? (
              <Link
                href={buildAllCategoriesHref(entityId)}
                prefetch={false}
                className="inline-flex items-center text-xs font-semibold text-[var(--sm-link)] hover:underline"
              >
                {copy.allSpotlightLink}
              </Link>
            ) : null}
            {treeData.length ? (
              <div className="md:max-h-[34rem] md:overflow-y-auto md:pr-1">
                <Tree<CategoryTreeDataNode>
                  key={treeKey}
                  aria-label={copy.heading}
                  blockNode
                  showLine
                  defaultExpandAll={expandMode === "all" || Boolean(searchTerm)}
                  defaultExpandParent
                  defaultExpandedKeys={defaultExpandedKeys}
                  selectedKeys={selectedKeys}
                  treeData={treeData}
                  onSelect={(_, { node, selected }) => {
                    const href = selected
                      ? buildCategoryHref(entityId, node.categoryId)
                      : buildAllCategoriesHref(entityId);
                    router.push(href, { scroll: false });
                  }}
                  className="min-w-0 [&_.ant-tree-node-content-wrapper]:py-1 [&_.ant-tree-title]:wrap-anywhere [&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[var(--sm-surface-tint)]! [&_.ant-tree-treenode-selected_.ant-tree-title]:font-semibold [&_.ant-tree-treenode-selected_.ant-tree-title]:text-[var(--sm-link)]"
                />
              </div>
            ) : (
              <p role="status" className="text-sm text-[var(--sm-text-muted)]">
                {copy.noMatch}
              </p>
            )}
          </div>
        ) : (
          <p className="text-sm text-[var(--sm-text-muted)]">
            {copy.empty}
          </p>
        )}
      </section>
      ) : null}

      <div
        className={
          canViewCategories
            ? "min-w-0 space-y-6 border-t border-[var(--sm-border-subtle)] pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6"
            : "min-w-0 space-y-6"
        }
      >
        {effectiveSelectedCategory ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                  {copy.selectedEyebrow}
                </p>
                <h3 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                  {formatMessage(copy.itemsInCategory, {
                    name: resolveEntityTitle(
                      effectiveSelectedCategory,
                      copy.categoryFallback,
                    ),
                  })}
                  <span className="sm-numeral ml-2 text-sm font-normal text-[var(--sm-text-muted)]">
                    ({selectedItems.length})
                  </span>
                </h3>
                {selectedId ? (
                  <Link
                    href={`/item-categories?cid=${encodeURIComponent(selectedId)}`}
                    prefetch={false}
                    className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    {copy.viewAllAcrossSites}{" "}
                    <ArrowRightOutlined aria-hidden="true" />
                  </Link>
                ) : null}
              </div>

              {selectedItems.length > 3 ? (
                <Input
                  aria-label={copy.filterItemsAria}
                  placeholder={copy.filterItemsPlaceholder}
                  prefix={<SearchOutlined aria-hidden="true" />}
                  allowClear
                  value={itemFilter}
                  onChange={(event) => setItemFilter(event.target.value)}
                  className="max-w-xs"
                />
              ) : null}
            </div>

            {filteredItems.length ? (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {filteredItems.map((item, index) => {
                  const id = resolveEntityId(item);
                  const title = resolveEntityTitle(
                    item,
                    formatMessage(copy.itemFallback, { index: index + 1 }),
                  );
                  const image = resolveEntityImage(item);

                  return (
                    <li key={id}>
                      <Link
                        href={`/item-detail/${encodeURIComponent(id)}`}
                        prefetch={false}
                        className="group block h-full"
                      >
                        <article className="flex h-full items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-2.5 text-sm font-medium wrap-anywhere text-[var(--sm-link)] transition group-hover:border-[var(--sm-brand-500)] group-hover:bg-[var(--sm-surface-subtle)]">
                          {image ? (
                            <EntityImage
                              src={image}
                              alt=""
                              className="size-12 shrink-0 object-contain"
                            />
                          ) : null}
                          <span className="group-hover:underline">{title}</span>
                        </article>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            ) : selectedItems.length > 0 ? (
              <p role="status" className="text-sm text-[var(--sm-text-muted)]">
                {formatMessage(copy.noItemMatch, { query: itemFilter.trim() })}
              </p>
            ) : (
              <p className="text-sm text-[var(--sm-text-muted)]">
                {copy.noCategoryItems}
              </p>
            )}
          </section>
        ) : overviewStatus === "loading" ? (
          <div
            aria-busy="true"
            aria-label={copy.spotlightAria}
            role="status"
            className="space-y-4 motion-safe:animate-pulse"
          >
            <div className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
            <div className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          </div>
        ) : overviewStatus === "error" ? (
          <p className="text-sm text-[var(--sm-text-muted)]">
            {copy.highlightsError}
          </p>
        ) : (
          <>
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                    {copy.trendingEyebrow}
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                    {copy.popularDeals}
                  </h3>
                </div>
                <Link
                  href={`/site-detail/${encodeURIComponent(entityId)}/news?sort=popular`}
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {copy.mostViewed} <ArrowRightOutlined aria-hidden="true" />
                </Link>
              </div>
              <DealSpotlightGrid
                deals={popularNews}
                variant="popular"
                emptyMessage={copy.noPopularDeals}
                copy={copy}
              />
            </section>

            <section className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                    {copy.freshlyPostedEyebrow}
                  </p>
                  <h3 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                    {copy.recentDeals}
                  </h3>
                </div>
                <Link
                  href={`/site-detail/${encodeURIComponent(entityId)}/news`}
                  prefetch={false}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {copy.browseAllDeals} <ArrowRightOutlined aria-hidden="true" />
                </Link>
              </div>
              <DealSpotlightGrid
                deals={recentNews}
                variant="recent"
                emptyMessage={copy.noRecentDeals}
                copy={copy}
              />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
