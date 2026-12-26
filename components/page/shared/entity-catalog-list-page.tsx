import { EntityRatingListGrid } from "@/components/page/shared/entity-rating-list-grid";
import { EntitySortSelect } from "@/components/page/shared/entity-sort-select";
import { ListPageShell } from "@/components/page/shared/list-page-shell";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import { buildLegacyListPath } from "@/lib/legacy-route";
import {
  entityListConfig,
  hasBackendOrigin,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

export type CatalogListKind = "brand" | "site";

export type EntityCatalogListPageProps = {
  kind: CatalogListKind;
  items: EntityRecord[];
  page: number;
  sort: string;
  totalCount: number | null;
  locale: SupportedLocale;
};

export function EntityCatalogListPage({
  kind,
  items,
  page,
  sort,
  totalCount,
  locale,
}: EntityCatalogListPageProps) {
  const config = entityListConfig[kind];
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const messages = kind === "brand" ? appMessages.brandList : appMessages.siteList;
  const hasBackend = hasBackendOrigin();
  const totalPages =
    totalCount && totalCount > 0
      ? Math.max(Math.ceil(totalCount / config.pageSize), 1)
      : null;
  const previousHref =
    page > 1 ? buildLegacyListPath(config.basePath, page - 1, sort) : null;
  const shouldShowNext =
    totalPages !== null ? page < totalPages : items.length === config.pageSize;
  const nextHref = shouldShowNext
    ? buildLegacyListPath(config.basePath, page + 1, sort)
    : null;
  const sortOptions = config.sortOptions.map((option) => ({
    label: option.label,
    href: buildLegacyListPath(config.basePath, 1, option.value),
    active: option.value === sort,
  }));

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        aside={
          <EntitySortSelect
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            componentName={kind === "brand" ? "BrandListControls" : "SiteListControls"}
          />
        }
        compact
      />

      <ListPageShell
        empty={items.length === 0}
        emptyMessage={hasBackend ? messages.noData : messages.backendMissing}
        pageLabel={`${listingMessages.page} ${page}${totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}`}
        previousLabel={listingMessages.previous}
        nextLabel={listingMessages.next}
        previousHref={previousHref}
        nextHref={nextHref}
        currentPage={page}
        totalPages={totalPages}
        totalCount={totalCount}
        buildPageHref={(targetPage) =>
          buildLegacyListPath(config.basePath, targetPage, sort)
        }
      >
        <EntityRatingListGrid
          items={items}
          kind={kind}
          emptyImageLabel={appMessages.search.noImage}
        />
      </ListPageShell>
    </section>
  );
}
