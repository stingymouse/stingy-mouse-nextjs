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
  filterCategoriesWithSiteItems,
} from "./site-category-section.helpers";
import { formatAcceptedCardNetworksLabel } from "@/lib/program-pricing";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { getProgramMessages } from "@/i18n/get-program-messages";
import type { SupportedLocale } from "@/i18n/locale";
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
  selectedCategoryId?: string | null;
  selectedCategoryItems: EntityRecord[];
  isPreview?: boolean;
  locale?: SupportedLocale;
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
  selectedCategoryId = null,
  selectedCategoryItems,
  isPreview = false,
  locale = "en",
}: SiteDetailPageProps) {
  const siteCopy = getEntityDetailMessages(locale).siteDetail;
  const programCopy = getProgramMessages(locale);
  const title = entity
    ? resolveEntityTitle(entity, siteCopy.titleFallback)
    : siteCopy.titleFallback;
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
  const resolvedSelectedCategoryId =
    selectedCategoryId ??
    (selectedCategory ? resolveEntityId(selectedCategory, "") : "");
  const generalHref = resolvedSelectedCategoryId
    ? buildCategoryHref(entityId, resolvedSelectedCategoryId)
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
        selectedCategoryId={resolvedSelectedCategoryId || null}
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
    {
      networkLabels: programCopy.cardNetworks,
      onlySingleTemplate: programCopy.acceptedCards.onlySingle,
      acceptsMultipleTemplate: programCopy.acceptedCards.acceptsMultiple,
    },
  );
  const visibleCategories = filterCategoriesWithSiteItems(categories);
  const categoryCountLabel =
    visibleCategories.length > 0
      ? formatMessage(
          visibleCategories.length === 1
            ? siteCopy.categorySingular
            : siteCopy.categoryPlural,
          { count: visibleCategories.length },
        )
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
      badgeLabel={siteCopy.badge}
      countPill={countPill}
      isPublished={readPublishedState(entity)}
      unpublishedMessage={siteCopy.unpublished}
      href={href}
      wikiHref={wikiHref}
      sharePath={`/site-detail/${encodeURIComponent(entityId)}`}
      heroStats={heroStats}
      extraEditorContent={
        <ItemCategoryManagementPanel
          siteId={entityId}
          categories={categories}
          selectedCategoryId={resolvedSelectedCategoryId || null}
        />
      }
      trendOption={trendOption}
      trendData={trendData}
      recentArticles={recentArticles}
      marketPulseLabel={siteCopy.marketPulse}
      emptyTrendMessage={siteCopy.emptyTrend}
      emptyArticlesMessage={siteCopy.emptyArticles}
      showInteractivePanels={showInteractivePanels}
      locale={locale}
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
