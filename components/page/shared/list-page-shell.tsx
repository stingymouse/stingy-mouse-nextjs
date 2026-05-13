import { ReactNode } from "react";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { EmptyStateCard } from "@/components/page/shared/empty-state-card";

type ListPageShellProps = {
  empty: boolean;
  emptyMessage: string;
  pageLabel: string;
  previousLabel: string;
  nextLabel: string;
  previousHref: string | null;
  nextHref: string | null;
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
  children,
}: ListPageShellProps) {
  return (
    <div className="border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
      {empty ? (
        <EmptyStateCard className="px-6 py-12 text-center">{emptyMessage}</EmptyStateCard>
      ) : (
        children
      )}

      <div className="mt-8 flex flex-col gap-4 border-t border-slate-100 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-slate-500">{pageLabel}</p>
        <div className="flex gap-3">
          {previousHref ? (
            <AppButtonLink
              href={previousHref}
              className="!border-slate-200 !px-4 !text-sm !font-medium !text-slate-700 !shadow-none hover:!border-[#9adede] hover:!text-slate-900"
            >
              {previousLabel}
            </AppButtonLink>
          ) : null}
          {nextHref ? (
            <AppButtonLink
              href={nextHref}
              type="primary"
              className="!border-[#00b3b3] !bg-[#00b3b3] !px-4 !text-sm !font-medium !text-white !shadow-none hover:!border-[#00989b] hover:!bg-[#00989b]"
            >
              {nextLabel}
            </AppButtonLink>
          ) : null}
        </div>
      </div>
    </div>
  );
}
