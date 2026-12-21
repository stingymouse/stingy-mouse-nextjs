import {
  NewsFeedItem,
  NewsFeedPagination,
  mapNewsRecordToFeedProps,
} from "@/components/page/news/news-feed-item";
import { NewsListControls } from "@/components/page/news/news-list-controls";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { SiteNewsListBundle } from "@/lib/stingy-mouse-api";
import {
  buildNewsPath,
  buildSiteNewsPagination,
} from "./site-news-panel.helpers";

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
  const items = newsList?.items ?? [];
  const sort = newsList?.sort ?? "created_at";
  const includeCrawled = newsList?.includeCrawled ?? false;
  const totalCount = newsList?.totalCount ?? null;
  const sortOptions = [
    { label: "Newest First", value: "created_at" },
    { label: "Most Popular", value: "popular" },
  ].map((option) => ({
    label: option.label,
    href: buildNewsPath(entityId, 1, option.value, includeCrawled),
    active: option.value === sort,
  }));
  const { totalPages, previousHref, nextHref } = buildSiteNewsPagination(
    entityId,
    currentNewsPage,
    sort,
    includeCrawled,
    totalCount,
    items.length,
  );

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
        <div className="space-y-3">
          {items.map((item) => {
            const feedProps = mapNewsRecordToFeedProps(item);
            return <NewsFeedItem key={feedProps.id} {...feedProps} />;
          })}
        </div>
      )}

      <NewsFeedPagination
        currentPage={currentNewsPage}
        totalPages={totalPages}
        previousHref={previousHref}
        nextHref={nextHref}
      />
    </div>
  );
}
