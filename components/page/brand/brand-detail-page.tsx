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
import { CatalogEntityDetailShell } from "@/components/page/shared/catalog-entity-detail-shell";
import {
  readKeywordArticles,
  readPublishedState,
} from "@/components/page/shared/entity-detail-format";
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

  const countPill =
    families.length > 0
      ? `${families.length} ${families.length === 1 ? "product family" : "product families"}`
      : null;

  return (
    <CatalogEntityDetailShell
      kind="brand"
      entityId={entityId}
      entity={entity}
      title={title}
      images={images}
      badgeLabel="Brand"
      countPill={countPill}
      isPublished={readPublishedState(entity)}
      unpublishedMessage="This brand is unpublished"
      href={entity ? href : null}
      wikiHref={entity ? wikiHref : null}
      crunchbaseHref={entity ? crunchbaseHref : null}
      sharePath={buildBrandPath(entityId, "info")}
      heroStats={heroStats}
      extraEditorContent={
        <ItemFamilyManagementPanel
          brandId={entityId}
          families={families}
          selectedFamilyId={selectedFamilyId}
        />
      }
      trendOption={trendOption}
      trendData={trendData}
      recentArticles={recentArticles}
      marketPulseLabel="Brand market pulse"
      emptyTrendMessage="Trend data is not available yet for this brand."
      emptyArticlesMessage="No recent articles are available for this brand yet."
      showInteractivePanels={showInteractivePanels}
      tabsContent={
        showInteractivePanels ? (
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
        )
      }
      discussionContent={
        <BrandDiscussionPanel
          entityId={entityId}
          initialExperiences={experiences}
          initialDiscussionCount={discussionCount}
          scrollToDiscussion={currentView === "discussion"}
        />
      }
    />
  );
}
