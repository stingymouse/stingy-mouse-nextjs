import { ExportOutlined } from "@ant-design/icons";

import { ItemCategoryManagementPanel } from "@/components/page/site/item-category-management-panel";
import { SiteAnalyticsSection } from "@/components/page/site/site-analytics-section";
import { SiteCategorySection } from "@/components/page/site/site-category-section";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";
import { SiteDetailTabs } from "@/components/page/site/site-detail-tabs";
import { SiteNewsPanel } from "@/components/page/site/site-news-panel";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import {
  readKeywordArticles,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityProgramsSection } from "@/components/page/shared/entity-programs-section";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import { buildSiteDetailDerivedData, type SiteDetailView } from "./site-detail-page.helpers";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type SiteDetailPageProps = {
  entityId: string;
  entity: EntityRecord | null;
  stats: StatsRecord | null;
  recentNews: EntityRecord[];
  currentView: SiteDetailView;
  currentNewsPage: number;
  newsList: import("@/lib/stingy-mouse-api").SiteNewsListBundle | null;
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

      <header className="sm-card min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5" data-edit-dim={dimTargetId}>
            {images.length > 0 ? (
              <EntityImageCarousel
                images={images}
                alt={title}
                fit="contain"
                priority
                className={images.length > 1 ? "w-32 shrink-0 sm:w-36" : "w-16 shrink-0 sm:w-24"}
                frameClassName="flex aspect-square items-center justify-center rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-white p-2.5 sm:p-3"
              />
            ) : null}
            <div className="min-w-0">
              <h1 className="text-2xl leading-tight font-semibold tracking-tight wrap-anywhere text-[var(--sm-text)] sm:text-3xl lg:text-4xl">
                {title}
              </h1>
              {hostname ? (
                <p className="mt-1 text-sm wrap-anywhere text-[var(--sm-text-muted)]">{hostname}</p>
              ) : null}
            </div>
          </div>
          {href || wikiHref ? (
            <div data-edit-dim={dimTargetId} className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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
                <AppButtonLink href={wikiHref} target="_blank" className="px-3 sm:px-4">
                  Wikipedia
                </AppButtonLink>
              ) : null}
            </div>
          ) : null}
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
                    selectedCategoryId={selectedCategory ? resolveEntityId(selectedCategory) : null}
                  />
                }
              />
            </div>
          ) : null}
        </div>

        <EntityProgramsSection entityId={entityId} entityType="site" />
      </header>

      <div data-edit-dim={dimTargetId} className="sm-card min-w-0 p-4 sm:p-6">
        {showInteractivePanels ? (
          <SiteDetailTabs
            entityId={entityId}
            activeTab={activeTab}
            initialDiscussionCount={discussionCount}
          />
        ) : null}

        <div className={showInteractivePanels ? "mt-5" : undefined}>
          {currentView === "news" ? (
            <SiteNewsPanel entityId={entityId} newsList={newsList} currentNewsPage={currentNewsPage} />
          ) : currentView === "categories" ? (
            <SiteCategorySection
              entityId={entityId}
              categories={categories}
              selectedCategory={selectedCategory}
              selectedItems={selectedCategoryItems}
            />
          ) : currentView === "discussion" ? (
            <SiteDiscussionPanel entityId={entityId} initialExperiences={experiences} />
          ) : (
            <div className="space-y-6">
              <SiteAnalyticsSection
                title={title}
                stats={stats}
                countData={countData}
                ratingRecords={ratingRecords}
                scoreGroup={scoreGroup}
                analyticsExperiences={analyticsExperiences}
              />
              <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                <EntityRecentArticlesCard
                  articles={recentArticles}
                  emptyMessage="No recent articles are available for this site yet."
                />
                <EntityGoogleTrendCard
                  option={trendOption}
                  emptyMessage="Trend data is not available yet for this site."
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
