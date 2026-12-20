"use client";

import Link from "next/link";

import { ClampedTextTooltip } from "@/components/page/shared/clamped-text-tooltip";
import { NewsAnalyticsSection } from "@/components/page/news/news-analytics-section";
import { NewsDiscussionPanel } from "@/components/page/news/news-discussion-panel";
import { NewsDetailTabs } from "@/components/page/news/news-detail-tabs";
import { CommodityCondition } from "@/components/page/shared/commodity-condition";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { OccupationTags, useUserTypeNames } from "@/components/page/shared/occupation-tags";
import { PageIntro } from "@/components/page/shared/page-intro";
import { SectionCard } from "@/components/page/shared/section-card";
import { StatusChip } from "@/components/page/shared/status-chip";
import {
  formatPrice,
  formatRelativeDate,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  EntityExperienceBundle,
  EntityRecord,
  NewsAnalyticsBundle,
  formatDateLabel,
  resolveEntityId,
  resolveEntityImages,
} from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";
import {
  readBuyingConditions,
  readNestedName,
  readNewsSocialMetrics,
} from "./news-detail-page.helpers";

type NewsDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  analytics: NewsAnalyticsBundle;
  experiences: EntityExperienceBundle | null;
  currentView: "overview" | "discussion" | "analytics";
  isPreview?: boolean;
};

