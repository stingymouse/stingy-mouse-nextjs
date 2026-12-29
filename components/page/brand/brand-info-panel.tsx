import Link from "next/link";

import { BrandFamilyPanel } from "@/components/page/brand/brand-family-panel";
import { BrandFamilyTree } from "@/components/page/brand/brand-family-tree";
import { BrandItemCardGrid } from "@/components/page/brand/brand-item-card-grid";
import {
  buildBrandFamilyTree,
  buildBrandPath,
} from "@/components/page/brand/brand-detail-helpers";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { resolveEntityId, resolveEntityTitle, type EntityRecord } from "@/lib/stingy-mouse-api";

type BrandInfoPanelProps = {
  entityId: string;
  families: EntityRecord[];
  popularItems: EntityRecord[];
  latestItems: EntityRecord[];
  selectedFamilyId?: string | null;
  selectedYear?: string | null;
  familyItems?: EntityRecord[];
  overviewStatus?: "loading" | "error";
  locale?: SupportedLocale;
};

export function BrandInfoPanel({
  entityId,
  families,
  popularItems,
  latestItems,
  selectedFamilyId = null,
  selectedYear = null,
  familyItems = [],
  overviewStatus,
  locale = "en",
}: BrandInfoPanelProps) {
  const brandCopy = getEntityDetailMessages(locale).brandDetail;
  const familyTree = buildBrandFamilyTree(families);
  const selectedFamily = selectedFamilyId
    ? families.find((family) => resolveEntityId(family, "") === selectedFamilyId)
    : undefined;
  const selectedFamilyDescription =
    selectedFamily && typeof selectedFamily.description === "string"
      ? selectedFamily.description
      : null;

  return (
    <div
      role="region"
      aria-label={brandCopy.overviewAria}
      className="grid gap-6 md:grid-cols-[16rem_minmax(0,1fr)]"
    >
      <section aria-label={brandCopy.productFamilies} className="min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-[var(--sm-text)]">
              {brandCopy.productFamilies}
            </h2>
            {families.length > 0 ? (
              <span className="sm-numeral inline-flex min-w-6 justify-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                {families.length}
              </span>
            ) : null}
          </div>
        </div>

        {selectedFamilyId ? (
          <Link
            href={buildBrandPath(entityId, "info")}
            prefetch={false}
            className="inline-flex items-center text-xs font-semibold text-[var(--sm-link)] hover:underline"
          >
            {brandCopy.allPopularAndLatest}
          </Link>
        ) : null}

        {familyTree.length ? (
          <BrandFamilyTree
            entityId={entityId}
            families={familyTree}
            selectedFamilyId={selectedFamilyId}
          />
        ) : (
          <p className="text-sm text-[var(--sm-text-muted)]">
            {brandCopy.noFamilies}
          </p>
        )}
      </section>

      <div className="min-w-0 space-y-6 border-t border-[var(--sm-border-subtle)] pt-5 md:border-t-0 md:border-l md:pt-0 md:pl-6">
        {selectedFamilyId ? (
          <BrandFamilyPanel
            key={selectedFamilyId}
            familyName={
              selectedFamily
                ? resolveEntityTitle(selectedFamily, brandCopy.catalog.familyCol)
                : null
            }
            familyDescription={selectedFamilyDescription}
            selectedYear={selectedYear}
            familyItems={familyItems}
          />
        ) : overviewStatus === "loading" ? (
          <div
            aria-busy="true"
            aria-label={brandCopy.popularAndLatestAria}
            role="status"
            className="space-y-4 motion-safe:animate-pulse"
          >
            <div
              aria-hidden="true"
              className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
            />
            <div
              aria-hidden="true"
              className="h-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
            />
          </div>
        ) : overviewStatus === "error" ? (
          <p className="text-sm text-[var(--sm-text-muted)]">
            {brandCopy.overviewError}
          </p>
        ) : (
          <>
            <section className="space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                  {brandCopy.communityFavorites}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                  {brandCopy.popularItems}
                </h2>
              </div>
              <BrandItemCardGrid
                items={popularItems}
                emptyMessage={brandCopy.noPopularItems}
                yearLabelTemplate={brandCopy.yearLabel}
                compact
              />
            </section>
            <section className="space-y-3 border-t border-[var(--sm-border-subtle)] pt-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
                  {brandCopy.recentReleases}
                </p>
                <h2 className="mt-0.5 text-lg font-semibold text-[var(--sm-text)]">
                  {brandCopy.latestItems}
                </h2>
              </div>
              <BrandItemCardGrid
                items={latestItems}
                emptyMessage={brandCopy.noLatestItems}
                yearLabelTemplate={brandCopy.yearLabel}
                compact
              />
            </section>
          </>
        )}
      </div>
    </div>
  );
}
