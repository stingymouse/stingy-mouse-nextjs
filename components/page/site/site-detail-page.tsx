import { Button } from "antd";

import { ItemCategoryManagementPanel } from "@/components/page/site/item-category-management-panel";
import { SiteAnalyticsSection } from "@/components/page/site/site-analytics-section";
import { SiteCategorySection } from "@/components/page/site/site-category-section";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";
import { SiteDetailTabs } from "@/components/page/site/site-detail-tabs";
import { SiteNewsPanel } from "@/components/page/site/site-news-panel";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import {
  readKeywordArticles,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import {
  buildSiteDetailDerivedData,
} from "./site-detail-page.helpers";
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
  currentView: "news" | "discussion" | "analytics" | "categories";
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
            <span>This site is unpublished</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-6">
        <div className="min-w-0">
          <div className="sm-card flex h-full flex-col overflow-hidden">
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
                    />
                    <div className="space-y-3">
                      {href ? (
                        <Button
                          block
                          href={href}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11"
                        >
                          Website
                        </Button>
                      ) : null}
                      {wikiHref ? (
                        <Button
                          block
                          href={wikiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11"
                        >
                          Wikipedia
                        </Button>
                      ) : null}
                    </div>
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="site"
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
                                selectedCategory
                                  ? resolveEntityId(selectedCategory)
                                  : null
                              }
                            />
                          }
                        />
                      ) : null}
                    </div>

                    {entity?.no_sales_tax === true ? (
                      <div className="mt-2">
                        <span className="inline-flex items-center rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
                          No sales tax
                        </span>
                      </div>
                    ) : null}

                    <div data-edit-dim={dimTargetId}>
                      <div className="mt-3">
                        <DetailHeroStats
                          stats={heroStats}
                          entityId={entityId}
                          entityType="site"
                        />
                      </div>
                    </div>
                  </div>

                    <div data-edit-dim={dimTargetId} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                      <EntityRecentArticlesCard
                        articles={recentArticles}
                        emptyMessage="No recent news is available for this site yet."
                      />
                      <EntityGoogleTrendCard
                        option={trendOption}
                        emptyMessage="Trend data is not available yet for this site."
                      />
                    </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div>
          <div
            data-edit-dim={dimTargetId}
            className="sm-card p-6"
          >
            {showInteractivePanels ? (
              <SiteDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
          {currentView === "news"
            ? (
              <SiteNewsPanel
                entityId={entityId}
                newsList={newsList}
                currentNewsPage={currentNewsPage}
              />
            )
            : currentView === "categories"
              ? (
                <SiteCategorySection
                  entityId={entityId}
                  categories={categories}
                  selectedCategory={selectedCategory}
                  selectedItems={selectedCategoryItems}
                />
              )
            : currentView === "discussion"
              ? (
                <SiteDiscussionPanel
                  entityId={entityId}
                  initialExperiences={experiences}
                />
              )
              : (
                <SiteAnalyticsSection
                  title={title}
                  stats={stats}
                  countData={countData}
                  ratingRecords={ratingRecords}
                  scoreGroup={scoreGroup}
                  analyticsExperiences={analyticsExperiences}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
