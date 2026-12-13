import { ReactNode } from "react";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { PaginationBar } from "@/components/page/shared/pagination-bar";

type ListPageShellProps = {
  empty: boolean;
  emptyMessage: string;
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
  return (
    <div className="rounded-2xl border border-[#d9eeee] bg-white p-5 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:p-6">
      {empty ? (
        <EmptyStateCard className="px-6 py-12 text-center">{emptyMessage}</EmptyStateCard>
      ) : (
        children
      )}

      <PaginationBar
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
    </div>
  );
}
