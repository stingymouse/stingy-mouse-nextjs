import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import {
  getBrandCount,
  getBrandFamilies,
  getBrandLatestItems,
  getBrandLatestRatedItems,
  getBrandPopularItems,
  getBrandRatingStats,
  getEntityDetail,
  getEntityExperiences,
  getFamilyItems,
  resolveEntityId,
} from "@/lib/stingy-mouse-api";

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
    getEntityDetail("brand", bid, currentView === "info"),
    getBrandFamilies(bid),
  ]);

  const selectedFamilyId =
    currentView === "family"
      ? rawFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null)
      : null;
  const selectedYear = currentView === "family" ? rawYear ?? null : null;

  const [popularItems, latestItems, familyItems, experiences, countData, stats, latestRatedItems] =
    await Promise.all([
      currentView === "info" ? getBrandPopularItems(bid) : Promise.resolve([]),
      currentView === "info" ? getBrandLatestItems(bid) : Promise.resolve([]),
      currentView === "family" && selectedFamilyId
        ? getFamilyItems(selectedFamilyId)
        : Promise.resolve([]),
      currentView === "discussion" ? getEntityExperiences(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandCount(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandRatingStats(bid) : Promise.resolve(null),
      currentView === "analytics" ? getBrandLatestRatedItems(bid) : Promise.resolve([]),
    ]);

  return (
    <BrandDetailPage
      entityId={bid}
      entity={entity}
      families={families}
      popularItems={popularItems}
      latestItems={latestItems}
      selectedFamilyId={selectedFamilyId}
      selectedYear={selectedYear}
      familyItems={familyItems}
      experiences={experiences}
      countData={countData}
      stats={stats}
      latestRatedItems={latestRatedItems}
      currentView={currentView}
    />
  );
}
