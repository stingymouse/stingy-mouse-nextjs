"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AppstoreOutlined,
  ArrowRightOutlined,
  SearchOutlined,
  UnorderedListOutlined,
} from "@ant-design/icons";
import { Input, Select, Tree } from "antd";
import type { DataNode } from "antd/es/tree";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  NewsFeedItem,
  mapNewsRecordToFeedProps,
} from "@/components/page/news/news-feed-item";
import { NewsPriceLowBadges } from "@/components/page/news/news-price-low-badges";
import { EntityImage } from "@/components/page/shared/entity-image";
import { OccupationTags, useUserTypeNames } from "@/components/page/shared/occupation-tags";
import {
  filterTree,
  taxonomyNodeKey,
  type TaxonomyTreeNode,
} from "@/components/page/taxonomy/taxonomy-tree.helpers";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { useAuthOrGuest } from "@/components/providers/auth-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getIntlLocale, type SupportedLocale } from "@/i18n/locale";
import {
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  type EntityRecord,
  type NewsPostTypeFilter,
} from "@/lib/stingy-mouse-api";
import {
  buildAllCategoriesHref,
  buildCategoryHref,
  buildCategoryTree,
  filterCategoriesWithSiteItems,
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

type SiteDealSortMode = "popular" | "recent";
type SiteDealViewMode = "grid" | "list";

const SITE_DEALS_VIEW_MODE_STORAGE_KEY = "StingyMouse-News-View-Mode";

function formatLocalizedPrice(value: unknown, locale: SupportedLocale) {
  const numeric =
    typeof value === "number"
      ? value
      : typeof value === "string" && value.trim()
        ? Number(value)
        : Number.NaN;
  if (!Number.isFinite(numeric)) {
    return null;
  }

  return new Intl.NumberFormat(getIntlLocale(locale), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: numeric % 1 === 0 ? 0 : 2,
  }).format(numeric);
}

function formatLocalizedRelativeDate(value: string | null, locale: SupportedLocale) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffDays = Math.round((date.getTime() - Date.now()) / 86_400_000);
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat(getIntlLocale(locale), { numeric: "auto" });

  if (absDays >= 365) return formatter.format(Math.round(diffDays / 365), "year");
  if (absDays >= 30) return formatter.format(Math.round(diffDays / 30), "month");
  if (absDays >= 7) return formatter.format(Math.round(diffDays / 7), "week");
  return formatter.format(diffDays, "day");
}

