import { Button } from "antd";

import { BrandAnalyticsSection } from "@/components/page/brand/brand-analytics-section";
import { BrandFamilyPanel } from "@/components/page/brand/brand-family-panel";
import {
  buildBrandPath,
  getDefaultBrandFamilyId,
} from "@/components/page/brand/brand-detail-helpers";
import { BrandInfoPanel } from "@/components/page/brand/brand-info-panel";
import { BrandDiscussionPanel } from "@/components/page/brand/brand-discussion-panel";
import { BrandDetailTabs } from "@/components/page/brand/brand-detail-tabs";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import {
  buildTrendOption,
  readAggregateCount,
  readAverageRating,
  readKeywordArticles,
  readNumber,
  readObject,
  readPublishedState,
  readString,
} from "@/components/page/shared/entity-detail-format";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { ItemFamilyManagementPanel } from "@/components/page/shared/item-family-management-panel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import {
  EntityExperienceBundle,
  EntityRecord,
  StatsRecord,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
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
  trendData: EntityRecord | null;
  keywordNews: EntityRecord | null;
  currentView: "info" | "family" | "discussion" | "analytics";
  isPreview?: boolean;
};

function getHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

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
  trendData,
  keywordNews,
  currentView,
  isPreview = false,
}: BrandDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Brand detail") : "Brand detail";
  const images = resolveEntityImages(entity);
  const url = readString(entity, ["url"]);
  const href = getHref(url);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const crunchbaseTitle = readString(entity, ["crunchbase_query_title"]);
  const wikiHref = wikiTitle
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
    : null;
  const crunchbaseHref = crunchbaseTitle
    ? `https://www.crunchbase.com/organization/${encodeURIComponent(crunchbaseTitle)}`
    : title
      ? `https://www.crunchbase.com/organization/${encodeURIComponent(title.toLowerCase())}`
      : null;
  const trendOption = buildTrendOption(trendData);
  const recentArticles = readKeywordArticles(keywordNews).slice(0, 8);
  const social = readObject(entity, "social");
  const siteRating = readAverageRating(social, "ratings");
  const views = readObject(social, "views");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readAggregateCount(social, "ratings") ?? (readNumber(social?.reviewcount) ?? 0);
  const viewCount = readNumber(views?.count) ?? 0;
  const discussionCount = comments;
  const dimTargetId = `brand-detail-content-${entityId}`;
  const heroStats = [
    { label: "watching", value: watchers.toLocaleString(), kind: "watching" },
    {
      label: "rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      kind: "rating",
      count: reviews,
    },
    { label: "likes", value: likes.toLocaleString(), kind: "likes" },
    { label: "comments", value: comments.toLocaleString(), kind: "comments" },
    { label: "views", value: viewCount.toLocaleString(), kind: "views" },
  ];
  const activeTab =
    currentView === "discussion"
      ? "discussion"
      : currentView === "analytics"
        ? "analytics"
        : "family";
  const showInteractivePanels = !isPreview;
  const isPublished = readPublishedState(entity);
  const defaultFamilyId = getDefaultBrandFamilyId(families);
  const familyHref = buildBrandPath(
    entityId,
    "family",
    selectedFamilyId ?? defaultFamilyId,
    selectedYear,
  );

  return (
    <section className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      {!isPublished ? (
        <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
          <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(180,68,73,0.08)_0,rgba(180,68,73,0.08)_18px,rgba(255,255,255,0.04)_18px,rgba(255,255,255,0.04)_36px)]" />
          <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 border border-[#efb6ba] bg-[rgba(255,244,244,0.94)] px-5 py-3 text-sm font-semibold uppercase tracking-[0.18em] text-[#a53d45] shadow-[0_18px_40px_rgba(165,61,69,0.16)] backdrop-blur">
            <span>This brand is unpublished</span>
          </div>
        </div>
      ) : null}

      <div className="space-y-6">
        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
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
                      emptyLabel="Brand"
                    />
                    <div className="space-y-3">
                      {crunchbaseHref ? (
                        <Button
                          block
                          href={crunchbaseHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Company Status
                        </Button>
                      ) : null}
                      {wikiHref ? (
                        <Button
                          block
                          href={wikiHref}
                          target="_blank"
                          rel="noreferrer"
                          className="!h-11 !rounded-none !border-slate-200 !bg-white !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
                        >
                          Wikipedia
                        </Button>
                      ) : null}
                    </div>
                    {showInteractivePanels ? (
                      <EntitySocialActions
                        entityId={entityId}
                        entityType="brand"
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
                          kind="brand"
                          entityId={entityId}
                          entityTitle={title}
                          entity={entity}
                          variant="inline"
                          editorMode="modal"
                          editorClassName="basis-full"
                          dimTargetId={dimTargetId}
                          extraEditorContent={(
                            <ItemFamilyManagementPanel
                              brandId={entityId}
                              families={families}
                              selectedFamilyId={selectedFamilyId}
                            />
                          )}
                        />
                      ) : null}
                    </div>

                    <div data-edit-dim={dimTargetId}>
                      <div className="mt-3">
                        <DetailHeroStats
                          stats={heroStats}
                          entityId={entityId}
                          entityType="brand"
                        />
                      </div>
                    </div>
                  </div>

                    <div data-edit-dim={dimTargetId} className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
                      <EntityRecentArticlesCard
                        articles={recentArticles}
                        emptyMessage="No recent news is available for this brand yet."
                      />
                      <EntityGoogleTrendCard
                        option={trendOption}
                        emptyMessage="Trend data is not available yet for this brand."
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
            className="border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.10)]"
          >
            {showInteractivePanels ? (
              <BrandDetailTabs
                entityId={entityId}
                activeTab={activeTab}
                familyHref={familyHref}
                initialDiscussionCount={discussionCount}
              />
            ) : null}

            <div className={showInteractivePanels ? "mt-6" : undefined}>
              {currentView === "analytics"
                ? (
                  <BrandAnalyticsSection
                    title={title}
                    stats={stats}
                    countData={countData}
                    latestRatedItems={latestRatedItems}
                  />
                )
                : currentView === "discussion"
                  ? (
                    <BrandDiscussionPanel
                      entityId={entityId}
                      initialExperiences={experiences}
                    />
                  )
                  : currentView === "family"
                    ? (
                      <BrandFamilyPanel
                        entityId={entityId}
                        families={families}
                        selectedFamilyId={selectedFamilyId}
                        selectedYear={selectedYear}
                        familyItems={familyItems}
                      />
                    )
                    : (
                      <BrandInfoPanel
                        entityId={entityId}
                        families={families}
                        popularItems={popularItems}
                        latestItems={latestItems}
                      />
                    )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
