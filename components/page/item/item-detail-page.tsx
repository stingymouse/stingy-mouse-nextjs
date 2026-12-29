import Link from "next/link";

import { ItemDetailAnalyticsPanel } from "@/components/page/item/item-detail-analytics-panel";
import { ItemDetailBodyTabs } from "@/components/page/item/item-detail-body-tabs";
import {
  ItemDetailNewsPanel,
  ItemDetailResourcesPanel,
} from "@/components/page/item/item-detail-data-panels";
import { ItemDiscussionHeading } from "@/components/page/item/item-discussion-heading";
import { ItemDiscussionPanel } from "@/components/page/item/item-discussion-panel";
import {
  ItemNewsPanel,
  ItemResourcesPanel,
} from "@/components/page/item/item-detail-panels";
import { ItemScrapingPanel } from "@/components/page/item/item-scraping-panel";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { readPublishedState } from "@/components/page/shared/entity-detail-format";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { UnpublishedEntityOverlay } from "@/components/page/shared/unpublished-entity-overlay";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { SanitizedHtmlContent } from "@/components/page/shared/sanitized-html-content";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  buildItemHeroStats,
  buildLatestItemNewsSummary,
  looksLikeHtml,
  parseResourceLinks,
  readItemSocialSummary,
  readNestedEntity,
} from "./item-detail-page.helpers";
import {
  EntityExperienceBundle,
  ItemAnalyticsBundle,
  EntityRecord,
  getItemRecommend,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type ItemDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  analytics: ItemAnalyticsBundle | null;
  recommendations: EntityRecord[] | null;
  experiences: EntityExperienceBundle | null;
  newsList: import("@/lib/stingy-mouse-api").ItemNewsListBundle | null;
  currentView:
    | "overview"
    | "discussion"
    | "analytics"
    | "news"
    | "resources"
    | "scraping";
  currentNewsPage: number;
  isPreview?: boolean;
  showScrapingTab?: boolean;
  locale?: SupportedLocale;
};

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
  showScrapingTab = false,
  locale = "en",
}: ItemDetailPageProps) {
  const itemCopy = getEntityDetailMessages(locale).itemDetail;
  const title = entity
    ? resolveEntityTitle(entity, itemCopy.titleFallback)
    : itemCopy.titleFallback;
  const brand = readNestedEntity(entity, "Brand");
  const family = readNestedEntity(entity, "Item_family");
  const description =
    typeof entity?.description === "string" ? entity.description : "";
  const media = resolveEntityImages(entity);
  const hasMedia = media.length > 0;
  const { discussionCount } = readItemSocialSummary(entity);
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
  const heroStats = buildItemHeroStats(entity);
  const activeBodyTab = currentView === "overview" || currentView === "discussion" ? "description" : currentView;
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const resources = parseResourceLinks(entity?.resources);
  const dimTargetId = `item-detail-content-${entityId}`;
  const { latestNews, latestNewsId, latestNewsPrice, latestNewsUpdated } =
    buildLatestItemNewsSummary(entity);
  const ebayCards = (recommendations ?? []).slice(0, 6);
  const itemName = entity && typeof entity.name === "string" ? entity.name : null;
  const detailLinkClassName = "font-semibold text-[var(--sm-link)] hover:underline";
  const descriptionBlockClasses = [
    "policy-prose min-w-0 max-w-none overflow-x-auto text-[15px] leading-7 text-[var(--sm-text-secondary)]",
    "[&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-y-1",
    "[&_td]:px-4 [&_td]:py-2 [&_td]:align-top",
    "[&_td:nth-child(odd)]:font-semibold [&_td:nth-child(odd)]:text-[var(--sm-text)]",
    "[&_tr:nth-child(odd)]:bg-[var(--sm-surface-subtle)]",
    "[&_p]:my-0 [&_ul]:my-0 [&_ol]:my-0",
  ].join(" ");

  return (
    <section className="relative pt-4 sm:pt-6">
      {!isPublished ? (
        <UnpublishedEntityOverlay message={itemCopy.unpublished} />
      ) : null}

      <div className="space-y-6">
        <div className="sm-card @container min-w-0">
          <header className="space-y-4 p-4 sm:p-6">
            <h1 className="text-xl leading-tight font-semibold tracking-tight text-balance wrap-anywhere text-[var(--sm-text)] @lg:text-2xl @3xl:text-[1.75rem]">
              {title}
            </h1>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div data-edit-dim={dimTargetId}>
                <DetailHeroStats
                  stats={heroStats}
                  entityId={entityId}
                  entityType="item"
                  className="gap-1.5!"
                  badgeClassName="px-2! shadow-none!"
                />
              </div>
              {showInteractivePanels ? (
                <div className="flex flex-wrap items-center gap-2">
                  <div data-edit-dim={dimTargetId}>
                    <EntitySocialActions
                      entityId={entityId}
                      entityType="item"
                      className="border-0! bg-none! p-0!"
                    />
                  </div>
                  <EntityManagementPanel
                    kind="item"
                    entityId={entityId}
                    entityTitle={title}
                    entity={entity}
                    variant="inline"
                    editorMode="modal"
                    dimTargetId={dimTargetId}
                  />
                </div>
              ) : null}
            </div>
          </header>

          <div
            data-edit-dim={dimTargetId}
            className="min-w-0 border-t border-[var(--sm-border)] p-4 sm:p-6"
          >
            <ItemDetailBodyTabs
              entityId={entityId}
              activeTab={activeBodyTab}
              analyticsPanel={
                <ItemDetailAnalyticsPanel
                  key={entityId}
                  entity={entity}
                  entityId={entityId}
                  initialAnalytics={analytics}
                />
              }
              newsPanel={
                isPreview ? (
                  <ItemNewsPanel
                    entityId={entityId}
                    newsList={newsList}
                    currentNewsPage={currentNewsPage}
                    locale={locale}
                  />
                ) : (
                  <ItemDetailNewsPanel
                    key={`${entityId}-${currentNewsPage}`}
                    entityId={entityId}
                    currentNewsPage={currentNewsPage}
                    initialNewsList={newsList}
                    locale={locale}
                  />
                )
              }
              resourcesPanel={
                isPreview ? (
                  <ItemResourcesPanel
                    entityId={entityId}
                    latestNews={latestNews}
                    latestNewsId={latestNewsId}
                    latestNewsPrice={latestNewsPrice}
                    latestNewsUpdated={latestNewsUpdated}
                    resources={resources}
                    ebayCards={ebayCards}
                    locale={locale}
                  />
                ) : (
                  <ItemDetailResourcesPanel
                    key={entityId}
                    entityId={entityId}
                    itemName={itemName}
                    latestNews={latestNews}
                    latestNewsId={latestNewsId}
                    latestNewsPrice={latestNewsPrice}
                    latestNewsUpdated={latestNewsUpdated}
                    resources={resources}
                    initialRecommendations={recommendations}
                    locale={locale}
                  />
                )
              }
              scrapingPanel={<ItemScrapingPanel entityId={entityId} />}
              showScrapingTab={showScrapingTab}
              isPreview={isPreview}
            >
              <div className={`grid items-start gap-4 ${hasMedia ? "@2xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]" : ""}`}>
                {hasMedia ? (
                  <EntityImageCarousel
                    images={media}
                    alt={title}
                    fit="contain"
                    priority
                    className="min-w-0 overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)]"
                    frameClassName="flex aspect-[4/3] max-h-80 items-center justify-center bg-[var(--sm-surface-subtle)] p-4"
                  />
                ) : null}

                <div className="min-w-0 space-y-4">
                  <dl className="flex flex-wrap gap-2 text-sm wrap-anywhere text-[var(--sm-text)] [&>div]:min-w-0 [&>div]:flex-[1_1_9rem] [&>div]:rounded-[var(--sm-radius-md)] [&>div]:bg-[var(--sm-surface-subtle)] [&>div]:px-3 [&>div]:py-2.5 [&_dd]:mt-1 [&_dt]:text-xs [&_dt]:font-medium [&_dt]:text-[var(--sm-text-secondary)]">
                    <div>
                      <dt>{itemCopy.brandLabel}</dt>
                      <dd>
                        {brand && brandId ? (
                          <Link href={`/brand-detail/${brandId}`} className={detailLinkClassName}>
                            {resolveEntityTitle(brand, itemCopy.brandLabel)}
                          </Link>
                        ) : itemCopy.unknown}
                      </dd>
                    </div>
                    <div>
                      <dt>{itemCopy.familyLabel}</dt>
                      <dd>
                        {family && brandId && familyId ? (
                          <Link
                            href={`/brand-detail/${brandId}/family/${familyId}`}
                            className={detailLinkClassName}
                          >
                            {resolveEntityTitle(family, itemCopy.familyLabel)}
                          </Link>
                        ) : itemCopy.unknown}
                      </dd>
                    </div>
                    {year ? (
                      <div>
                        <dt>{itemCopy.yearLabel}</dt>
                        <dd>
                          {brandId && familyId ? (
                            <Link
                              href={`/brand-detail/${brandId}/family/${familyId}/${encodeURIComponent(year)}`}
                              className={detailLinkClassName}
                            >
                              {year}
                            </Link>
                          ) : year}
                        </dd>
                      </div>
                    ) : null}
                    {model ? (
                      <div>
                        <dt>{itemCopy.modelLabel}</dt>
                        <dd>{model}</dd>
                      </div>
                    ) : null}
                    {barcodeType && barcode ? (
                      <div>
                        <dt>{barcodeType}</dt>
                        <dd>{barcode}</dd>
                      </div>
                    ) : null}
                  </dl>

                  {description.trim() ? (
                    <section className="space-y-2 pt-1">
                      <h2 className="text-sm font-semibold text-[var(--sm-text)]">
                        {itemCopy.descriptionHeading}
                      </h2>
                      {looksLikeHtml(description) ? (
                        <SanitizedHtmlContent html={description} className={descriptionBlockClasses} />
                      ) : (
                        <MarkdownContent
                          content={description}
                          className="overflow-x-auto text-[15px] leading-7 text-[var(--sm-text-secondary)]"
                        />
                      )}
                    </section>
                  ) : null}
                </div>
              </div>
            </ItemDetailBodyTabs>
          </div>
        </div>

        {!isPreview || (activeBodyTab !== "news" && activeBodyTab !== "resources") ? (
          <div
            data-edit-dim={dimTargetId}
            className="sm-card p-4 sm:p-6"
          >
            {showInteractivePanels ? (
              <ItemDiscussionHeading
                entityId={entityId}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
              <ItemDiscussionPanel entityId={entityId} initialExperiences={experiences} />
            </div>
          </div>
        ) : null}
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
