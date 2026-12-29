"use client";

import React from "react";
import Link from "next/link";
import { Tag } from "antd";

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
      className="mt-4 border-t border-[var(--sm-border-subtle)] pt-4"
      data-testid="entity-programs-section"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="m-0 text-xs font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          {programCopy.entitySection.heading}
        </h2>
        <Link
          href="/programs"
          className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
        >
          {programCopy.entitySection.browseAll}
        </Link>
      </div>
      <ul className="m-0 flex list-none flex-col gap-1.5 p-0">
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
              className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3 py-2 text-sm sm:flex-nowrap"
            >
              <Link
                href={`/programs/${encodeURIComponent(program.pkey)}`}
                className="max-w-full shrink-0 truncate font-semibold text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)] hover:underline"
              >
                {program.name}
              </Link>
              <span className="flex shrink-0 flex-wrap items-center gap-1.5 sm:flex-nowrap">
                {program.type ? (
                  <Tag
                    color={program.type === "membership" ? "gold" : "blue"}
                    className="!m-0"
                  >
                    {typeTagLabel}
                  </Tag>
                ) : null}
                {cardNetworkLabel ? (
                  <Tag color="cyan" className="!m-0">
                    {cardNetworkLabel}
                  </Tag>
                ) : null}
                {benefit ? (
                  <Tag color="green" className="!m-0">
                    {benefit}
                  </Tag>
                ) : null}
              </span>
              {program.description ? (
                <span
                  title={program.description}
                  className="min-w-0 flex-1 truncate text-xs text-[var(--sm-text-secondary)]"
                >
                  {program.description}
                </span>
              ) : null}
              <Link
                href={`/programs/${encodeURIComponent(program.pkey)}`}
                className="ml-auto shrink-0 whitespace-nowrap text-xs font-semibold text-[var(--sm-link)] hover:underline"
              >
                {programCopy.entitySection.howToSignUpAndAssociate}
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
