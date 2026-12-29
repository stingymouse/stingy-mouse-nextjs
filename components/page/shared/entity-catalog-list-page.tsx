import { EntityCatalogListControls } from "@/components/page/shared/entity-catalog-list-controls";
import { EntityRatingListGrid } from "@/components/page/shared/entity-rating-list-grid";
import { ListPageShell } from "@/components/page/shared/list-page-shell";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages, resolveEntitySortLabel } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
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
  currentQuery?: string | null;
};

export function EntityCatalogListPage({
  kind,
  items,
  page,
  sort,
  totalCount,
  locale,
  currentQuery = null,
}: EntityCatalogListPageProps) {
  const config = entityListConfig[kind];
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const messages = kind === "brand" ? appMessages.brandList : appMessages.siteList;
  const hasBackend = hasBackendOrigin();

  function appendSearchQuery(path: string) {
    if (!currentQuery) {
      return path;
    }
    const params = new URLSearchParams({ q: currentQuery });
    return `${path}?${params.toString()}`;
  }

  const totalPages =
    totalCount && totalCount > 0
      ? Math.max(Math.ceil(totalCount / config.pageSize), 1)
      : null;
  const previousHref =
    page > 1
      ? appendSearchQuery(buildLegacyListPath(config.basePath, page - 1, sort))
      : null;
  const shouldShowNext =
    totalPages !== null ? page < totalPages : items.length === config.pageSize;
  const nextHref = shouldShowNext
    ? appendSearchQuery(buildLegacyListPath(config.basePath, page + 1, sort))
    : null;
  const sortOptions = config.sortOptions.map((option) => ({
    label: resolveEntitySortLabel(
      kind,
      option.value,
      appMessages.filterSort,
      option.label,
    ),
    href: appendSearchQuery(buildLegacyListPath(config.basePath, 1, option.value)),
    active: option.value === sort,
  }));

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        aside={
          <EntityCatalogListControls
            kind={kind}
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            baseHref={buildLegacyListPath(config.basePath, 1, sort)}
            currentQuery={currentQuery}
            searchLabel={messages.searchLabel}
            searchPlaceholder={messages.searchPlaceholder}
            searchHint={messages.searchHint}
            searchLoadingText={messages.searchLoading}
            searchEmptyText={messages.searchEmpty}
            searchClearLabel={messages.searchClear}
            componentName={kind === "brand" ? "BrandListControls" : "SiteListControls"}
          />
        }
        compact
      />

      <ListPageShell
        empty={items.length === 0}
        emptyMessage={
          hasBackend
            ? currentQuery
              ? messages.searchEmpty
              : messages.noData
            : messages.backendMissing
        }
        paginationAriaLabel={getCommonMessages(locale).ui.paginationAria}
        pageLabel={`${listingMessages.page} ${page}${totalPages !== null ? ` ${listingMessages.of} ${totalPages}` : ""}`}
        previousLabel={listingMessages.previous}
        nextLabel={listingMessages.next}
        previousHref={previousHref}
        nextHref={nextHref}
        currentPage={page}
        totalPages={totalPages}
        totalCount={totalCount}
        buildPageHref={(targetPage) =>
          appendSearchQuery(buildLegacyListPath(config.basePath, targetPage, sort))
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
