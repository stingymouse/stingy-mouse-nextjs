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
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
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
  locale?: SupportedLocale;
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
  locale = "en",
}: BrandDetailPageProps) {
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const title = entity
    ? resolveEntityTitle(entity, brandCopy.titleFallback)
    : brandCopy.titleFallback;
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
  const catalogHref =
    currentView === "family" && selectedFamilyId
      ? buildBrandPath(entityId, "family", selectedFamilyId, selectedYear)
      : buildBrandPath(entityId, "catalog");

  const bodyByTab = {
    general: (
      <BrandGeneralPanel
        entityId={entityId}
        initialOverview={hasInitialOverview ? { popularItems, latestItems } : null}
        locale={locale}
      />
    ),
    catalog: (
      <BrandCatalogTabPanel
        entityId={entityId}
        families={families}
        selectedFamilyId={selectedFamilyId}
        selectedYear={selectedYear}
        familyItems={familyItems}
        initialCatalog={currentView === "catalog" || isPreview ? catalog : null}
      />
    ),
    analytics: (
      <BrandDetailAnalyticsPanel
        entityId={entityId}
        title={title}
        analyticsExperiences={experiences}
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
      ? formatMessage(
          families.length === 1
            ? brandCopy.familySingular
            : brandCopy.familyPlural,
          { count: families.length },
        )
      : null;

  return (
    <CatalogEntityDetailShell
      kind="brand"
      entityId={entityId}
      entity={entity}
      title={title}
      images={images}
      badgeLabel={brandCopy.badge}
      countPill={countPill}
      isPublished={readPublishedState(entity)}
      unpublishedMessage={brandCopy.unpublished}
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
      marketPulseLabel={brandCopy.marketPulse}
      emptyTrendMessage={brandCopy.emptyTrend}
      emptyArticlesMessage={brandCopy.emptyArticles}
      showInteractivePanels={showInteractivePanels}
      locale={locale}
      tabsContent={
        showInteractivePanels ? (
          <BrandDetailTabs
            entityId={entityId}
            activeTab={activeTab}
            catalogHref={catalogHref}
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
