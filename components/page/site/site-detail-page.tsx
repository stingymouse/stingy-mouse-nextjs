import { ExportOutlined } from "@ant-design/icons";

import { ItemCategoryManagementPanel } from "@/components/page/site/item-category-management-panel";
import {
  SiteDetailAnalyticsPanel,
  SiteGeneralPanel,
  SiteRelatedNewsPanel,
} from "@/components/page/site/site-detail-data-panels";
import { SiteDetailTabs } from "@/components/page/site/site-detail-tabs";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";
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
import {
  buildSiteDetailDerivedData,
  type SiteDetailView,
} from "./site-detail-page.helpers";
import {
  buildAllCategoriesHref,
  buildCategoryHref,
} from "./site-category-section.helpers";
import {
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
  type EntityExperienceBundle,
  type EntityRecord,
  type SiteNewsListBundle,
  type StatsRecord,
} from "@/lib/stingy-mouse-api";

type SiteDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  stats: StatsRecord | null;
  recentNews: EntityRecord[];
  popularNews?: EntityRecord[];
  currentView: SiteDetailView;
  currentNewsPage: number;
  newsList: SiteNewsListBundle | null;
  experiences: EntityExperienceBundle | null;
  countData: EntityRecord | null;
  ratingRecords: EntityRecord[];
  scoreGroup: StatsRecord | null;
  analyticsExperiences: EntityExperienceBundle | null;
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  categories: EntityRecord[];
  selectedCategory: EntityRecord | null;
  selectedCategoryItems: EntityRecord[];
  isPreview?: boolean;
};

export function SiteDetailPage({
  entityId,
  entity,
  stats,
  recentNews,
  popularNews = [],
  currentView,
  currentNewsPage,
  newsList,
  experiences,
  countData,
  ratingRecords,
  scoreGroup,
  analyticsExperiences,
  trendData,
  keywordNews,
  categories,
  selectedCategory,
  selectedCategoryItems,
  isPreview = false,
}: SiteDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Site detail") : "Site detail";
  const images = resolveEntityImages(entity);
  const {
    href,
    wikiHref,
    trendOption,
    heroStats,
    activeTab,
    discussionCount,
  } = buildSiteDetailDerivedData({
    entity,
    currentView,
    trendData,
  });
  const recentArticles = readKeywordArticles(keywordNews).slice(0, 8);
  const dimTargetId = `site-detail-content-${entityId}`;
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const hostname = href ? new URL(href).hostname.replace(/^www\./i, "") : null;
  const selectedCategoryId = selectedCategory ? resolveEntityId(selectedCategory, "") : "";
  const generalHref = selectedCategoryId
    ? buildCategoryHref(entityId, selectedCategoryId)
    : buildAllCategoriesHref(entityId);
  const hasInitialOverview =
    isPreview || currentView === "categories" || currentView === "discussion";
  const hasInitialAnalytics = isPreview || currentView === "analytics";
  const hasInitialNews = isPreview || currentView === "news";

  const bodyByTab = {
    categories: (
      <SiteGeneralPanel
        entityId={entityId}
        selectedCategory={selectedCategory}
        selectedCategoryItems={selectedCategoryItems}
        initialOverview={
          hasInitialOverview
            ? { categories, popularNews, recentNews }
            : null
        }
      />
    ),
    analytics: (
      <SiteDetailAnalyticsPanel
        entityId={entityId}
        title={title}
        initialAnalytics={
          hasInitialAnalytics
            ? {
                stats,
                countData,
                ratingRecords,
                scoreGroup,
                analyticsExperiences,
              }
            : null
        }
      />
    ),
    news: (
      <SiteRelatedNewsPanel
        entityId={entityId}
        currentNewsPage={currentNewsPage}
        initialNewsList={hasInitialNews ? newsList : null}
      />
    ),
  };

  return (
    <section className="relative space-y-6 pt-4 sm:pt-6">
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(185,28,28,0.08)_0,rgba(185,28,28,0.08)_18px,transparent_18px,transparent_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-accent-coral)]/40 bg-[var(--sm-surface)]/95 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--sm-accent-coral)] shadow-md backdrop-blur">
            <span>This site is unpublished</span>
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
                  Store
                </span>
                {categories.length > 0 ? (
                  <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sm-text-secondary)]">
                    {categories.length}{" "}
                    {categories.length === 1 ? "category" : "categories"}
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

          <div
            data-edit-dim={dimTargetId}
            className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
          >
            {href ? (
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
            {wikiHref ? (
              <AppButtonLink
                href={wikiHref}
                target="_blank"
                className="px-3 sm:px-4"
              >
                Wikipedia
              </AppButtonLink>
            ) : null}
            {showInteractivePanels ? (
              <EntityShareButton
                title={title}
                path={`/site-detail/${encodeURIComponent(entityId)}`}
              />
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-4 sm:mt-5">
          <div data-edit-dim={dimTargetId}>
            <DetailHeroStats
              stats={heroStats}
              entityId={entityId}
              entityType="site"
              className="gap-1.5!"
              badgeClassName="px-2! shadow-none!"
            />
          </div>
          {showInteractivePanels ? (
            <div className="flex flex-wrap items-center gap-2">
              <div data-edit-dim={dimTargetId}>
                <EntitySocialActions
                  entityId={entityId}
                  entityType="site"
                  className="border-0! bg-none! p-0! shadow-none!"
                />
              </div>
              <EntityManagementPanel
                kind="site"
                entityId={entityId}
                entityTitle={title}
                entity={entity}
                variant="inline"
                editorMode="modal"
                editorClassName="basis-full"
                dimTargetId={dimTargetId}
                extraEditorContent={
                  <ItemCategoryManagementPanel
                    siteId={entityId}
                    categories={categories}
                    selectedCategoryId={
                      selectedCategory ? resolveEntityId(selectedCategory) : null
                    }
                  />
                }
              />
            </div>
          ) : null}
        </div>

        <EntityProgramsSection entityId={entityId} entityType="site" />
      </header>

      <section
        aria-label="Store market pulse"
        data-edit-dim={dimTargetId}
        className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
      >
        <EntityGoogleTrendCard
          option={trendOption}
          trendData={trendData}
          entityTitle={title}
          emptyMessage="Trend data is not available yet for this site."
        />
        <EntityRecentArticlesCard
          articles={recentArticles}
          emptyMessage="No recent articles are available for this site yet."
        />
      </section>

      <div data-edit-dim={dimTargetId} className="sm-card min-w-0 p-4 sm:p-6">
        {showInteractivePanels ? (
          <SiteDetailTabs
            entityId={entityId}
            activeTab={activeTab}
            generalHref={generalHref}
            analyticsPanel={bodyByTab.analytics}
            newsPanel={bodyByTab.news}
          >
            {bodyByTab.categories}
          </SiteDetailTabs>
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
          <SiteDiscussionPanel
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
