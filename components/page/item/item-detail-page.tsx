import Link from "next/link";

import { ItemAnalyticsSection } from "@/components/page/item/item-analytics-section";
import { ItemDetailTabs } from "@/components/page/item/item-detail-tabs";
import { ItemDiscussionPanel } from "@/components/page/item/item-discussion-panel";
import {
  ItemNewsPanel,
  ItemResourcesPanel,
} from "@/components/page/item/item-detail-panels";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import {
  formatPrice,
  readAggregateCount,
  readNumber,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import {
  EntityExperienceBundle,
  ItemAnalyticsBundle,
  EntityRecord,
  formatDateLabel,
  getItemRecommend,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  analytics: ItemAnalyticsBundle;
  recommendations: EntityRecord[];
  experiences: EntityExperienceBundle | null;
  newsList: import("@/lib/stingy-mouse-api").ItemNewsListBundle | null;
  currentView: "overview" | "discussion" | "analytics" | "news" | "resources";
  currentNewsPage: number;
  isPreview?: boolean;
};

function readNestedEntity(entity: EntityRecord | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as EntityRecord) : null;
}

function parseResourceLinks(value: unknown) {
  if (typeof value !== "string" || !value.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(value);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed.filter(
      (item): item is { title: string; link: string } =>
        typeof item === "object" &&
        item !== null &&
        "title" in item &&
        typeof item.title === "string" &&
        "link" in item &&
        typeof item.link === "string",
    );
  } catch {
    return [];
  }
}

function looksLikeHtml(value: string) {
  return /<\/?[a-z][\s\S]*>/i.test(value);
}

