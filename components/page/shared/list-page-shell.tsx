import { ReactNode } from "react";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PaginationBar } from "@/components/page/shared/pagination-bar";

type ListPageShellProps = {
  empty: boolean;
  emptyMessage: string;
  paginationAriaLabel?: string;
  pageLabel: string;
  previousLabel: string;
  nextLabel: string;
  previousHref: string | null;
  nextHref: string | null;
  currentPage?: number;
  totalPages?: number | null;
  totalCount?: number | null;
  totalCountLabel?: string;
  buildPageHref?: (pageNumber: number) => string;
  children: ReactNode;
};

export function ListPageShell({
  empty,
  emptyMessage,
  paginationAriaLabel,
  pageLabel,
  previousLabel,
  nextLabel,
  previousHref,
  nextHref,
  currentPage,
  totalPages,
  totalCount,
  totalCountLabel,
  buildPageHref,
  children,
}: ListPageShellProps) {
  const showPagination = !empty || Boolean(previousHref || nextHref);

  return (
    <div className="space-y-4">
      {empty ? (
        <div className="sm-card p-6">
          <EmptyStateCard>{emptyMessage}</EmptyStateCard>
        </div>
      ) : (
        children
      )}

      {showPagination ? (
        <PaginationBar
          navAriaLabel={paginationAriaLabel}
          pageLabel={pageLabel}
          previousLabel={previousLabel}
          nextLabel={nextLabel}
          previousHref={previousHref}
          nextHref={nextHref}
          currentPage={currentPage}
          totalPages={totalPages}
          totalCount={totalCount}
          totalCountLabel={totalCountLabel}
          buildPageHref={buildPageHref}
        />
      ) : null}
    </div>
  );
}