function DealSpotlightGrid({
  deals,
  emptyMessage,
  viewMode,
  locale,
  viewerType,
  userTypeNames,
}: {
  deals: EntityRecord[];
  emptyMessage: string;
  viewMode: SiteDealViewMode;
  locale: SupportedLocale;
  viewerType: string | null;
  userTypeNames: Record<string, string>;
}) {
  if (!deals.length) {
    return (
      <p className="rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-4 py-6 text-sm text-[var(--sm-text-muted)]">
        {emptyMessage}
      </p>
    );
  }

  const searchMessages = getAppMessages(locale).search;
  const newsDetailMessages = getNewsDetailMessages(locale);

  return (
    <div
      data-news-layout={viewMode}
      className={
        viewMode === "grid"
          ? "grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4"
          : "space-y-2"
      }
    >
      {deals.slice(0, 12).map((deal, index) => {
        const feedProps = mapNewsRecordToFeedProps(deal, {
          fallbackId: `deal-${index + 1}`,
          noImageLabel: searchMessages.noImage,
          viewsSuffix: searchMessages.views,
          shippingPrefix: searchMessages.shipping,
          expiredLabel: newsDetailMessages.conditions.expired.label,
          ymmvLabel: newsDetailMessages.conditions.ymmv.label,
          discussionLabel: newsDetailMessages.page.discussionBadge,
          formatPriceFn: (val) => formatLocalizedPrice(val, locale),
          formatDateFn: (val) => formatLocalizedRelativeDate(val, locale),
          bulkQuantityFormatter: newsDetailMessages.page.buyQuantityHint,
        });

        return (
          <NewsFeedItem
            key={feedProps.id}
            {...feedProps}
            siteName={null}
            siteId=""
            popularityLabel={null}
            layout={viewMode}
            priceLowBadges={
              <NewsPriceLowBadges
                tags={deal.price_low_tags}
                labels={newsDetailMessages.page.priceLowTags}
                singleLine={viewMode === "grid"}
              />
            }
          >
            <OccupationTags
              conditions={deal.buying_condition}
              viewerType={viewerType}
              names={userTypeNames}
              locale={locale}
              className={
                viewMode === "grid"
                  ? "inline-flex shrink-0 flex-nowrap items-center gap-1"
                  : "flex flex-wrap gap-1.5 pt-0.5"
              }
            />
          </NewsFeedItem>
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
  const canViewGlobalCategories = Boolean(auth.user || auth.profile);
  const locale = useLocaleOrDefault();
  const appMessages = getAppMessages(locale);
  const copy = getEntityDetailMessages(locale).siteDetail.categories;
  const viewerType =
    typeof auth.profile?.type === "string" ? auth.profile.type : null;
  const userTypeNames = useUserTypeNames(
    [...popularNews, ...recentNews].some(
      (item) =>
        Array.isArray(item.buying_condition) &&
        item.buying_condition.length > 0,
    ),
  );
  const [query, setQuery] = useState("");
  const [itemFilter, setItemFilter] = useState("");
  const [expandMode, setExpandMode] = useState<"default" | "all" | "none">("default");
  const [dealSort, setDealSort] = useState<SiteDealSortMode>("popular");
  const [dealType, setDealType] = useState<NewsPostTypeFilter>("all");
  const [dealViewMode, setDealViewMode] = useState<SiteDealViewMode>("grid");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem(SITE_DEALS_VIEW_MODE_STORAGE_KEY);
        if (stored === "list" || stored === "grid") {
          setDealViewMode(stored);
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function handleDealViewModeChange(nextMode: SiteDealViewMode) {
    setDealViewMode(nextMode);
    try {
      window.localStorage.setItem(SITE_DEALS_VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  }

  const activeDeals = useMemo(() => {
    const source = dealSort === "popular" ? popularNews : recentNews;
    if (dealType === "all") {
      return source;
    }
    if (dealType === "discussion") {
      return source.filter((entry) => Boolean(entry.is_discussion));
    }
    return source.filter((entry) => !entry.is_discussion);
  }, [dealSort, dealType, popularNews, recentNews]);
  const searchTerm = query.trim().toLowerCase();
  const visibleCategories = useMemo(
    () => filterCategoriesWithSiteItems(categories),
    [categories],
  );
  const tree = useMemo(() => buildCategoryTree(visibleCategories), [visibleCategories]);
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

  return (
    <div className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]">
      <section aria-label={copy.heading} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">{copy.heading}</h2>
            {visibleCategories.length > 0 ? (
              <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                {visibleCategories.length}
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
                  className="min-w-0 [&_.ant-tree-title]:wrap-anywhere [&_.ant-tree-treenode-selected_.ant-tree-node-content-wrapper]:bg-[var(--sm-surface-tint)]! [&_.ant-tree-treenode-selected_.ant-tree-title]:font-semibold [&_.ant-tree-treenode-selected_.ant-tree-title]:text-[var(--sm-link)]"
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

      <div className="min-w-0 space-y-6 border-t border-[var(--sm-border-subtle)] pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        {selectedCategory ? (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                  {copy.selectedEyebrow}
                </p>
                <h3 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                  {formatMessage(copy.itemsInCategory, {
                    name: resolveEntityTitle(
                      selectedCategory,
                      copy.categoryFallback,
                    ),
                  })}
                  <span className="sm-numeral ml-2 text-sm font-normal text-[var(--sm-text-muted)]">
                    ({selectedItems.length})
                  </span>
                </h3>
                {canViewGlobalCategories && selectedId ? (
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
          <section className="space-y-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                  {dealSort === "popular"
                    ? copy.trendingEyebrow
                    : copy.freshlyPostedEyebrow}
                </p>
                <h3 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                  {dealSort === "popular" ? copy.popularDeals : copy.recentDeals}
                </h3>
              </div>

              <div className="flex flex-wrap items-end gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5 shadow-xs">
                <div className="min-w-[9.5rem] flex-1 sm:flex-initial">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {appMessages.filterSort.sort}
                  </p>
                  <Select<SiteDealSortMode>
                    value={dealSort}
                    aria-label={appMessages.filterSort.sort}
                    onChange={(nextSort) => setDealSort(nextSort)}
                    options={[
                      { value: "popular", label: appMessages.filterSort.mostPopular },
                      { value: "recent", label: appMessages.filterSort.newestFirst },
                    ]}
                    className="w-full"
                    popupMatchSelectWidth={false}
                  />
                </div>

                <div
                  aria-hidden="true"
                  className="hidden h-8 w-px self-end bg-[var(--sm-border-subtle)] sm:block"
                />

                <div className="min-w-[9rem] flex-1 sm:flex-initial">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {appMessages.filterSort.type}
                  </p>
                  <Select<NewsPostTypeFilter>
                    value={dealType}
                    aria-label={appMessages.filterSort.type}
                    onChange={(nextType) => setDealType(nextType)}
                    options={[
                      { value: "all", label: appMessages.filterSort.allPosts },
                      { value: "news", label: appMessages.filterSort.newsOnly },
                      {
                        value: "discussion",
                        label: appMessages.filterSort.discussionOnly,
                      },
                    ]}
                    className="w-full"
                    popupMatchSelectWidth={false}
                  />
                </div>

                <div
                  aria-hidden="true"
                  className="hidden h-8 w-px self-end bg-[var(--sm-border-subtle)] sm:block"
                />

                <div className="shrink-0">
                  <p className="mb-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                    {appMessages.filterSort.view}
                  </p>
                  <div
                    role="group"
                    aria-label={appMessages.filterSort.view}
                    className="flex h-8 items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-0.5"
                  >
                    <button
                      type="button"
                      aria-pressed={dealViewMode === "grid"}
                      onClick={() => handleDealViewModeChange("grid")}
                      className={[
                        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                        dealViewMode === "grid"
                          ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                          : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <AppstoreOutlined aria-hidden="true" />
                      <span>{appMessages.filterSort.grid}</span>
                    </button>
                    <button
                      type="button"
                      aria-pressed={dealViewMode === "list"}
                      onClick={() => handleDealViewModeChange("list")}
                      className={[
                        "inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-sm)] px-2.5 text-xs font-semibold transition",
                        dealViewMode === "list"
                          ? "bg-[var(--sm-surface)] text-[var(--sm-link)] shadow-xs"
                          : "text-[var(--sm-text-secondary)] hover:text-[var(--sm-text)]",
                      ].join(" ")}
                    >
                      <UnorderedListOutlined aria-hidden="true" />
                      <span>{appMessages.filterSort.list}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <DealSpotlightGrid
              deals={activeDeals}
              viewMode={dealViewMode}
              locale={locale}
              viewerType={viewerType}
              userTypeNames={userTypeNames}
              emptyMessage={
                dealType === "discussion"
                  ? appMessages.search.noMatchingDiscussions
                  : dealSort === "popular"
                    ? copy.noPopularDeals
                    : copy.noRecentDeals
              }
            />
          </section>
        )}
      </div>
    </div>
  );
}