export function ItemDetailPage({
  entityId,
  entity,
  analytics,
  recommendations,
  experiences,
  newsList,
  currentView,
  currentNewsPage,
  isPreview = false,
}: ItemDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Item detail") : "Item detail";
  const brand = readNestedEntity(entity, "Brand");
  const family = readNestedEntity(entity, "Item_family");
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : "No item description is available yet.";
  const media = resolveEntityImages(entity);
  const social =
    entity && typeof entity.social === "object" && entity.social
      ? (entity.social as EntityRecord)
      : null;
  const year =
    entity &&
    (typeof entity.year === "string" || typeof entity.year === "number")
      ? String(entity.year)
      : null;
  const model = entity && typeof entity.model === "string" ? entity.model : null;
  const barcodeType =
    entity && typeof entity.barcode_type === "string" ? entity.barcode_type : null;
  const barcode = entity && typeof entity.barcode === "string" ? entity.barcode : null;
  const brandId = brand ? resolveEntityId(brand, "") : "";
  const familyId = family ? resolveEntityId(family, "") : "";
  const views =
    social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const rating =
    social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg
      ? readNumber((social.ratings._avg as { rating?: unknown }).rating)
      : null;
  const commentCount = readNumber(social?.commentcount) ?? 0;
  const discussionCount = commentCount;
  const ratingsRecord =
    social && typeof social.ratings === "object" && social.ratings
      ? (social.ratings as EntityRecord)
      : null;
  const reviewCount =
    readAggregateCount(ratingsRecord) ??
    (readNumber(social?.reviewcount) ?? 0);
  const heroStats = [
    {
      label: "watching",
      value: (readNumber(social?.watchings) ?? 0).toLocaleString(),
      kind: "watching",
    },
    {
      label: "rating",
      value: rating !== null ? (rating / 2).toFixed(2) : "N/A",
      kind: "rating",
      count: reviewCount,
    },
    {
      label: "likes",
      value: (readNumber(social?.likecount) ?? 0).toLocaleString(),
      kind: "likes",
    },
    {
      label: "comments",
      value: commentCount.toLocaleString(),
      kind: "comments",
    },
    {
      label: "views",
      value: (views ?? 0).toLocaleString(),
      kind: "views",
    },
  ];
  const activeTab =
    currentView === "analytics"
      ? "analytics"
      : currentView === "news"
        ? "news"
        : currentView === "resources"
          ? "resources"
        : "discussion";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const resources = parseResourceLinks(entity?.resources);
  const dimTargetId = `item-detail-content-${entityId}`;
  const relatedNews =
    entity && Array.isArray(entity.News)
      ? entity.News.filter(
          (entry): entry is EntityRecord => typeof entry === "object" && entry !== null,
        )
      : [];
  const latestNews = relatedNews[0] ?? null;
  const latestNewsId = latestNews ? resolveEntityId(latestNews, "") : "";
  const latestNewsPrice =
    latestNews &&
    typeof latestNews.price === "number" &&
    typeof latestNews.shipping === "number"
      ? formatPrice(
          latestNews.price +
            latestNews.shipping -
            (typeof latestNews.incentive_amount === "number"
              ? latestNews.incentive_amount
              : 0),
        )
      : null;
  const latestNewsUpdated =
    latestNews && typeof latestNews.updated_at === "string"
      ? formatDateLabel(latestNews.updated_at)
      : null;
  const ebayCards = recommendations.slice(0, 6);
  const descriptionBlockClasses = [
    "policy-prose max-w-none overflow-auto text-[15px] leading-7 text-[#24484e]",
    "[&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-y-1",
    "[&_td]:px-4 [&_td]:py-2 [&_td]:align-top",
    "[&_td:nth-child(odd)]:font-semibold [&_td:nth-child(odd)]:text-slate-900",
    "[&_tr:nth-child(odd)]:bg-[#ececec]",
    "[&_a]:text-[#0aa8ae] [&_a]:no-underline hover:[&_a]:underline",
    "[&_p]:my-0 [&_ul]:my-0 [&_ol]:my-0",
  ].join(" ");

  return (
    <section className="relative pt-8 lg:pt-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(180,68,73,0.08)_0,rgba(180,68,73,0.08)_18px,rgba(255,255,255,0.04)_18px,rgba(255,255,255,0.04)_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>This item is unpublished</span>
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
                      images={media}
                      alt={title}
                      fit="contain"
                      className="h-full"
                      frameClassName="flex min-h-[25rem] items-center justify-center border border-[#d4f1f1] bg-white p-5"
                      imageClassName="max-h-[23rem]"
                      emptyClassName="min-h-[25rem] border border-dashed border-[#d4f1f1] bg-[#f7fcfc]"
                    />
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="item"
                        className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-0 shadow-none"
                      />
                    ) : null}
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <h1 className="min-w-0 flex-1 text-3xl font-semibold tracking-[-0.03em] text-slate-900 sm:text-[2.35rem]">
                      {title}
                    </h1>
                    {showInteractivePanels ? (
                      <EntityManagementPanel
                        kind="item"
                        entityId={entityId}
                        entityTitle={title}
                        entity={entity}
                        variant="inline"
                        editorMode="modal"
                        editorClassName="basis-full"
                        dimTargetId={dimTargetId}
                      />
                    ) : null}
                  </div>

                  <div data-edit-dim={dimTargetId}>
                    <div className="mt-3">
                      <DetailHeroStats stats={heroStats} entityId={entityId} entityType="item" />
                    </div>

                    <div className="mt-5 grid gap-px overflow-hidden border border-[#cceff0] bg-[#cceff0] sm:grid-cols-2">
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          Brand
                        </p>
                        {brand && brandId ? (
                          <Link
                            href={`/brand-detail/${brandId}`}
                            className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                          >
                            {resolveEntityTitle(brand, "Brand")}
                          </Link>
                        ) : (
                          <p className="mt-2">Unknown</p>
                        )}
                      </div>
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          Family
                        </p>
                        {family && brandId && familyId ? (
                          <Link
                            href={`/brand-detail/${brandId}/family/${familyId}`}
                            className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                          >
                            {resolveEntityTitle(family, "Family")}
                          </Link>
                        ) : (
                          <p className="mt-2">Unknown</p>
                        )}
                      </div>
                      {(year || model) ? (
                        <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                            Year / Model
                          </p>
                          <div className="mt-2 flex flex-wrap gap-x-3">
                            {year && brandId && familyId ? (
                              <Link
                                href={`/brand-detail/${brandId}/family/${familyId}/${encodeURIComponent(year)}`}
                                className="font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                              >
                                {year}
                              </Link>
                            ) : year ? (
                              <span className="font-semibold text-[#007f88]">{year}</span>
                            ) : null}
                            {model ? <span>{model}</span> : null}
                          </div>
                        </div>
                      ) : null}
                    {barcodeType && barcode ? (
                      <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960]">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                          {barcodeType}
                        </p>
                        <p className="mt-2 font-semibold text-[#007f88]">{barcode}</p>
                      </div>
                    ) : null}
                  </div>
                </div>

                  <div
                    data-edit-dim={dimTargetId}
                    className="flex-1 border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-6"
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                      Description
                    </p>
                    {looksLikeHtml(description) ? (
                      <div
                        className={`${descriptionBlockClasses} mt-4`}
                        dangerouslySetInnerHTML={{ __html: description }}
                      />
                    ) : (
                      <MarkdownContent
                        content={description}
                        className="mt-4 text-[15px] leading-7 text-[#24484e]"
                      />
                    )}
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
              <ItemDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
              {currentView === "analytics"
                ? <ItemAnalyticsSection entity={entity} analytics={analytics} />
                : currentView === "news"
                  ? (
                    <ItemNewsPanel
                      entityId={entityId}
                      newsList={newsList}
                      currentNewsPage={currentNewsPage}
                    />
                  )
                  : currentView === "resources"
                    ? (
                      <ItemResourcesPanel
                        entityId={entityId}
                        latestNews={latestNews}
                        latestNewsId={latestNewsId}
                        latestNewsPrice={latestNewsPrice}
                        latestNewsUpdated={latestNewsUpdated}
                        resources={resources}
                        ebayCards={ebayCards}
                      />
                    )
                    : (
                      <ItemDiscussionPanel
                        entityId={entityId}
                        initialExperiences={experiences}
                      />
                    )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export async function buildItemRecommendations(entity: EntityRecord | null) {
  const name = entity && typeof entity.name === "string" ? entity.name : null;
  if (!name) {
    return [];
  }

  return getItemRecommend(name);
}
