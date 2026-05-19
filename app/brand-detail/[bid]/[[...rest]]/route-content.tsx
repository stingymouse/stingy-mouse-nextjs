import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import { BrandDetailRouteClient } from "./brand-detail-route-client";
import { getDefaultBrandFamilyId } from "@/components/page/brand/brand-detail-helpers";
import {
  buildEntityKeywordCandidates,
  getBrandCount,
  getBrandFamilies,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getKeywordNewsByCandidates,
  getKeywordTrendByCandidates,
  getBrandRatingStats,
  getEntityDetail,
  getEntityExperiences,
  getFamilyItems,
  EntityRecord,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

function collectFamilyIds(families: EntityRecord[], rootId: string) {
  const byParent = new Map<string, string[]>();

  for (const family of families) {
    if (
      "parent_pkey" in family &&
      typeof family.parent_pkey === "string" &&
      family.parent_pkey.trim()
    ) {
      const existing = byParent.get(family.parent_pkey) ?? [];
      existing.push(resolveEntityId(family, "family"));
      byParent.set(family.parent_pkey, existing);
    }
  }

  const collected = new Set<string>();
  const stack = [rootId];

  while (stack.length > 0) {
    const currentId = stack.pop();

    if (!currentId || collected.has(currentId)) {
      continue;
    }

    collected.add(currentId);
    const children = byParent.get(currentId) ?? [];
    stack.push(...children);
  }

  return [...collected];
}

async function getFamilyBranchItems(families: EntityRecord[], selectedFamilyId: string) {
  const familyIds = collectFamilyIds(families, selectedFamilyId);
  const itemGroups = await Promise.all(familyIds.map((familyId) => getFamilyItems(familyId)));
  const deduped = new Map<string, EntityRecord>();

  for (const items of itemGroups) {
    for (const item of items) {
      deduped.set(resolveEntityId(item, `item-${deduped.size + 1}`), item);
    }
  }

  return [...deduped.values()];
}

export async function renderBrandDetailRoute(bid: string, rest?: string[]) {
  const [rawView, rawFamilyId, rawYear] = rest ?? [];
  const currentView =
    rawView === "family"
      ? "family"
      : rawView === "discussion"
        ? "discussion"
        : rawView === "analystics" || rawView === "analytics"
          ? "analytics"
          : "info";

  const [entity, families] = await Promise.all([
    // Always track view regardless of which tab is being viewed
    getEntityDetail("brand", bid, true),
    getBrandFamilies(bid),
  ]);
  const defaultFamilyId = getDefaultBrandFamilyId(families);

  const selectedFamilyId =
    currentView === "family"
      ? rawFamilyId ?? defaultFamilyId
      : null;
  const selectedYear = currentView === "family" ? rawYear ?? null : null;
  const keywordCandidates = buildEntityKeywordCandidates(entity);

  const [
    popularItems,
    latestItems,
    familyItems,
    experiences,
    countData,
    stats,
    latestRatedItems,
    trendData,
    keywordNews,
  ] =
    await Promise.all([
      currentView === "info" ? getBrandPopularItems(bid) : Promise.resolve([]),
      currentView === "info" ? getBrandLatestItems(bid) : Promise.resolve([]),
      currentView === "family" && selectedFamilyId
        ? getFamilyBranchItems(families, selectedFamilyId)
        : Promise.resolve([]),
      currentView === "discussion" ? getEntityExperiences(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandCount(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandRatingStats(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandLatestRatedItems(bid) : Promise.resolve([]),
      keywordCandidates.length
        ? getKeywordTrendByCandidates(keywordCandidates)
        : Promise.resolve(null),
      keywordCandidates.length
        ? getKeywordNewsByCandidates(keywordCandidates)
        : Promise.resolve(null),
    ]);

  return (
    <BrandDetailRouteClient
      entityId={bid}
      initialEntity={entity}
      initialFamilies={families}
      initialPopularItems={popularItems}
      initialLatestItems={latestItems}
      initialSelectedFamilyId={selectedFamilyId}
      initialSelectedYear={selectedYear}
      initialFamilyItems={familyItems}
      initialExperiences={experiences}
      initialCountData={countData}
      initialStats={stats}
      initialLatestRatedItems={latestRatedItems}
      initialTrendData={trendData}
      initialKeywordNews={keywordNews}
      currentView={currentView}
    />
  );
}
