import Link from "next/link";

import { ClampedTextTooltip } from "@/components/page/shared/clamped-text-tooltip";
import { NewsAnalyticsSection } from "@/components/page/news/news-analytics-section";
import { NewsDiscussionPanel } from "@/components/page/news/news-discussion-panel";
import { NewsDetailTabs } from "@/components/page/news/news-detail-tabs";
import { CommodityCondition } from "@/components/page/shared/commodity-condition";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StatusChip } from "@/components/page/shared/status-chip";
import { newsDetailEn } from "@/i18n/en/news-detail";
import {
  EntityExperienceBundle,
  EntityRecord,
  NewsAnalyticsBundle,
  formatDateLabel,
  resolveEntityId,
  resolveEntityImages,
} from "@/lib/stingy-mouse-api";

type NewsDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  analytics: NewsAnalyticsBundle;
  experiences: EntityExperienceBundle | null;
  currentView: "overview" | "discussion" | "analytics";
  isPreview?: boolean;
};

function currency(value: unknown) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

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

function readAggregateCount(source: unknown) {
  if (
    typeof source === "object" &&
    source &&
    "_count" in source &&
    typeof source._count === "number"
  ) {
    return source._count;
  }

  return null;
}

function readBuyingConditions(entity: EntityRecord | null) {
  if (!entity || !Array.isArray(entity.buying_condition)) {
    return [];
  }

  return entity.buying_condition.filter(
    (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
  );
}

function formatRelativeTimeLabel(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (absDays >= 365) {
    return formatter.format(Math.round(diffDays / 365), "year");
  }
  if (absDays >= 30) {
    return formatter.format(Math.round(diffDays / 30), "month");
  }
  if (absDays >= 7) {
    return formatter.format(Math.round(diffDays / 7), "week");
  }

  return formatter.format(diffDays, "day");
}

export function NewsDetailPage({
  entityId,
  entity,
  analytics,
  experiences,
  currentView,
  isPreview = false,
}: NewsDetailPageProps) {
  const title =
    entity && typeof entity.title === "string" ? entity.title : newsDetailEn.page.titleFallback;
  const images = resolveEntityImages(entity);
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : newsDetailEn.page.descriptionFallback;
  const itemName = entity ? readNestedName(entity.Item) : null;
  const siteName = entity ? readNestedName(entity.Site) : null;
  const conditionName = entity ? readNestedName(entity.Condition) : null;
  const brandName =
    entity &&
    typeof entity.Item === "object" &&
    entity.Item &&
    "Brand" in entity.Item
      ? readNestedName(entity.Item.Brand)
      : null;
  const authorName = entity ? readNestedName(entity.User) : null;
  const created =
    entity && typeof entity.created_at === "string"
      ? formatDateLabel(entity.created_at)
      : null;
  const price = entity ? currency(entity.price) : null;
  const shipping = entity ? currency(entity.shipping) : null;
  const formalPrice = entity ? currency(entity.formal_price) : null;
  const link =
    entity && typeof entity.link === "string" ? entity.link : null;
  const social =
    entity &&
    typeof entity.social === "object" &&
    entity.social
      ? entity.social
      : null;
  const viewCount =
    social &&
    "views" in social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const commentCount =
    social && "commentcount" in social && typeof social.commentcount === "number"
      ? social.commentcount
      : 0;
  const likeCount =
    social && "likecount" in social ? readNumber(social.likecount) ?? 0 : 0;
  const watchings =
    social && "watchings" in social ? readNumber(social.watchings) ?? 0 : 0;
  const avgRating =
    social &&
    "ratings" in social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg &&
    typeof social.ratings._avg.rating === "number"
      ? social.ratings._avg.rating / 2
      : null;
  const reviewCount =
    (social && "ratings" in social ? readAggregateCount(social.ratings) : null) ??
    (social && "reviewcount" in social
      ? readNumber((social as { reviewcount?: unknown }).reviewcount)
      : null) ??
    0;
  const discussionCount = commentCount;
  const updated =
    entity && typeof entity.updated_at === "string"
      ? formatDateLabel(entity.updated_at)
      : null;
  const updatedRelative =
    entity && typeof entity.updated_at === "string"
      ? formatRelativeTimeLabel(entity.updated_at)
      : null;
  const eventName = entity ? readNestedName(entity.Event) : null;
  const itemId =
    entity && typeof entity.Item === "object" && entity.Item
      ? resolveEntityId(entity.Item as EntityRecord, "")
      : "";
  const siteId =
    entity && typeof entity.Site === "object" && entity.Site
      ? resolveEntityId(entity.Site as EntityRecord, "")
      : "";
  const brandId =
    entity &&
    typeof entity.Item === "object" &&
    entity.Item &&
    "Brand" in entity.Item &&
    typeof entity.Item.Brand === "object" &&
    entity.Item.Brand
      ? resolveEntityId(entity.Item.Brand as EntityRecord, "")
      : "";
  const buyingConditions = readBuyingConditions(entity);
  const expired = entity && "expired" in entity ? Boolean(entity.expired) : false;
  const ymmv = entity && "YMMV" in entity ? Boolean(entity.YMMV) : false;
  const savings =
    entity && typeof entity.formal_price === "number" && typeof entity.price === "number"
      ? currency(entity.formal_price - entity.price)
      : null;
  const authorId =
    entity && typeof entity.User === "object" && entity.User
      ? resolveEntityId(entity.User as EntityRecord, "")
      : "";
  const activeTab = currentView === "analytics" ? "analytics" : "discussion";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const heroStats = [
    { label: "watching", value: watchings.toLocaleString(), kind: "watching" },
    {
      label: "rating",
      value: avgRating !== null ? avgRating.toFixed(2) : newsDetailEn.page.noMetricValue,
      kind: "rating",
      count: reviewCount,
    },
    { label: "likes", value: likeCount.toLocaleString(), kind: "likes" },
    { label: "comments", value: commentCount.toLocaleString(), kind: "comments" },
    { label: "views", value: (viewCount ?? 0).toLocaleString(), kind: "views" },
  ];

  return (
    <section className="relative space-y-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[-2.5rem] -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(180,68,73,0.08)_0,rgba(180,68,73,0.08)_18px,rgba(255,255,255,0.04)_18px,rgba(255,255,255,0.04)_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>This news is unpublished</span>
          </div>
        </div>
      ) : null}
      <PageIntro
        eyebrow={newsDetailEn.page.eyebrow}
        title={<ClampedTextTooltip text={title} />}
        subtitle={<DetailHeroStats stats={heroStats} entityId={entityId} entityType="news" />}
        aside={
          <div className="text-left lg:min-w-[15rem] lg:text-right">
            {formalPrice ? (
              <p className="text-base text-[#6da7ab] line-through">{formalPrice}</p>
            ) : null}
            <p className="text-4xl font-semibold tracking-[-0.04em] text-[#06363d] sm:text-[2.7rem]">
              {price ?? newsDetailEn.page.noPrice}
            </p>
            <p className="mt-1 text-base text-[#2f6f74]">
              {shipping
                ? newsDetailEn.page.shippingLabel(shipping)
                : newsDetailEn.page.freeShipping}
            </p>
            {savings ? (
              <p className="mt-2 text-sm font-semibold text-[#00a3a8]">
                {newsDetailEn.page.saveLabel(savings)}
              </p>
            ) : null}
          </div>
        }
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_24rem] xl:items-stretch">
        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div className="grid gap-px overflow-hidden border border-[#cceff0] bg-[#cceff0] md:grid-cols-4">
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.brand}
                  </p>
                  {brandName && brandId ? (
                    <Link
                      href={`/brand-detail/${brandId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {brandName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.item}
                  </p>
                  {itemName && itemId ? (
                    <Link
                      href={`/item-detail/${itemId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {itemName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.soldBy}
                  </p>
                  {siteName && siteId ? (
                    <Link
                      href={`/site-detail/${siteId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {siteName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.condition}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <CommodityCondition condition={conditionName} />
                    {ymmv ? (
                      <StatusChip
                        label={newsDetailEn.conditions.ymmv.label}
                        emoji="⚠️"
                        description={newsDetailEn.conditions.ymmv.description}
                        className="border-[#d8eeee] bg-white text-[#007c83]"
                      />
                    ) : null}
                    {expired ? (
                      <StatusChip
                        label={newsDetailEn.conditions.expired.label}
                        emoji="⏰"
                        description={newsDetailEn.conditions.expired.description}
                        className="border-[#f3c9c9] bg-[#fff4f4] text-[#b44949]"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.lastUpdated}
                  </p>
                  <p className="mt-2">
                    {updated ?? newsDetailEn.page.meta.unknown}
                    {updatedRelative ? ` (${updatedRelative})` : ""}
                    {created && updated !== created ? newsDetailEn.page.meta.postedSince(created) : ""}
                  </p>
                </div>
                {buyingConditions.length > 0 ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.buyingConditions}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {buyingConditions.map((entry) => (
                        <span
                          key={entry}
                          className="rounded-full border border-[#cbeff0] bg-[#fbffff] px-3 py-1 text-sm font-medium text-[#2a5960]"
                        >
                          {entry}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {eventName ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.event}
                    </p>
                    <p className="mt-2">{eventName}</p>
                  </div>
                ) : null}
              </div>

              <div className="flex-1 border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                  {newsDetailEn.page.meta.description}
                </p>
                <MarkdownContent
                  content={description}
                  className="mt-4 max-w-none text-[#24484e]"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <div>
              {showInteractivePanels ? (
                <EntitySocialActions
                  entityId={entityId}
                  entityType="news"
                />
              ) : null}
              <div>
                <EntityImageCarousel
                  images={images}
                  alt={title}
                  fit="contain"
                  className="h-full"
                  frameClassName="flex min-h-[20rem] items-center justify-center bg-white p-5"
                  imageClassName="max-h-[18rem]"
                  emptyClassName="min-h-[20rem] bg-slate-50"
                  emptyLabel={newsDetailEn.page.noImage}
                />
              </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 p-6">
              <div>
                {link ? (
                  <a
                    href={link}
                    target="_blank"
                    rel="noreferrer"
                    data-button-link="true"
                    style={{
                      backgroundColor: "rgba(0, 179, 179, 0.95)",
                      borderColor: "rgba(0, 179, 179, 0.95)",
                      color: "#ffffff",
                    }}
                    className="flex w-full items-center justify-center border border-[#00b3b3] bg-[#00b3b3]/95 px-4 py-3 text-base font-semibold !text-white transition hover:border-[#00989b] hover:bg-[#00989b]"
                  >
                    {newsDetailEn.page.cta.goToDeal}
                  </a>
                ) : (
                  <div className="rounded-[1.25rem] border border-dashed border-[#cbeff0] bg-[#f4fcfc] px-4 py-4 text-sm leading-6 text-[#3d7177]">
                    {newsDetailEn.page.cta.noOutboundLink}
                  </div>
                )}
              </div>

              <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-6">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.postedBy}
                    </span>
                    {authorName ? (
                      authorId ? (
                        <Link
                          href={`/user/${authorId}`}
                          className="font-semibold text-[#0b5660] transition hover:text-[#008f95]"
                        >
                          {authorName}
                        </Link>
                      ) : (
                        <span className="font-semibold text-[#0b5660]">{authorName}</span>
                      )
                    ) : (
                      <span className="font-semibold text-[#0b5660]">
                        {newsDetailEn.page.meta.unknown}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm leading-6 text-[#5f99a0]">
                      {created ? <span>{newsDetailEn.page.meta.postedOn(created)}</span> : null}
                      {expired ? (
                        <StatusChip
                          label={newsDetailEn.conditions.expired.label}
                          emoji="⏰"
                          description={newsDetailEn.conditions.expired.description}
                          className="border-[#f3c9c9] bg-[#fff4f4] text-[#b44949]"
                        />
                      ) : null}
                    </div>

                    {showInteractivePanels ? (
                      <EntityManagementPanel
                        kind="news"
                        entityId={entityId}
                        entityTitle={title}
                        entity={entity}
                        variant="inline"
                        editorMode="modal"
                        actionSize="small"
                        requestActionLabel="Report issue"
                        showExpiredToggle
                      />
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showInteractivePanels ? (
        <div className="border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
          <NewsDetailTabs
            entityId={entityId}
            activeTab={activeTab}
            initialDiscussionCount={discussionCount}
          />

          <div className="mt-6">
            {activeTab === "discussion" ? (
              <NewsDiscussionPanel entityId={entityId} initialExperiences={experiences} />
            ) : (
              <NewsAnalyticsSection entity={entity} analytics={analytics} />
            )}
          </div>
        </div>
      ) : null}
    </section>
  );
}
