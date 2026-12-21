"use client";

import React from "react";
import Link from "next/link";
import {
  CheckCircleFilled,
  GiftOutlined,
  RightOutlined,
} from "@ant-design/icons";

import { formatPrice } from "@/components/page/shared/entity-detail-format";
import { useAuth } from "@/components/providers/auth-provider";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramPricingResult,
  type ProgramSummary,
  type SalesTaxSummary,
} from "@/lib/program-pricing";
import { resolveEntityId, type EntityRecord } from "@/lib/stingy-mouse-api";

type UseNewsProgramsArgs = {
  siteId: string;
  brandId: string;
  enabled: boolean;
};

const EMPTY_PROGRAM_IDS: ReadonlySet<string> = new Set();

export function useNewsPrograms({
  siteId,
  brandId,
  enabled,
}: UseNewsProgramsArgs) {
  const auth = useAuth();
  const [matchingPrograms, setMatchingPrograms] = React.useState<
    ProgramSummary[]
  >([]);
  const [joinedProgramIds, setJoinedProgramIds] = React.useState<Set<string>>(
    () => new Set(),
  );
  const canLoad = enabled && Boolean(siteId || brandId);

  React.useEffect(() => {
    if (!canLoad) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const requests: Array<
          Promise<{ data?: Record<string, unknown>[] } | null>
        > = [];
        if (siteId) {
          requests.push(
            fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
              "/program/list",
              {
                method: "POST",
                body: JSON.stringify({
                  entity_id: siteId,
                  entity_type: "site",
                  active_only: true,
                  offset: 0,
                  num: 20,
                }),
              },
            ),
          );
        }
        if (brandId) {
          requests.push(
            fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
              "/program/list",
              {
                method: "POST",
                body: JSON.stringify({
                  entity_id: brandId,
                  entity_type: "brand",
                  active_only: true,
                  offset: 0,
                  num: 20,
                }),
              },
            ),
          );
        }

        const minePromise = auth.user
          ? fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
              "/program/mine",
              {
                method: "POST",
                body: JSON.stringify({ offset: 0, num: 100 }),
              },
            )
          : Promise.resolve(null);

        const [programResponses, mineResponse] = await Promise.all([
          Promise.all(requests),
          minePromise,
        ]);

        if (cancelled) {
          return;
        }

        const byId = new Map<string, ProgramSummary>();
        for (const response of programResponses) {
          const rows = unwrapBackendData(response);
          if (!Array.isArray(rows)) {
            continue;
          }
          for (const row of rows) {
            const normalized = normalizeProgramRecord(row);
            if (normalized && !byId.has(normalized.pkey)) {
              byId.set(normalized.pkey, normalized);
            }
          }
        }
        setMatchingPrograms(Array.from(byId.values()));

        const mineRows = unwrapBackendData(mineResponse);
        if (Array.isArray(mineRows)) {
          setJoinedProgramIds(
            new Set(
              mineRows
                .map((row) => resolveEntityId(row as EntityRecord, ""))
                .filter(Boolean),
            ),
          );
        } else {
          setJoinedProgramIds(new Set());
        }
      } catch (error) {
        if (!cancelled) {
          console.error(error);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [auth.user, brandId, canLoad, siteId]);

  return {
    matchingPrograms: canLoad ? matchingPrograms : [],
    joinedProgramIds: canLoad ? joinedProgramIds : EMPTY_PROGRAM_IDS,
  };
}

type NewsProgramPriceSummaryProps = {
  numericPrice: number | null;
  pricing: ProgramPricingResult;
  salesTax: SalesTaxSummary | null;
};

/**
 * Compact tax & program adjustment breakdown rendered inside the News Detail
 * hero price card.
 */
export function NewsProgramPriceSummary({
  numericPrice,
  pricing,
  salesTax,
}: NewsProgramPriceSummaryProps) {
  if (numericPrice === null) {
    return null;
  }

  const hasProgramPriceReduction = pricing.programDiscountAmount > 0;
  const hasTaxLine = salesTax !== null && pricing.effectiveTaxAmount !== null;
  const bestUnjoined = pricing.bestUnjoinedProgram;

  if (
    !hasProgramPriceReduction &&
    !pricing.taxExemptApplied &&
    !hasTaxLine &&
    !bestUnjoined
  ) {
    return null;
  }

  const bestUnjoinedBadge = bestUnjoined
    ? formatProgramBenefitBadge(bestUnjoined)
    : null;

  return (
    <div
      className="mt-2.5 space-y-1.5 border-t border-[var(--sm-border-subtle)] pt-2.5 text-xs lg:text-right"
      data-testid="news-program-price-summary"
    >
      {hasProgramPriceReduction ? (
        <p className="m-0 font-semibold text-[var(--sm-accent-emerald)]">
          Program price applied (save {formatPrice(pricing.programDiscountAmount)})
        </p>
      ) : null}

      {pricing.taxExemptApplied ? (
        <p className="m-0 font-semibold text-[var(--sm-accent-emerald)]">
          Sales tax waived with your program
          {pricing.taxSavedAmount > 0
            ? ` (save ${formatPrice(pricing.taxSavedAmount)} est. tax)`
            : ""}
        </p>
      ) : null}

      {hasTaxLine && salesTax ? (
        <p className="m-0 text-[var(--sm-text-secondary)]">
          {pricing.taxExemptApplied
            ? `Est. tax (${salesTax.name ?? "ZIP"}): $0.00`
            : `Est. tax (${salesTax.name ?? "ZIP"} ${salesTax.totalRate}%): ${formatPrice(pricing.effectiveTaxAmount ?? 0)}`}
          {pricing.adjustedTotalWithTax !== null
            ? ` · Est. total ${formatPrice(pricing.adjustedTotalWithTax)}`
            : ""}
        </p>
      ) : null}

      {pricing.joinedPrograms.length === 0 && bestUnjoined ? (
        <p className="m-0">
          <Link
            href="/user-panel#programs"
            className="font-semibold text-[var(--sm-link)] transition hover:underline"
          >
            Qualify for extra discount with {bestUnjoined.name}
            {bestUnjoinedBadge ? ` (${bestUnjoinedBadge})` : ""}
          </Link>
        </p>
      ) : null}
    </div>
  );
}

