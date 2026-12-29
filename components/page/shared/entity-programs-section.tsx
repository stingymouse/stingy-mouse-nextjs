"use client";

import React from "react";
import Link from "next/link";
import { GiftOutlined } from "@ant-design/icons";

import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getProgramMessages } from "@/i18n/get-program-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramSummary,
} from "@/lib/program-pricing";

type EntityProgramsSectionProps = {
  entityId: string;
  entityType: "brand" | "site";
};

/**
 * Informational Programs panel for brand/site detail pages. Lists the
 * entity's active programs (credit-card perks, memberships, ...) and
 * renders nothing at all when there are none or while loading.
 */
export function EntityProgramsSection({
  entityId,
  entityType,
}: EntityProgramsSectionProps) {
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const [programs, setPrograms] = React.useState<ProgramSummary[]>([]);
  const [loaded, setLoaded] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetchBackendWithAuth<{
          data?: Record<string, unknown>[];
        }>("/program/list", {
          method: "POST",
          body: JSON.stringify({
            entity_id: entityId,
            entity_type: entityType,
            active_only: true,
            offset: 0,
            num: 20,
          }),
        });
        const data = unwrapBackendData(response);
        if (!cancelled && Array.isArray(data)) {
          setPrograms(
            data
              .map((item) => normalizeProgramRecord(item))
              .filter((item): item is ProgramSummary => item !== null),
          );
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoaded(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [entityId, entityType]);

  if (!loaded || programs.length === 0) {
    return null;
  }

  return (
    <section
      className="mt-4 space-y-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5"
      data-testid="entity-programs-section"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="m-0 truncate text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
          {programCopy.entitySection.heading}
        </h2>
        <Link
          href="/programs"
          className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[var(--sm-link)] transition hover:underline"
        >
          {programCopy.entitySection.browseAll}
        </Link>
      </div>
      <ul className="m-0 list-none space-y-1 p-0">
        {programs.map((program) => {
          const benefit = formatProgramBenefitBadge(
            program,
            programCopy.benefits,
          );
          const cardNetworkLabel = formatCardNetworkLabel(
            program.card_network,
            programCopy.cardNetworks,
          );
          const typeTagLabel =
            program.type === "credit_card"
              ? programCopy.types.credit_card
              : program.type === "membership"
                ? programCopy.types.membership
                : programCopy.types.other;

          return (
            <li
              key={program.pkey}
              className="flex items-center justify-between gap-2 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs"
            >
              <div className="flex min-w-0 flex-1 items-center gap-1.5">
                <GiftOutlined
                  aria-hidden="true"
                  className="shrink-0 text-xs text-[var(--sm-link)]"
                />
                <Link
                  href={`/programs/${encodeURIComponent(program.pkey)}`}
                  className="shrink-0 truncate font-semibold text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)] hover:underline"
                >
                  {program.name}
                </Link>
                {program.type ? (
                  <span
                    className={
                      program.type === "membership"
                        ? "shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-amber-500/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-amber-700 dark:text-amber-300"
                        : "shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[var(--sm-link)]"
                    }
                  >
                    {typeTagLabel}
                  </span>
                ) : null}
                {cardNetworkLabel ? (
                  <span className="shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-sky-500/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-sky-700 dark:text-sky-300">
                    {cardNetworkLabel}
                  </span>
                ) : null}
                {benefit ? (
                  <span className="shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-emerald-600/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-emerald-700 dark:text-emerald-300">
                    {benefit}
                  </span>
                ) : null}
                {program.description ? (
                  <span
                    title={program.description}
                    className="hidden min-w-0 flex-1 truncate text-[11px] text-[var(--sm-text-muted)] sm:inline"
                  >
                    {program.description}
                  </span>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px]">
                <Link
                  href="/user-panel#programs"
                  className="font-semibold text-[var(--sm-text-secondary)] transition hover:text-[var(--sm-link)] hover:underline"
                >
                  {programCopy.newsBanner.addShort}
                </Link>
                <span
                  aria-hidden="true"
                  className="text-[var(--sm-border-strong)]"
                >
                  ·
                </span>
                <Link
                  href={`/programs/${encodeURIComponent(program.pkey)}`}
                  className="font-semibold text-[var(--sm-link)] transition hover:underline"
                >
                  {programCopy.newsBanner.howToSignUp}
                </Link>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