export function NewsDetailPage({
  entityId,
  entity,
  analytics,
  experiences,
  currentView,
  isPreview = false,
}: NewsDetailPageProps) {
  const { locale } = useLocale();
  const messages = getNewsDetailMessages(locale);
  const title =
    entity && typeof entity.title === "string" ? entity.title : messages.page.titleFallback;
  const images = resolveEntityImages(entity);
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : messages.page.descriptionFallback;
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
  const price = entity ? formatPrice(entity.price) : null;
  const shipping = entity ? formatPrice(entity.shipping) : null;
  const formalPrice = entity ? formatPrice(entity.formal_price) : null;
  const link = entity ? toSafeHttpUrl(entity.link) : null;
  const { viewCount, commentCount, likeCount, watchings, avgRating, reviewCount } =
    readNewsSocialMetrics(entity);
  const discussionCount = commentCount;
  const updated =
    entity && typeof entity.updated_at === "string"
      ? formatDateLabel(entity.updated_at)
      : null;
  const updatedRelative =
    entity && typeof entity.updated_at === "string"
      ? formatRelativeDate(entity.updated_at)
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
  const auth = useAuth();
  const viewerType =
    typeof auth.profile?.type === "string" ? auth.profile.type : null;
  const userTypeNames = useUserTypeNames(buyingConditions.length > 0);
  const expired = entity && "expired" in entity ? Boolean(entity.expired) : false;
  const ymmv = entity && "YMMV" in entity ? Boolean(entity.YMMV) : false;
  const savings =
    entity && typeof entity.formal_price === "number" && typeof entity.price === "number"
      ? formatPrice(entity.formal_price - entity.price)
      : null;
  const authorId =
    entity && typeof entity.User === "object" && entity.User
      ? resolveEntityId(entity.User as EntityRecord, "")
      : "";
  const activeTab = currentView === "analytics" ? "analytics" : "discussion";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const heroStats = [
    { label: "interested", value: watchings.toLocaleString(), kind: "interested" },
    {
      label: "rating",
      value: avgRating !== null ? avgRating.toFixed(2) : messages.page.noMetricValue,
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
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-[var(--sm-radius-md)] border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>{messages.page.unpublishedBanner}</span>
          </div>
        </div>
      ) : null}
      <PageIntro
        eyebrow={messages.page.eyebrow}
        title={<ClampedTextTooltip text={title} />}
        subtitle={<DetailHeroStats stats={heroStats} entityId={entityId} entityType="news" />}
        aside={
          <div className="text-left lg:min-w-[15rem] lg:text-right">
            {formalPrice ? (
              <p className="text-base text-[#6da7ab] line-through">{formalPrice}</p>
            ) : null}
            <p className="text-4xl font-semibold tracking-[-0.04em] text-[#06363d] sm:text-[2.7rem]">
              {price ?? messages.page.noPrice}
            </p>
            {entity?.bulk_deal ? (
              <p className="mt-1 text-sm font-medium text-[#2f6f74]">
                {messages.page.pricePerUnitLabel}
              </p>
            ) : null}
            {entity?.bulk_deal && typeof entity.bulk_quantity === "number" ? (
              <p className="mt-1 text-sm text-[#2f6f74]">
                {messages.page.buyQuantityHint(entity.bulk_quantity)}
              </p>
            ) : null}
            <p className="mt-1 text-base text-[#2f6f74]">
              {shipping
                ? messages.page.shippingLabel(shipping)
                : messages.page.freeShipping}
            </p>
            {savings ? (
              <p className="mt-2 text-sm font-semibold text-[#00a3a8]">
                {messages.page.saveLabel(savings)}
              </p>
            ) : null}
          </div>
        }
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_24rem] xl:items-stretch">
        <div className="min-w-0">
          <div className="sm-card flex h-full flex-col overflow-hidden">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div className="grid gap-px overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-border)] md:grid-cols-4">
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {messages.page.meta.brand}
                  </p>
                  {brandName && brandId ? (
                    <Link
                      href={`/brand-detail/${brandId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {brandName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{messages.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {messages.page.meta.item}
                  </p>
                  {itemName && itemId ? (
                    <Link
                      href={`/item-detail/${itemId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {itemName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{messages.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {messages.page.meta.soldBy}
                  </p>
                  {siteName && siteId ? (
                    <Link
                      href={`/site-detail/${siteId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {siteName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{messages.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {messages.page.meta.condition}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <CommodityCondition condition={conditionName} />
                    {ymmv ? (
                      <StatusChip
                        label={messages.conditions.ymmv.label}
                        emoji="⚠️"
                        description={messages.conditions.ymmv.description}
                        className="border-[#d8eeee] bg-white text-[#007c83]"
                      />
                    ) : null}
                    {expired ? (
                      <StatusChip
                        label={messages.conditions.expired.label}
                        emoji="⏰"
                        description={messages.conditions.expired.description}
                        className="border-[#f3c9c9] bg-[#fff4f4] text-[#b44949]"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {messages.page.meta.lastUpdated}
                  </p>
                  <p className="mt-2">
                    {updated ?? messages.page.meta.unknown}
                    {updatedRelative ? ` (${updatedRelative})` : ""}
                    {created && updated !== created ? messages.page.meta.postedSince(created) : ""}
                  </p>
                </div>
                {buyingConditions.length > 0 ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {messages.page.meta.buyingConditions}
                    </p>
                    <OccupationTags
                      conditions={buyingConditions}
                      viewerType={viewerType}
                      names={userTypeNames}
                      locale={locale}
                      className="mt-3 flex flex-wrap gap-2"
                    />
                  </div>
                ) : null}
                {eventName ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {messages.page.meta.event}
                    </p>
                    <p className="mt-2">{eventName}</p>
                  </div>
                ) : null}
              </div>

              <SectionCard className="flex-1 p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                  {messages.page.meta.description}
                </p>
                <MarkdownContent
                  content={description}
                  className="mt-4 max-w-none text-[#24484e]"
                />
              </SectionCard>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="sm-card flex h-full flex-col overflow-hidden">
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
                  priority
                  className="h-full"
                  frameClassName="flex min-h-[20rem] items-center justify-center bg-white p-5"
                  imageClassName="max-h-[18rem]"
                  emptyClassName="min-h-[20rem] bg-slate-50"
                  emptyLabel={messages.page.noImage}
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
                    className="flex w-full items-center justify-center rounded-[var(--sm-radius-md)] border border-[#00b3b3] bg-[#00b3b3]/95 px-4 py-3 text-base font-semibold !text-white transition hover:border-[#00989b] hover:bg-[#00989b]"
                  >
                    {messages.page.cta.goToDeal}
                  </a>
                ) : (
                  <EmptyStateCard className="border-[#cbeff0] bg-[#f4fcfc] px-4 py-4 leading-6 text-[#3d7177]">
                    {messages.page.cta.noOutboundLink}
                  </EmptyStateCard>
                )}
              </div>

              <SectionCard className="bg-[linear-gradient(180deg,#fbffff,#f1fbfb)]">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-6">
                    <span className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {messages.page.meta.postedBy}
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
                        {messages.page.meta.unknown}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm leading-6 text-[#5f99a0]">
                      {created ? <span>{messages.page.meta.postedOn(created)}</span> : null}
                      {expired ? (
                        <StatusChip
                          label={messages.conditions.expired.label}
                          emoji="⏰"
                          description={messages.conditions.expired.description}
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
                        requestActionLabel={messages.page.reportIssue}
                        showExpiredToggle
                      />
                    ) : null}
                  </div>
                </div>
              </SectionCard>
            </div>
          </div>
        </div>
      </div>

      {showInteractivePanels ? (
        <div className="sm-card p-6">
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
