"use client";

import Link from "next/link";
import {
  ClockCircleOutlined,
  ExportOutlined,
  WarningOutlined,
} from "@ant-design/icons";

import { NewsDetailAnalyticsPanel } from "@/components/page/news/news-detail-analytics-panel";
import { NewsDiscussionPanel } from "@/components/page/news/news-discussion-panel";
import { NewsDetailTabs } from "@/components/page/news/news-detail-tabs";
import { computeSavingsPercent } from "@/components/page/news/news-feed-item";
import { NewsPriceLowBadges } from "@/components/page/news/news-price-low-badges";
import {
  NewsProgramPriceSummary,
  NewsProgramTagsBanner,
  useEffectiveSalesTax,
  useNewsPrograms,
} from "@/components/page/news/news-program-pricing";
import { ClampedTextTooltip } from "@/components/page/shared/clamped-text-tooltip";
import { CommodityCondition } from "@/components/page/shared/commodity-condition";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { UnpublishedEntityOverlay } from "@/components/page/shared/unpublished-entity-overlay";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { OccupationTags, useUserTypeNames } from "@/components/page/shared/occupation-tags";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StatusChip } from "@/components/page/shared/status-chip";
import {
  formatPrice,
  formatRelativeDate,
  readNumber,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  computeProgramAdjustedPricing,
  normalizeCardNetworks,
} from "@/lib/program-pricing";
import {
  EntityExperienceBundle,
  EntityRecord,
  NewsAnalyticsBundle,
  formatDateLabel,
  resolveEntityId,
  resolveEntityImages,
} from "@/lib/stingy-mouse-api";
import { cn, toSafeHttpUrl } from "@/lib/utils";
import {
  readBuyingConditions,
  readNestedName,
  readNewsSocialMetrics,
} from "./news-detail-page.helpers";

type NewsDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  initialAnalytics?: NewsAnalyticsBundle | null;
  experiences: EntityExperienceBundle | null;
  currentView: "overview" | "discussion" | "analytics";
  isPreview?: boolean;
};

type SpecTileProps = {
  label: string;
  className?: string;
  children: React.ReactNode;
};

function SpecTile({ label, className = "", children }: SpecTileProps) {
  return (
    <div
      className={[
        "rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-3.5",
        className,
      ].join(" ")}
    >
      <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
        {label}
      </p>
      <div className="mt-1.5 text-sm leading-6 text-[var(--sm-text)]">
        {children}
      </div>
    </div>
  );
}

