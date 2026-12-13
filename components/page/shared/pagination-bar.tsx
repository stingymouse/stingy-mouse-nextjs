import Link from "next/link";

import { AppButtonLink } from "@/components/page/shared/app-button-link";

type PaginationBarProps = {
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
      aria-label="Pagination"
      className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-slate-500">
        {typeof totalCount === "number" && totalCount >= 0 ? (
          <>
            <span className="font-semibold text-slate-700">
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
          <AppButtonLink
            href={previousHref}
            className="!border-slate-200 !px-3.5 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
          >
            {previousLabel}
          </AppButtonLink>
        ) : null}

        {showPageNumbers ? (
          <div className="hidden items-center gap-1 sm:flex">
            {tokens.map((token, index) => {
              if (token === "ellipsis") {
                return (
                  <span
                    key={`ellipsis-${index}`}
                    aria-hidden="true"
                    className="px-2 text-sm text-slate-400"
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
                    className="inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-[#00b3b3] bg-[#00b3b3] px-3 text-sm font-semibold text-white"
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
                  className="inline-flex h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:bg-[#f4fbfb] hover:text-slate-900"
                >
                  {token}
                </Link>
              );
            })}
          </div>
        ) : null}

        {nextHref ? (
          <AppButtonLink
            href={nextHref}
            type="primary"
            className="!border-[#00b3b3] !bg-[#00b3b3] !px-3.5 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
          >
            {nextLabel}
          </AppButtonLink>
        ) : null}
      </div>
    </nav>
  );
}