type NewsProgramTagsBannerProps = {
  numericPrice: number | null;
  pricing: ProgramPricingResult;
};

/**
 * Interactive program perk tags for a news deal:
 * - Joined matching programs show a green check mark reminding the user to use
 *   their program at checkout.
 * - Unjoined matching programs show a clickable tag explaining the user
 *   qualifies for extra savings and routing to /user-panel#programs to add the
 *   program tag, plus a link to /programs/[id] to learn how to sign up.
 */
export function NewsProgramTagsBanner({
  numericPrice,
  pricing,
}: NewsProgramTagsBannerProps) {
  if (
    pricing.joinedPrograms.length === 0 &&
    pricing.unjoinedPrograms.length === 0
  ) {
    return null;
  }

  return (
    <div
      className="space-y-2.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4"
      data-testid="news-program-tags-banner"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
          Matching Programs & Extra Savings
        </p>
        <Link
          href="/programs"
          className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
        >
          Explore all programs →
        </Link>
      </div>

      <div className="space-y-2">
        {pricing.joinedPrograms.map((program) => {
          const benefit = formatProgramBenefitBadge(program);
          return (
            <div
              key={program.pkey}
              data-testid={`joined-program-tag-${program.pkey}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <CheckCircleFilled
                  aria-hidden="true"
                  className="text-base text-emerald-600 dark:text-emerald-400"
                />
                <span className="font-semibold text-[var(--sm-text)]">
                  Using {program.name}
                </span>
                {benefit ? (
                  <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-emerald-600/15 px-2 py-0.5 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    {benefit}
                  </span>
                ) : null}
                <span className="text-xs text-[var(--sm-text-secondary)]">
                  Please use this program at checkout to receive your adjusted price.
                </span>
              </div>
              <Link
                href={`/programs/${encodeURIComponent(program.pkey)}`}
                className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                Program guide
              </Link>
            </div>
          );
        })}

        {pricing.unjoinedPrograms.map((program) => {
          const benefit = formatProgramBenefitBadge(program);
          let extraSavingsHint: string | null = null;
          if (
            numericPrice !== null &&
            numericPrice > 0 &&
            program.benefit_type === "percent_off" &&
            program.benefit_value
          ) {
            extraSavingsHint = `save ${formatPrice((numericPrice * program.benefit_value) / 100)}`;
          } else if (
            numericPrice !== null &&
            numericPrice > 0 &&
            program.benefit_type === "dollar_off" &&
            program.benefit_value
          ) {
            extraSavingsHint = `save ${formatPrice(Math.min(numericPrice, program.benefit_value))}`;
          } else if (
            program.benefit_type === "tax_exempt" &&
            pricing.estimatedTaxAmount !== null &&
            pricing.estimatedTaxAmount > 0
          ) {
            extraSavingsHint = `save ~${formatPrice(pricing.estimatedTaxAmount)} est. tax`;
          }

          return (
            <div
              key={program.pkey}
              data-testid={`unjoined-program-tag-${program.pkey}`}
              className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3.5 py-2.5 text-sm"
            >
              <Link
                href="/user-panel#programs"
                className="group flex flex-wrap items-center gap-2 no-underline"
              >
                <GiftOutlined
                  aria-hidden="true"
                  className="text-base text-[var(--sm-link)]"
                />
                <span className="font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)] group-hover:underline">
                  You qualify for extra discount with {program.name}
                </span>
                {benefit ? (
                  <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2 py-0.5 text-xs font-bold text-[var(--sm-link)]">
                    {benefit}
                  </span>
                ) : null}
                {extraSavingsHint ? (
                  <span className="text-xs font-semibold text-[var(--sm-accent-emerald)]">
                    ({extraSavingsHint})
                  </span>
                ) : null}
                <span className="inline-flex items-center gap-0.5 text-xs font-medium text-[var(--sm-text-muted)]">
                  Add in User Settings
                  <RightOutlined aria-hidden="true" className="text-[10px]" />
                </span>
              </Link>
              <Link
                href={`/programs/${encodeURIComponent(program.pkey)}`}
                className="text-xs font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                How to sign up
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
