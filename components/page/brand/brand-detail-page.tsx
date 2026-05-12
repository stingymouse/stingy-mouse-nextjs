import Image from "next/image";
import Link from "next/link";
import { Button, Collapse } from "antd";

import { EChartsSurface } from "@/components/charts/echarts-surface";
import { BrandAnalyticsSection } from "@/components/page/brand/brand-analytics-section";
import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { BrandDiscussionPanel } from "@/components/page/brand/brand-discussion-panel";
import { BrandDetailTabs } from "@/components/page/brand/brand-detail-tabs";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { ItemFamilyManagementPanel } from "@/components/page/shared/item-family-management-panel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type BrandDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  families: EntityRecord[];
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  familyItems: EntityRecord[];
  experiences: EntityExperienceBundle | null;
  countData: EntityRecord | null;
  stats: StatsRecord | null;
  latestRatedItems: EntityRecord[];
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  currentView: "info" | "family" | "discussion" | "analytics";
  isPreview?: boolean;
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readPublishedState(record: Record<string, unknown> | null | undefined) {
  const value = record?.published;

  if (value === false || value === 0 || value === "0") {
    return false;
  }

  if (typeof value === "string" && value.trim().toLowerCase() === "false") {
    return false;
  }

  return true;
}

function readString(entity: EntityRecord | null, keys: string[]) {
  if (!entity) {
    return null;
  }

  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readObject(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function readAverageRating(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readAggregateCount(source: EntityRecord | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const count = root ? readNumber(root._count) : null;
  return count !== null ? count : null;
}

function getHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function readTrendPoints(payload: EntityRecord | null) {
  if (
    payload &&
    "default" in payload &&
    typeof payload.default === "object" &&
    payload.default &&
    "timelineData" in payload.default &&
    Array.isArray(payload.default.timelineData)
  ) {
    const timelineData = payload.default.timelineData as EntityRecord[];
    // Filter to only show last 2 years of trend data
    return filterTrendDataToTwoYears(timelineData);
  }

  return [];
}

function filterTrendDataToTwoYears(timelineData: EntityRecord[]) {
  if (!timelineData.length) {
    return timelineData;
  }

  const now = new Date();
  const twoYearsAgo = new Date();
  twoYearsAgo.setFullYear(now.getFullYear() - 2);

  return timelineData.filter((point) => {
    const formattedTime =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;

    if (!formattedTime) {
      return false;
    }

    // Parse "Jan 2020" or "Jan 1, 2020" format
    try {
      // Try parsing as "Mon Year" or "Mon D, Year"
      const date = new Date(formattedTime);
      return !Number.isNaN(date.getTime()) && date >= twoYearsAgo;
    } catch {
      return false;
    }
  });
}

function buildTrendOption(payload: EntityRecord | null) {
  const points = readTrendPoints(payload);
  if (!points.length) {
    return null;
  }

  const labels: string[] = [];
  const values: number[] = [];

  for (const point of points) {
    const label =
      "formattedTime" in point && typeof point.formattedTime === "string"
        ? point.formattedTime
        : null;
    const rawValue =
      "value" in point && Array.isArray(point.value)
        ? point.value[0]
        : "formattedValue" in point && Array.isArray(point.formattedValue)
          ? point.formattedValue[0]
          : null;
    const numericValue =
      typeof rawValue === "number"
        ? rawValue
        : typeof rawValue === "string"
          ? Number(rawValue.replace(/[^\d.-]/g, ""))
          : null;

    if (label && numericValue !== null && Number.isFinite(numericValue)) {
      labels.push(label);
      values.push(numericValue);
    }
  }

  if (!labels.length) {
    return null;
  }

  return {
    grid: {
      top: 16,
      left: 24,
      right: 12,
      bottom: 24,
      containLabel: true,
    },
    tooltip: {
      trigger: "axis",
    },
    xAxis: {
      type: "category",
      boundaryGap: false,
      data: labels,
      axisLabel: {
        color: "#5f99a0",
      },
    },
    yAxis: {
      type: "value",
      axisLabel: {
        color: "#5f99a0",
      },
      splitLine: {
        lineStyle: {
          color: "#d9f0f0",
        },
      },
    },
    series: [
      {
        data: values,
        type: "bar",
        barMaxWidth: 28,
        itemStyle: {
          color: "#4dbfc5",
        },
      },
    ],
  } satisfies Record<string, unknown>;
}

function readKeywordArticles(payload: EntityRecord | null) {
  if (payload && "articles" in payload && Array.isArray(payload.articles)) {
    return payload.articles as EntityRecord[];
  }

  return [];
}

function buildBrandPath(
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

type BrandFamilyNode = {
  id: string;
  title: string;
  children: BrandFamilyNode[];
};

function buildBrandFamilyTree(families: EntityRecord[]) {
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

function renderItemCards(
  items: EntityRecord[],
  emptyMessage: string,
  options?: { compact?: boolean },
) {
  const compact = options?.compact ?? false;

  if (!items.length) {
    return (
      <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={compact ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3" : "grid gap-4 sm:grid-cols-2 xl:grid-cols-3"}>
      {items.map((item, index) => {
        const id = resolveEntityId(item, `item-${index + 1}`);
        const title = resolveEntityTitle(item, `Item ${index + 1}`);
        const image =
          Array.isArray(item.media) && typeof item.media[0] === "string"
            ? item.media[0]
            : null;
        const year =
          "year" in item &&
          (typeof item.year === "number" || typeof item.year === "string")
            ? String(item.year)
            : null;

        return (
          <Link
            key={id}
            href={`/item-detail/${encodeURIComponent(id)}`}
            className={[
              "group overflow-hidden border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]",
              compact ? "shadow-[0_12px_28px_rgba(0,179,179,0.08)]" : "",
            ].join(" ")}
          >
            <div
              className={[
                "overflow-hidden bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]",
                compact ? "aspect-[1.2/0.9]" : "aspect-[1.15/1]",
              ].join(" ")}
            >
              {image ? (
                <Image
                  src={image}
                  alt={title}
                  width={420}
                  height={365}
                  unoptimized
                  className={[
                    "h-full w-full transition duration-500 group-hover:scale-105",
                    compact ? "object-contain p-4" : "object-cover",
                  ].join(" ")}
                />
              ) : (
                <div
                  className={[
                    "flex h-full items-center justify-center font-medium uppercase tracking-[0.2em] text-[#007c83]",
                    compact ? "text-xs" : "text-sm",
                  ].join(" ")}
                >
                  StingyMouse
                </div>
              )}
            </div>
            <div className={compact ? "space-y-2 p-4" : "space-y-3 p-5"}>
              <div>
                <h3 className={compact ? "text-base font-semibold text-slate-900" : "text-lg font-semibold text-slate-900"}>
                  {title}
                </h3>
                {year ? (
                  <p className={compact ? "mt-1 text-xs leading-5 text-slate-600" : "mt-2 text-sm leading-6 text-slate-600"}>
                    Year {year}
                  </p>
                ) : null}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function renderInfoPanel(
  entityId: string,
  entity: EntityRecord | null,
  families: EntityRecord[],
  popularItems: EntityRecord[],
  latestItems: EntityRecord[],
) {
  const familyTree = buildBrandFamilyTree(families);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Product families</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            Browse this brand&apos;s product families and explore related items.
          </p>
          {families.length > 0 ? (
            <div className="mt-5">
              <BrandFamilyTree
                entityId={entityId}
                families={familyTree}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No product families are available for this brand yet.
            </div>
          )}
        </div>

        <div className="space-y-8">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">Popular items</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              Popular products people are paying attention to across this brand.
            </p>
            <div className="mt-5">
              {renderItemCards(popularItems, "No popular brand items are available yet.", {
                compact: true,
              })}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-semibold text-slate-900">Latest items</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              The latest published items under this brand.
            </p>
            <div className="mt-5">
              {renderItemCards(latestItems, "No latest brand items are available yet.", {
                compact: true,
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function renderFamilyPanel(
  entityId: string,
  families: EntityRecord[],
  selectedFamilyId: string | null,
  selectedYear: string | null,
  familyItems: EntityRecord[],
) {
  const familyTree = buildBrandFamilyTree(families);
  const activeFamilyId =
    selectedFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null);
  const visibleItems = [...familyItems].sort((left, right) => {
    const leftYear =
      "year" in left && (typeof left.year === "number" || typeof left.year === "string")
        ? Number(left.year)
        : Number.NEGATIVE_INFINITY;
    const rightYear =
      "year" in right && (typeof right.year === "number" || typeof right.year === "string")
        ? Number(right.year)
        : Number.NEGATIVE_INFINITY;

    if (leftYear !== rightYear) {
      return rightYear - leftYear;
    }

    return resolveEntityTitle(left, "").localeCompare(resolveEntityTitle(right, ""));
  });
  const itemsByYear = visibleItems.reduce<Record<string, EntityRecord[]>>((acc, item) => {
    const year =
      "year" in item && (typeof item.year === "number" || typeof item.year === "string")
        ? String(item.year)
        : "Unknown";
    acc[year] = acc[year] ? [...acc[year], item] : [item];
    return acc;
  }, {});
  const years = Object.keys(itemsByYear).sort((left, right) => {
    if (left === "Unknown") {
      return 1;
    }

    if (right === "Unknown") {
      return -1;
    }

    return Number(right) - Number(left);
  });
  const initialYear = selectedYear && itemsByYear[selectedYear] ? selectedYear : (years[0] ?? null);

  return (
    <div className="space-y-8">
      <div className="grid gap-6 xl:grid-cols-[17rem_minmax(0,1fr)]">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Choose a family</h3>
          {families.length > 0 ? (
            <div className="mt-5">
              <BrandFamilyTree
                entityId={entityId}
                families={familyTree}
                selectedFamilyId={activeFamilyId}
              />
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No families are available for this brand yet.
            </div>
          )}
        </div>

        <div className="min-w-0">
          {activeFamilyId ? (
            visibleItems.length > 0 ? (
              <div>
                <h3 className="text-lg font-semibold text-slate-900">Items</h3>
                <div className="mt-5">
                  <Collapse
                    accordion
                    defaultActiveKey={initialYear ? [initialYear] : undefined}
                    items={years.map((year) => ({
                      key: year,
                      label: year === "Unknown" ? "Unknown year" : `Year ${year}`,
                      children: renderItemCards(
                        itemsByYear[year] ?? [],
                        "No items are available for this family yet.",
                        { compact: true },
                      ),
                    }))}
                    className={[
                      "overflow-hidden border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)]",
                      "[&_.ant-collapse-content-box]:p-5",
                      "[&_.ant-collapse-header]:!items-center",
                      "[&_.ant-collapse-header]:!px-5",
                      "[&_.ant-collapse-header]:!py-4",
                      "[&_.ant-collapse-header-text]:text-sm",
                      "[&_.ant-collapse-header-text]:font-semibold",
                      "[&_.ant-collapse-header-text]:text-[#274f56]",
                      "[&_.ant-collapse-item]:border-[#d4f1f1]",
                      "[&_.ant-collapse-item:last-child]:border-b-0",
                    ].join(" ")}
                  />
                </div>
              </div>
            ) : (
              <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
                No items are available for the selected family yet.
              </div>
            )
          ) : null}
        </div>
      </div>
    </div>
  );
}

export function BrandDetailPage({
  entityId,
  entity,
  families,
  popularItems,
  latestItems,
  selectedFamilyId,
  selectedYear,
  familyItems,
  experiences,
  countData,
  stats,
  latestRatedItems,
  trendData,
  keywordNews,
  currentView,
  isPreview = false,
}: BrandDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Brand detail") : "Brand detail";
  const images = resolveEntityImages(entity);
  const url = readString(entity, ["url"]);
  const href = getHref(url);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const crunchbaseTitle = readString(entity, ["crunchbase_query_title"]);
  const wikiHref = wikiTitle
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
    : null;
  const crunchbaseHref = crunchbaseTitle
    ? `https://www.crunchbase.com/organization/${encodeURIComponent(crunchbaseTitle)}`
    : title
      ? `https://www.crunchbase.com/organization/${encodeURIComponent(title.toLowerCase())}`
      : null;
  const trendOption = buildTrendOption(trendData);
  const recentArticles = readKeywordArticles(keywordNews).slice(0, 8);
  const social = readObject(entity, "social");
  const siteRating = readAverageRating(social, "ratings");
  const views = readObject(social, "views");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readAggregateCount(social, "ratings") ?? (readNumber(social?.reviewcount) ?? 0);
  const viewCount = readNumber(views?.count) ?? 0;
  const discussionCount = comments;
  const dimTargetId = `brand-detail-content-${entityId}`;
  const heroStats = [
    { label: "watching", value: watchers.toLocaleString(), kind: "watching" },
    {
      label: "rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      kind: "rating",
      count: reviews,
    },
    { label: "likes", value: likes.toLocaleString(), kind: "likes" },
    { label: "comments", value: comments.toLocaleString(), kind: "comments" },
    { label: "views", value: viewCount.toLocaleString(), kind: "views" },
  ];
  const activeTab =
    currentView === "discussion"
      ? "discussion"
      : currentView === "analytics"
        ? "analytics"
        : "family";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const familyHref = buildBrandPath(
    entityId,
    "family",
    selectedFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null),
    selectedYear,
  );

  return (
    <section className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(180,68,73,0.08)_0,rgba(180,68,73,0.08)_18px,rgba(255,255,255,0.04)_18px,rgba(255,255,255,0.04)_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>This brand is unpublished</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-6">
        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div className="grid gap-6 xl:grid-cols-[24rem_minmax(0,1fr)]">
                <div data-edit-dim={dimTargetId} className="min-w-0">
                  <div className="space-y-4">
                    <EntityImageCarousel
                      images={images}
                      alt={title}
                      fit="contain"
                      className="h-full"
                      frameClassName="flex min-h-[25rem] items-center justify-center border border-[#d4f1f1] bg-white p-5"
                      imageClassName="max-h-[23rem]"
                      emptyClassName="min-h-[25rem] border border-dashed border-[#d4f1f1] bg-[#f7fcfc]"
                      emptyLabel="Brand"
                    />
                    <div className="space-y-3">
                      {crunchbaseHref ? (
                        <Button
                          block
                          href={crunchbaseHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Company Status
                        </Button>
                      ) : null}
                      {wikiHref ? (
                        <Button
                          block
                          href={wikiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Wikipedia
                        </Button>
                      ) : null}
                    </div>
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="brand"
                        className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-0 shadow-none"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="min-w-0 space-y-6">
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <h1 className="min-w-0 flex-1 text-3xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-[2.35rem]">
                        {href ? (
                          <a
                            href={href}
                            target="_blank"
                            rel="noreferrer"
                            className="transition hover:text-[#00a3a8]"
                          >
                            {title}
                          </a>
                        ) : (
                          title
                        )}
                      </h1>
                      {showInteractivePanels ? (
                        <EntityManagementPanel
                          kind="brand"
                          entityId={entityId}
                          entityTitle={title}
                          entity={entity}
                          variant="inline"
                          editorMode="modal"
                          editorClassName="basis-full"
                          dimTargetId={dimTargetId}
                          extraEditorContent={(
                            <ItemFamilyManagementPanel
                              brandId={entityId}
                              families={families}
                              selectedFamilyId={selectedFamilyId}
                            />
                          )}
                        />
                      ) : null}
                    </div>

                    <div data-edit-dim={dimTargetId}>
                      <div className="mt-3">
                        <DetailHeroStats
                          stats={heroStats}
                          entityId={entityId}
                          entityType="brand"
                        />
                      </div>
                    </div>
                  </div>

                    <div data-edit-dim={dimTargetId} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                      <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                          Recent News
                        </p>
                        <div className="mt-4">
                          {recentArticles.length > 0 ? (
                            <ul className="space-y-4">
                              {recentArticles.map((article, index) => {
                                const articleTitle =
                                  "title" in article && typeof article.title === "string"
                                    ? article.title
                                    : `Article ${index + 1}`;
                                const articleUrl =
                                  "url" in article && typeof article.url === "string"
                                    ? article.url
                                    : null;
                                const isExternal = articleUrl && /^https?:\/\//i.test(articleUrl);
                                const articleId = resolveEntityId(article);
                                const articleHref = articleId
                                  ? `/news-detail/${encodeURIComponent(articleId)}`
                                  : null;
                                return (
                                  <li key={index} className="flex gap-3">
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#007f88]" />
                                    <div className="min-w-0">
                                      {isExternal ? (
                                        <a
                                          href={articleUrl!}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-sm font-medium text-slate-900 transition hover:text-[#007f88]"
                                        >
                                          {articleTitle}
                                        </a>
                                      ) : articleHref ? (
                                        <Link
                                          href={articleHref}
                                          className="text-sm font-medium text-slate-900 transition hover:text-[#007f88]"
                                        >
                                          {articleTitle}
                                        </Link>
                                      ) : (
                                        <span className="text-sm font-medium text-slate-900">
                                          {articleTitle}
                                        </span>
                                      )}
                                    </div>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : (
                            <div className="flex min-h-28 items-center justify-center border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-6 text-center text-sm leading-6 text-slate-500">
                              No recent news is available for this brand yet.
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5">
                        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                          Trends
                        </p>
                        <h3 className="mt-2 text-base font-semibold text-slate-900">
                          Google Search
                        </h3>
                        <div className="mt-4">
                          <EChartsSurface
                            option={trendOption}
                            height={320}
                            emptyMessage="Trend data is not available yet for this brand."
                          />
                        </div>
                      </div>
                    </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div
            data-edit-dim={dimTargetId}
            className="border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.10)]"
          >
            {showInteractivePanels ? (
              <BrandDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                familyHref={familyHref}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
              {currentView === "analytics"
                ? (
                  <BrandAnalyticsSection
                    title={title}
                    stats={stats}
                    countData={countData}
                    latestRatedItems={latestRatedItems}
                  />
                )
                : currentView === "discussion"
                  ? (
                    <BrandDiscussionPanel
                      entityId={entityId}
                      initialExperiences={experiences}
                    />
                  )
                  : currentView === "family"
                    ? renderFamilyPanel(
                        entityId,
                        families,
                        selectedFamilyId,
                        selectedYear,
                        familyItems,
                      )
                    : renderInfoPanel(entityId, entity, families, popularItems, latestItems)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
