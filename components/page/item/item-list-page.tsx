import { ItemListControls } from "@/components/page/item/item-list-controls";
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
  EntityRecord,
} from "@/lib/stingy-mouse-api";

type ItemListPageProps = {
  items: EntityRecord[];
  page: number;
  sort: string;
  totalCount: number | null;
  locale: SupportedLocale;
  selectedBrandId?: string | null;
  selectedBrandName?: string | null;
};

export function ItemListPage({
  items,
  page,
  sort,
  totalCount,
  locale,
  selectedBrandId,
  selectedBrandName,
}: ItemListPageProps) {
  const config = entityListConfig.item;
  const appMessages = getAppMessages(locale);
  const listingMessages = appMessages.listing;
  const messages = appMessages.itemList;
  const hasBackend = hasBackendOrigin();
  function appendBrandFilter(path: string) {
    if (!selectedBrandId) {
      return path;
    }

    const params = new URLSearchParams({ brandId: selectedBrandId });
    if (selectedBrandName) {
      params.set("brandName", selectedBrandName);
    }

    return `${path}?${params.toString()}`;
  }

  const totalPages =
    totalCount && totalCount > 0
      ? Math.max(Math.ceil(totalCount / config.pageSize), 1)
      : null;
  const previousHref =
    page > 1 ? appendBrandFilter(buildLegacyListPath(config.basePath, page - 1, sort)) : null;
  const shouldShowNext =
    totalPages !== null ? page < totalPages : items.length === config.pageSize;
  const nextHref = shouldShowNext
    ? appendBrandFilter(buildLegacyListPath(config.basePath, page + 1, sort))
    : null;
  const sortOptions = config.sortOptions.map((option) => ({
    label: resolveEntitySortLabel(
      "item",
      option.value,
      appMessages.filterSort,
      option.label,
    ),
    href: appendBrandFilter(buildLegacyListPath(config.basePath, 1, option.value)),
    active: option.value === sort,
  }));

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        aside={
          <ItemListControls
            sortOptions={sortOptions}
            groupLabel={appMessages.filterSort.sort}
            baseHref={buildLegacyListPath(config.basePath, 1, sort)}
            currentBrandId={selectedBrandId}
            currentBrandName={selectedBrandName}
            brandLabel={messages.brandFilterLabel}
            brandPlaceholder={messages.brandFilterPlaceholder}
            brandHint={messages.brandFilterHint}
            brandLoadingText={messages.brandFilterLoading}
            brandEmptyText={messages.brandFilterEmpty}
            brandClearLabel={messages.brandFilterClear}
          />
        }
        compact
      />

      <ListPageShell
        empty={items.length === 0}
        emptyMessage={hasBackend ? messages.noData : messages.backendMissing}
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
          appendBrandFilter(buildLegacyListPath(config.basePath, targetPage, sort))
        }
      >
        <EntityRatingListGrid
          items={items}
          kind="item"
          emptyImageLabel={appMessages.search.noImage}
        />
      </ListPageShell>
    </section>
  );
}
