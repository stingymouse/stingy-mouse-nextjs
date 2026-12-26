import { ItemCategoryManagementPanel } from "@/components/page/site/item-category-management-panel";
import {
  SiteDetailAnalyticsPanel,
  SiteGeneralPanel,
  SiteRelatedNewsPanel,
} from "@/components/page/site/site-detail-data-panels";
import { SiteDetailTabs } from "@/components/page/site/site-detail-tabs";
import { SiteDiscussionPanel } from "@/components/page/site/site-discussion-panel";
import { CatalogEntityDetailShell } from "@/components/page/shared/catalog-entity-detail-shell";
import {
  readKeywordArticles,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
import {
  buildSiteDetailDerivedData,
  type SiteDetailView,
} from "./site-detail-page.helpers";
import {
  buildAllCategoriesHref,
  buildCategoryHref,
} from "./site-category-section.helpers";
import { formatAcceptedCardNetworksLabel } from "@/lib/program-pricing";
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
  const showInteractivePanels = !isPreview;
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

  const cardRestrictionLabel = formatAcceptedCardNetworksLabel(
    entity && Array.isArray(entity.accepted_card_networks)
      ? (entity.accepted_card_networks as string[])
      : null,
  );
  const categoryCountLabel =
    categories.length > 0
      ? `${categories.length} ${categories.length === 1 ? "category" : "categories"}`
      : null;
  const countPill = [categoryCountLabel, cardRestrictionLabel]
    .filter((part): part is string => Boolean(part))
    .join(" · ") || null;

  return (
    <CatalogEntityDetailShell
      kind="site"
      entityId={entityId}
      entity={entity}
      title={title}
      images={images}
      badgeLabel="Store"
      countPill={countPill}
      isPublished={readPublishedState(entity)}
      unpublishedMessage="This site is unpublished"
      href={href}
      wikiHref={wikiHref}
      sharePath={`/site-detail/${encodeURIComponent(entityId)}`}
      heroStats={heroStats}
      extraEditorContent={
        <ItemCategoryManagementPanel
          siteId={entityId}
          categories={categories}
          selectedCategoryId={
            selectedCategory ? resolveEntityId(selectedCategory) : null
          }
        />
      }
      trendOption={trendOption}
      trendData={trendData}
      recentArticles={recentArticles}
      marketPulseLabel="Store market pulse"
      emptyTrendMessage="Trend data is not available yet for this site."
      emptyArticlesMessage="No recent articles are available for this site yet."
      showInteractivePanels={showInteractivePanels}
      tabsContent={
        showInteractivePanels ? (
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
        )
      }
      discussionContent={
        <SiteDiscussionPanel
          entityId={entityId}
          initialExperiences={experiences}
          initialDiscussionCount={discussionCount}
          scrollToDiscussion={currentView === "discussion"}
        />
      }
    />
  );
}