export function NewsDetailPage({
  entityId,
  entity,
  initialAnalytics = null,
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
  const numericPrice = entity ? readNumber(entity.price) : null;
  const numericFormalPrice = entity ? readNumber(entity.formal_price) : null;
  const numericShipping = entity ? readNumber(entity.shipping) : null;
  const price = numericPrice !== null ? formatPrice(numericPrice) : null;
  const shipping = numericShipping !== null ? formatPrice(numericShipping) : null;
  const formalPrice = numericFormalPrice !== null ? formatPrice(numericFormalPrice) : null;
  const savings =
    numericFormalPrice !== null &&
    numericPrice !== null &&
    numericFormalPrice > numericPrice
      ? formatPrice(numericFormalPrice - numericPrice)
      : null;
  const savingsPercent = computeSavingsPercent(numericPrice, numericFormalPrice);
  const link = entity ? toSafeHttpUrl(entity.link) : null;
  const { viewCount, commentCount, likeCount, avgRating, reviewCount } =
    readNewsSocialMetrics(entity);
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
  const isDiscussion =
    entity && "is_discussion" in entity ? Boolean(entity.is_discussion) : false;
  const showPriceAside = !isDiscussion || numericPrice !== null || formalPrice !== null;
  const authorId =
    entity && typeof entity.User === "object" && entity.User
      ? resolveEntityId(entity.User as EntityRecord, "")
      : "";
  const activeTab = currentView === "analytics" ? "analytics" : "description";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const { matchingPrograms, joinedProgramIds } = useNewsPrograms({
    siteId,
    brandId,
    enabled: showInteractivePanels,
  });
  const {
    salesTax: userSalesTax,
    applyZipcode,
    savingZip,
    zipError,
  } = useEffectiveSalesTax({ enabled: showInteractivePanels });
  const siteAcceptedCardNetworks = normalizeCardNetworks(
    entity && typeof entity.Site === "object" && entity.Site
      ? (entity.Site as Record<string, unknown>).accepted_card_networks
      : null,
  );
  const programPricing = computeProgramAdjustedPricing({
    basePrice: numericPrice,
    shipping: numericShipping,
    taxRatePercent: userSalesTax?.totalRate ?? null,
    matchingPrograms,
    joinedProgramIds,
    acceptedCardNetworks: siteAcceptedCardNetworks,
  });
  const hasProgramDiscount =
    numericPrice !== null && programPricing.programDiscountAmount > 0;
  const displayedPrice = hasProgramDiscount
    ? formatPrice(programPricing.adjustedItemPrice)
    : price;
  const effectiveSavingsPercent = hasProgramDiscount
    ? computeSavingsPercent(
        programPricing.adjustedItemPrice,
        numericFormalPrice ?? numericPrice,
      )
    : savingsPercent;
  const heroStats = [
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
  const visitSource = link ? (
    <a
      href={link}
      target="_blank"
      rel="noreferrer"
      data-button-link="true"
      className={cn(
        "inline-flex max-w-full items-center justify-center gap-1.5 rounded-[var(--sm-radius-md)] text-center leading-tight font-bold transition",
        expired
          ? "border border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] no-underline hover:bg-[var(--sm-surface)] hover:text-[var(--sm-text)]"
          : "sm-btn-primary",
        isPreview
          ? "w-full px-4 py-3 text-sm shadow-xs"
          : "min-h-11 px-2.5 py-1.5 text-xs shadow-sm hover:shadow-md min-[360px]:text-sm sm:min-w-40 sm:gap-2.5 sm:px-5 sm:text-base",
      )}
    >
      <span className="min-w-0 wrap-anywhere">{messages.page.cta.goToDeal(siteName?.trim())}</span>
      <ExportOutlined
        aria-hidden="true"
        className={cn("shrink-0 text-xs", !isPreview && "hidden min-[360px]:inline-flex sm:text-sm")}
      />
    </a>
  ) : null;
  const tabHeaderAction =
    showInteractivePanels || visitSource ? (
      <div className="mb-2 flex flex-wrap items-center justify-end gap-2">
        {showInteractivePanels ? (
          <EntitySocialActions entityId={entityId} entityType="news" inline />
        ) : null}
        {visitSource}
      </div>
    ) : null;

  return (
    <section className="relative space-y-6">
      {!isPublished ? (
        <UnpublishedEntityOverlay
          message={messages.page.unpublishedBanner}
          className="rounded-[var(--sm-radius-lg)]"
        />
      ) : null}

      {expired ? (
        <div
          role="status"
          data-testid="expired-deal-banner"
          className="flex items-start gap-3 rounded-[var(--sm-radius-lg)] border border-rose-300 bg-rose-50 px-4 py-3.5 text-rose-900 shadow-xs dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-100"
        >
          <span className="mt-0.5 inline-flex shrink-0 items-center rounded-[var(--sm-radius-sm)] bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-white dark:bg-rose-500">
            {messages.conditions.expired.label}
          </span>
          <p className="m-0 text-sm font-medium leading-6">
            {messages.conditions.expired.description}
          </p>
        </div>
      ) : null}

      <PageIntro
        eyebrow={isDiscussion ? messages.page.discussionEyebrow : messages.page.eyebrow}
        title={
          <span className={expired ? "line-through text-[var(--sm-text-muted)]" : undefined}>
            <ClampedTextTooltip text={title} />
          </span>
        }
        subtitle={<DetailHeroStats stats={heroStats} entityId={entityId} entityType="news" />}
        aside={
          showPriceAside ? (
            <div
              className={cn(
                "sm-numeral w-full rounded-[var(--sm-radius-lg)] border px-5 py-4 lg:min-w-[16rem] lg:text-right",
                expired
                  ? "border-dashed border-rose-300/80 bg-slate-100/85 opacity-85 shadow-none dark:border-rose-800/60 dark:bg-slate-900/75"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface)] shadow-xs",
              )}
            >
            <div className="flex flex-wrap items-center gap-2 lg:justify-end">
              {expired ? (
                <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-rose-600 px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-[0.08em] text-white dark:bg-rose-500">
                  {messages.conditions.expired.label}
                </span>
              ) : null}
              {formalPrice ? (
                <span className="text-sm font-medium text-[var(--sm-text-muted)] line-through">
                  {formalPrice}
                </span>
              ) : null}
              {hasProgramDiscount && price && price !== formalPrice ? (
                <span className="text-sm font-medium text-[var(--sm-text-muted)] line-through">
                  {price}
                </span>
              ) : null}
              {effectiveSavingsPercent ? (
                <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-accent-emerald)]">
                  -{effectiveSavingsPercent}%
                </span>
              ) : null}
            </div>

            <div className="relative mt-1 grid grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_auto]">
              <p
                className={cn(
                  "col-start-1 row-start-1 text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl lg:col-start-2",
                  expired
                    ? "line-through text-[var(--sm-text-muted)]"
                    : "text-[var(--sm-text)]",
                )}
              >
                {displayedPrice ?? messages.page.noPrice}
              </p>
              {numericPrice !== null ? (
                <NewsPriceLowBadges
                  tags={entity?.price_low_tags}
                  labels={messages.page.priceLowTags}
                  priceOverlay
                />
              ) : null}
            </div>

            {entity?.bulk_deal ? (
              <p className="mt-1 text-xs font-semibold text-[var(--sm-link)]">
                {messages.page.pricePerUnitLabel}
              </p>
            ) : null}
            {entity?.bulk_deal && typeof entity.bulk_quantity === "number" ? (
              <p className="mt-0.5 text-xs text-[var(--sm-text-secondary)]">
                {messages.page.buyQuantityHint(entity.bulk_quantity)}
              </p>
            ) : null}

            <p className="mt-1.5 text-sm font-medium text-[var(--sm-text-secondary)]">
              {shipping
                ? messages.page.shippingLabel(shipping)
                : messages.page.freeShipping}
            </p>

            {savings ? (
              <p className="mt-1.5 text-xs font-bold text-[var(--sm-accent-emerald)]">
                {messages.page.saveLabel(savings)}
              </p>
            ) : null}

            <NewsProgramPriceSummary
              numericPrice={numericPrice}
              pricing={programPricing}
              salesTax={userSalesTax}
              onApplyZipcode={applyZipcode}
              savingZip={savingZip}
              zipError={zipError}
            />
          </div>
          ) : undefined
        }
        compact
      />

      <NewsDetailTabs
        entityId={entityId}
        activeTab={activeTab}
        headerAction={tabHeaderAction}
        analyticsPanel={
          <NewsDetailAnalyticsPanel
            key={`${entityId}:${itemId}:${siteId}`}
            entity={entity}
            initialAnalytics={initialAnalytics}
          />
        }
        isPreview={isPreview}
      >
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_23rem] xl:items-stretch">
          <div className="min-w-0">
            <div className={`flex h-full flex-col gap-6${isPreview ? " sm-card p-5 sm:p-6" : ""}`}>
              <div className="grid gap-3 md:grid-cols-4">
                {!isDiscussion || (brandName && brandId) ? (
                  <SpecTile label={messages.page.meta.brand} className="md:col-span-1">
                    {brandName && brandId ? (
                      <Link
                        href={`/brand-detail/${brandId}`}
                        className="inline-block font-semibold text-[var(--sm-link)] transition hover:underline"
                      >
                        {brandName}
                      </Link>
                    ) : (
                      <span className="font-medium text-[var(--sm-text-muted)]">
                        {messages.page.meta.unknown}
                      </span>
                    )}
                  </SpecTile>
                ) : null}

                {!isDiscussion || (itemName && itemId) ? (
                  <SpecTile label={messages.page.meta.item} className="md:col-span-3">
                    {itemName && itemId ? (
                      <Link
                        href={`/item-detail/${itemId}`}
                        className="inline-block font-semibold text-[var(--sm-link)] transition hover:underline"
                      >
                        {itemName}
                      </Link>
                    ) : (
                      <span className="font-medium text-[var(--sm-text-muted)]">
                        {messages.page.meta.unknown}
                      </span>
                    )}
                  </SpecTile>
                ) : null}

                {!isDiscussion || (siteName && siteId) ? (
                  <SpecTile label={messages.page.meta.soldBy} className="md:col-span-1">
                    {siteName && siteId ? (
                      <Link
                        href={`/site-detail/${siteId}`}
                        className="inline-block font-semibold text-[var(--sm-link)] transition hover:underline"
                      >
                        {siteName}
                      </Link>
                    ) : (
                      <span className="font-medium text-[var(--sm-text-muted)]">
                        {messages.page.meta.unknown}
                      </span>
                    )}
                  </SpecTile>
                ) : null}

                {!isDiscussion || conditionName || ymmv || expired ? (
                  <SpecTile label={messages.page.meta.condition} className="md:col-span-1">
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <CommodityCondition condition={conditionName} />
                      {ymmv ? (
                        <StatusChip
                          label={messages.conditions.ymmv.label}
                          icon={<WarningOutlined />}
                          description={messages.conditions.ymmv.description}
                          className="border-amber-200/90 bg-amber-50/90 text-amber-800 dark:border-amber-500/35 dark:bg-amber-500/15 dark:text-amber-300"
                        />
                      ) : null}
                      {expired ? (
                        <StatusChip
                          label={messages.conditions.expired.label}
                          icon={<ClockCircleOutlined />}
                          description={messages.conditions.expired.description}
                          className="border-[var(--sm-accent-coral)]/35 bg-[var(--sm-accent-coral)]/10 text-[var(--sm-accent-coral)]"
                        />
                      ) : null}
                    </div>
                  </SpecTile>
                ) : null}

                <SpecTile
                  label={messages.page.meta.lastUpdated}
                  className={
                    isDiscussion && !siteName && !conditionName && !ymmv && !expired
                      ? "md:col-span-4"
                      : "md:col-span-2"
                  }
                >
                  <p className="text-[var(--sm-text-secondary)]">
                    {updated ?? messages.page.meta.unknown}
                    {updatedRelative ? ` (${updatedRelative})` : ""}
                    {created && updated !== created
                      ? messages.page.meta.postedSince(created)
                      : ""}
                  </p>
                </SpecTile>

                {buyingConditions.length > 0 ? (
                  <SpecTile
                    label={messages.page.meta.buyingConditions}
                    className={eventName ? "md:col-span-3" : "md:col-span-4"}
                  >
                    <OccupationTags
                      conditions={buyingConditions}
                      viewerType={viewerType}
                      names={userTypeNames}
                      locale={locale}
                      className="mt-1 flex flex-wrap gap-2"
                    />
                  </SpecTile>
                ) : null}

                {eventName ? (
                  <SpecTile
                    label={messages.page.meta.event}
                    className={buyingConditions.length > 0 ? "md:col-span-1" : "md:col-span-4"}
                  >
                    <span className="font-semibold text-[var(--sm-text)]">{eventName}</span>
                  </SpecTile>
                ) : null}
              </div>

              {showInteractivePanels ? (
                <NewsProgramTagsBanner
                  numericPrice={numericPrice}
                  pricing={programPricing}
                />
              ) : null}

              <div className="flex-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface)] p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-text-muted)]">
                  {messages.page.meta.description}
                </p>
                <MarkdownContent
                  content={description}
                  className="mt-3.5 max-w-none text-[var(--sm-text-secondary)]"
                />
              </div>
            </div>
          </div>

          <div className="min-w-0">
            <div className="sm-card flex h-full flex-col overflow-hidden">
              <div className="border-b border-[var(--sm-border-subtle)]">
                <EntityImageCarousel
                  images={images}
                  alt={title}
                  fit="contain"
                  priority
                  className="h-full"
                  frameClassName="flex min-h-[19rem] items-center justify-center bg-[var(--sm-surface-subtle)] p-5"
                  imageClassName="max-h-[17rem]"
                  emptyClassName="min-h-[19rem] bg-[var(--sm-surface-subtle)]"
                  emptyLabel={messages.page.noImage}
                />
              </div>

              <div className="flex flex-1 flex-col gap-4 p-5">
                {isPreview ? visitSource : null}
                {!link && !isDiscussion ? (
                  <EmptyStateCard className="px-4 py-4">
                    {messages.page.cta.noOutboundLink}
                  </EmptyStateCard>
                ) : null}

                <div className="mt-auto rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4">
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-sm leading-6">
                      <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
                        {messages.page.meta.postedBy}
                      </span>
                      {authorName ? (
                        authorId ? (
                          <Link
                            href={`/user/${authorId}`}
                            className="font-semibold text-[var(--sm-link)] transition hover:underline"
                          >
                            {authorName}
                          </Link>
                        ) : (
                          <span className="font-semibold text-[var(--sm-text)]">
                            {authorName}
                          </span>
                        )
                      ) : (
                        <span className="font-semibold text-[var(--sm-text-muted)]">
                          {messages.page.meta.unknown}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--sm-text-muted)]">
                        {created ? <span>{messages.page.meta.postedOn(created)}</span> : null}
                        {expired ? (
                          <StatusChip
                            label={messages.conditions.expired.label}
                            icon={<ClockCircleOutlined />}
                            description={messages.conditions.expired.description}
                            className="border-[var(--sm-accent-coral)]/35 bg-[var(--sm-accent-coral)]/10 text-[var(--sm-accent-coral)]"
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
                </div>
              </div>
            </div>
          </div>
        </div>
      </NewsDetailTabs>

      {showInteractivePanels ? (
        <div className="sm-card p-5 sm:p-6">
          <NewsDiscussionPanel
            entityId={entityId}
            initialExperiences={experiences}
            initialDiscussionCount={commentCount}
          />
        </div>
      ) : null}
    </section>
  );
}
