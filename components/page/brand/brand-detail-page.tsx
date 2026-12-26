import { ExportOutlined } from "@ant-design/icons";

import {
  BrandCatalogTabPanel,
  BrandDetailAnalyticsPanel,
  BrandGeneralPanel,
  BrandRelatedNewsPanel,
} from "@/components/page/brand/brand-detail-data-panels";
import { BrandDetailTabs } from "@/components/page/brand/brand-detail-tabs";
import { BrandDiscussionPanel } from "@/components/page/brand/brand-discussion-panel";
import { buildBrandDetailDerivedData } from "@/components/page/brand/brand-detail-page.helpers";
import {
  buildBrandPath,
  type BrandDetailView,
} from "@/components/page/brand/brand-detail-helpers";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import {
  readKeywordArticles,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { EntityProgramsSection } from "@/components/page/shared/entity-programs-section";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import { EntityShareButton } from "@/components/page/shared/entity-share-button";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { ItemFamilyManagementPanel } from "@/components/page/shared/item-family-management-panel";
import {
  resolveEntityImages,
  resolveEntityTitle,
  type BrandItemsListBundle,
  type EntityExperienceBundle,
  type EntityRecord,
  type StatsRecord,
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
  scoreGroup?: StatsRecord | null;
  catalog?: BrandItemsListBundle | null;
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  recentNews?: EntityRecord[];
  currentView: BrandDetailView;
  isPreview?: boolean;
};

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
  scoreGroup = null,
  catalog = null,
  trendData,
  keywordNews,
  recentNews = [],
  currentView,
  isPreview = false,
}: BrandDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Brand detail") : "Brand detail";
  const images = resolveEntityImages(entity);
  const {
    href,
    wikiHref,
    crunchbaseHref,
    trendOption,
    activeTab,
    discussionCount,
    heroStats,
  } = buildBrandDetailDerivedData({
    entity,
    currentView,
    title,
    trendData,
  });
  const recentArticles = readKeywordArticles(keywordNews).slice(0, 8);
  const hostname = href ? new URL(href).hostname.replace(/^www\./i, "") : null;
  const dimTargetId = `brand-detail-content-${entityId}`;
  const showInteractivePanels = !isPreview;
  const hasInitialOverview =
    isPreview || currentView === "info" || currentView === "discussion";
  const generalHref =
    currentView === "family" && selectedFamilyId
      ? buildBrandPath(entityId, "family", selectedFamilyId, selectedYear)
      : buildBrandPath(entityId, "info");

  const bodyByTab = {
    general: (
      <BrandGeneralPanel
        entityId={entityId}
        families={families}
        selectedFamilyId={selectedFamilyId}
        selectedYear={selectedYear}
        familyItems={familyItems}
        initialOverview={hasInitialOverview ? { popularItems, latestItems } : null}
      />
    ),
    catalog: (
      <BrandCatalogTabPanel
        entityId={entityId}
        initialCatalog={currentView === "catalog" || isPreview ? catalog : null}
      />
    ),
    analytics: (
      <BrandDetailAnalyticsPanel
        entityId={entityId}
        title={title}
        initialAnalytics={
          currentView === "analytics" || isPreview
            ? { countData, stats, latestRatedItems, scoreGroup }
            : null
        }
      />
    ),
    news: (
      <BrandRelatedNewsPanel
        entityId={entityId}
        initialNews={currentView === "news" || isPreview ? recentNews : null}
      />
    ),
  };

  return (
    <section className="relative space-y-6 pt-4 sm:pt-6">
      {!readPublishedState(entity) ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(185,28,28,0.08)_0,rgba(185,28,28,0.08)_18px,transparent_18px,transparent_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-accent-coral)]/40 bg-[var(--sm-surface)]/95 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--sm-accent-coral)] shadow-md backdrop-blur">
            <span>This brand is unpublished</span>
          </div>
        </div>
      ) : null}

      <header className="sm-card @container min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div
            className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5"
            data-edit-dim={dimTargetId}
          >
            {images.length > 0 ? (
              <EntityImageCarousel
                images={images}
                alt={title}
                fit="contain"
                priority
                className={
                  images.length > 1
                    ? "w-32 shrink-0 sm:w-36"
                    : "w-16 shrink-0 sm:w-24"
                }
                frameClassName="flex aspect-square items-center justify-center rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-white p-2.5 sm:p-3"
              />
            ) : null}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)]">
                  Brand
                </span>
                {families.length > 0 ? (
                  <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sm-text-secondary)]">
                    {families.length}{" "}
                    {families.length === 1 ? "product family" : "product families"}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere text-[var(--sm-text)] sm:text-3xl lg:text-4xl">
                {title}
              </h1>
              {hostname ? (
                <p className="mt-1 text-sm wrap-anywhere text-[var(--sm-text-muted)]">
                  {hostname}
                </p>
              ) : null}
            </div>
          </div>

          {(entity && (href || wikiHref || crunchbaseHref)) || showInteractivePanels ? (
            <div
              data-edit-dim={dimTargetId}
              className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
            >
              {entity && href ? (
                <AppButtonLink
                  href={href}
                  target="_blank"
                  type="primary"
                  icon={<ExportOutlined aria-hidden="true" />}
                  className="px-3 sm:px-4"
                >
                  Visit website
                </AppButtonLink>
              ) : null}
              {entity && wikiHref ? (
                <AppButtonLink
                  href={wikiHref}
                  target="_blank"
                  className="px-3 sm:px-4"
                >
                  Wikipedia
                </AppButtonLink>
              ) : null}
              {entity && crunchbaseHref ? (
                <AppButtonLink
                  href={crunchbaseHref}
                  target="_blank"
                  className="px-3 sm:px-4"
                >
                  Crunchbase
                </AppButtonLink>
              ) : null}
              {showInteractivePanels ? (
                <EntityShareButton
                  title={title}
                  path={buildBrandPath(entityId, "info")}
                />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-4 sm:mt-5">
          <div data-edit-dim={dimTargetId}>
            <DetailHeroStats
              stats={heroStats}
              entityId={entityId}
              entityType="brand"
              className="gap-1.5!"
              badgeClassName="px-2! shadow-none!"
            />
          </div>
          {showInteractivePanels ? (
            <div className="flex flex-wrap items-center gap-2">
              <div data-edit-dim={dimTargetId}>
                <EntitySocialActions
                  entityId={entityId}
                  entityType="brand"
                  className="border-0! bg-none! p-0! shadow-none!"
                />
              </div>
              <EntityManagementPanel
                kind="brand"
                entityId={entityId}
                entityTitle={title}
                entity={entity}
                variant="inline"
                editorMode="modal"
                editorClassName="basis-full"
                dimTargetId={dimTargetId}
                extraEditorContent={
                  <ItemFamilyManagementPanel
                    brandId={entityId}
                    families={families}
                    selectedFamilyId={selectedFamilyId}
                  />
                }
              />
            </div>
          ) : null}
        </div>

        <EntityProgramsSection entityId={entityId} entityType="brand" />
      </header>

      <section
        aria-label="Brand market pulse"
        data-edit-dim={dimTargetId}
        className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
      >
        <EntityGoogleTrendCard
          option={trendOption}
          trendData={trendData}
          entityTitle={title}
          emptyMessage="Trend data is not available yet for this brand."
        />
        <EntityRecentArticlesCard
          articles={recentArticles}
          emptyMessage="No recent articles are available for this brand yet."
        />
      </section>

      <div data-edit-dim={dimTargetId} className="sm-card min-w-0 p-4 sm:p-6">
        {showInteractivePanels ? (
          <BrandDetailTabs
            entityId={entityId}
            activeTab={activeTab}
            generalHref={generalHref}
            catalogPanel={bodyByTab.catalog}
            analyticsPanel={bodyByTab.analytics}
            newsPanel={bodyByTab.news}
          >
            {bodyByTab.general}
          </BrandDetailTabs>
        ) : (
          bodyByTab[activeTab]
        )}
      </div>

      {showInteractivePanels ? (
        <section
          id="discussion"
          aria-label="Discussion"
          data-edit-dim={dimTargetId}
          className="sm-card min-w-0 scroll-mt-24 p-4 sm:p-6"
        >
          <BrandDiscussionPanel
            entityId={entityId}
            initialExperiences={experiences}
            initialDiscussionCount={discussionCount}
            scrollToDiscussion={currentView === "discussion"}
          />
        </section>
      ) : null}
    </section>
  );
}
