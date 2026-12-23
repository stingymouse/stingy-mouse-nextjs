import Link from "next/link";

import { NewsListControls } from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import { PaginationBar } from "@/components/page/shared/pagination-bar";
import {
  entityListConfig,
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type SiteNewsListBundle,
} from "@/lib/stingy-mouse-api";

import { buildNewsPath } from "./site-news-panel.helpers";

type SiteNewsPanelProps = {
  entityId: string;
  newsList: SiteNewsListBundle | null;
  currentNewsPage: number;
};

export function SiteNewsPanel({
  entityId,
  newsList,
  currentNewsPage,
}: SiteNewsPanelProps) {
  const { defaultSort, pageSize } = entityListConfig.news;
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? defaultSort;
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: defaultSort },
    { label: "Most Viewed", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildNewsPath(entityId, 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const totalPages = totalCount === null ? null : Math.ceil(totalCount / pageSize);
  const availablePages = totalPages ?? currentNewsPage + Number(items.length === pageSize);
  const pageLabel = totalPages === 0
    ? "0 pages"
    : `Page ${currentNewsPage}${totalPages === null ? "" : ` of ${totalPages}`}`;

  return (
    <div className="space-y-5">
      <NewsListControls
        sortOptions={sortOptions}
        groupLabel="Sort"
        updatesLabel="Auto posted"
        onLabel="Shown"
        offLabel="Hidden"
        includeCrawled={includeCrawled}
        toggleHref={buildNewsPath(entityId, 1, sort, !includeCrawled)}
      />

      {items.length === 0 ? (
        <EmptyStateCard>
          No site news is available for this view yet.
        </EmptyStateCard>
      ) : (
        <div className="overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]">
          <table aria-label="Related News" className="w-full border-collapse text-left text-sm">
            <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
              <tr>
                <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">Title</th>
                <th scope="col" className="w-[28%] px-2 py-2.5 font-semibold sm:px-4">Item</th>
                <th scope="col" className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--sm-border-subtle)]">
              {items.map((news, index) => {
                const newsId = resolveEntityId(news, "");
                const title = resolveEntityTitle(news, "News");
                const item = resolveNestedEntity(news, "Item");
                const itemName = item ? resolveEntityTitle(item, "") : "";
                const itemId = item ? resolveEntityId(item, "") : "";
                const price = readNumber(
                  typeof news.price === "string" ? news.price.trim() || null : news.price,
                );

                return (
                  <tr key={newsId || `news-${index + 1}`} className="hover:bg-[var(--sm-surface-subtle)]/60">
                    <td className="px-2.5 py-3 align-top font-medium wrap-anywhere sm:px-4">
                      {newsId ? (
                        <Link
                          href={`/news-detail/${encodeURIComponent(newsId)}`}
                          prefetch={false}
                          className="text-[var(--sm-link)] hover:underline"
                        >
                          {title}
                        </Link>
                      ) : title}
                    </td>
                    <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                      {itemName && itemId ? (
                        <Link
                          href={`/item-detail/${encodeURIComponent(itemId)}`}
                          prefetch={false}
                          className="text-[var(--sm-link)] hover:underline"
                        >
                          {itemName}
                        </Link>
                      ) : itemName || "—"}
                    </td>
                    <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                      {(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PaginationBar
        pageLabel={pageLabel}
        currentPage={currentNewsPage}
        totalPages={availablePages}
        totalCount={totalCount}
        totalCountLabel={totalCount === 1 ? "deal" : "deals"}
        buildPageHref={(page) => buildNewsPath(entityId, page, sort, includeCrawled)}
      />
    </div>
  );
}
