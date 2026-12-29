import Link from "next/link";

import { AppButtonLink } from "@/components/page/shared/app-button-link";

type PaginationBarProps = {
  navAriaLabel?: string;
  pageLabel: string;
  previousLabel?: string;
  nextLabel?: string;
  previousHref?: string | null;
  nextHref?: string | null;
  currentPage?: number;
  totalPages?: number | null;
  totalCount?: number | null;
  totalCountLabel?: string;
  buildPageHref?: (pageNumber: number) => string;
};

export function buildPaginationTokens(
  currentPage: number,
  totalPages: number,
): Array<number | "ellipsis"> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = new Set<number>([1, totalPages, currentPage]);
  for (let delta = -1; delta <= 1; delta += 1) {
    const candidate = currentPage + delta;
    if (candidate > 1 && candidate < totalPages) {
      pages.add(candidate);
    }
  }

  if (currentPage <= 3) {
    pages.add(2);
    pages.add(3);
    pages.add(4);
  }

  if (currentPage >= totalPages - 2) {
    pages.add(totalPages - 1);
    pages.add(totalPages - 2);
    pages.add(totalPages - 3);
  }

  const sorted = [...pages].sort((left, right) => left - right);
  const tokens: Array<number | "ellipsis"> = [];

  for (let index = 0; index < sorted.length; index += 1) {
    const pageNumber = sorted[index];
    const previous = sorted[index - 1];
    if (previous !== undefined && pageNumber - previous > 1) {
      tokens.push("ellipsis");
    }
    tokens.push(pageNumber);
  }

  return tokens;
}

export function PaginationBar({
  navAriaLabel = "Pagination",
  pageLabel,
  previousLabel = "Previous",
  nextLabel = "Next",
  previousHref,
  nextHref,
  currentPage,
  totalPages,
  totalCount,
  totalCountLabel,
  buildPageHref,
}: PaginationBarProps) {
  const showPageNumbers =
    typeof currentPage === "number" &&
    typeof totalPages === "number" &&
    totalPages > 1 &&
    typeof buildPageHref === "function";

  const tokens = showPageNumbers
    ? buildPaginationTokens(currentPage, totalPages)
    : [];

  return (
    <nav
      aria-label={navAriaLabel}
      className="mt-7 flex flex-col gap-4 border-t border-[var(--sm-border)] pt-5 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-[var(--sm-text-muted)]">
        {typeof totalCount === "number" && totalCount >= 0 ? (
          <>
            <span className="sm-numeral font-semibold text-[var(--sm-text)]">
              {totalCount.toLocaleString()}
            </span>
            {totalCountLabel ? ` ${totalCountLabel}` : ""}
            {" · "}
          </>
        ) : null}
        {pageLabel}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        {previousHref ? (
          <AppButtonLink href={previousHref} size="medium">
            {previousLabel}
          </AppButtonLink>
        ) : null}

        {showPageNumbers ? (
          <div className={previousHref || nextHref ? "hidden items-center gap-1 sm:flex" : "flex flex-wrap items-center gap-1"}>
            {tokens.map((token, index) => {
              if (token === "ellipsis") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="px-2 text-sm text-[var(--sm-text-muted)]"
                  >
                    …
                  </span>
                );
              }

              const isCurrent = token === currentPage;
              if (isCurrent) {
                return (
                  <span
                    key={token}
                    aria-current="page"
                    className="sm-numeral inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-primary)] bg-[var(--sm-primary)] px-3 text-sm font-semibold text-[var(--sm-primary-contrast)]"
                  >
                    {token}
                  </span>
                );
              }

              return (
                <Link
                  key={token}
                  href={buildPageHref(token)}
                  data-nav-link="true"
                  className="sm-numeral inline-flex h-10 min-w-10 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 text-sm font-medium text-[var(--sm-text-secondary)] transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface-subtle)] hover:text-[var(--sm-text)]"
                >
                  {token}
                </Link>
              );
            })}
          </div>
        ) : null}

        {nextHref ? (
          <AppButtonLink href={nextHref} type="primary" size="medium">
            {nextLabel}
          </AppButtonLink>
        ) : null}
      </div>
    </nav>
  );
}
