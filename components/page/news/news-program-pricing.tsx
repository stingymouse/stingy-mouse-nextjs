"use client";

import React from "react";
import Link from "next/link";
import { Popover } from "antd";
import {
  CheckCircleFilled,
  GiftOutlined,
  InfoCircleOutlined,
  RightOutlined,
} from "@ant-design/icons";

import { formatPrice } from "@/components/page/shared/entity-detail-format";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramPricingResult,
  type ProgramScenarioBreakdown,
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

type YourPriceMessages = ReturnType<typeof getNewsDetailMessages>["yourPrice"];

function formatMoney(value: number): string {
  return String(formatPrice(value));
}

function formatScenarioTaxCell(
  scenario: ProgramScenarioBreakdown | null,
  copy: YourPriceMessages,
): { text: string; emphasize: boolean } {
  if (!scenario) {
    return { text: "—", emphasize: false };
  }
  if (scenario.taxExemptApplied) {
    return { text: copy.waivedTax, emphasize: true };
  }
  if (scenario.effectiveTaxAmount !== null) {
    return { text: formatMoney(scenario.effectiveTaxAmount), emphasize: false };
  }
  return { text: copy.setZipPrompt, emphasize: false };
}

function renderYourProgramsCell(
  programs: ProgramSummary[],
  noProgramLabel: string,
): React.ReactNode {
  if (programs.length === 0) {
    return <span className="text-[var(--sm-text-muted)]">{noProgramLabel}</span>;
  }

  return (
    <div className="flex flex-col items-end gap-1">
      {programs.map((program) => {
        const badge = formatProgramBenefitBadge(program);
        return (
          <div
            key={program.pkey}
            className="flex flex-wrap items-center justify-end gap-1"
          >
            <Link
              href={`/programs/${encodeURIComponent(program.pkey)}`}
              className="font-semibold text-[var(--sm-link)] hover:underline"
            >
              {program.name}
            </Link>
            {badge ? (
              <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-bold text-[var(--sm-accent-emerald)]">
                {badge}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function renderBestProgramCell(
  bestProgram: ProgramSummary | null,
  noBestProgramLabel: string,
): React.ReactNode {
  if (!bestProgram) {
    return (
      <span className="text-[var(--sm-text-muted)]">{noBestProgramLabel}</span>
    );
  }

  const badge = formatProgramBenefitBadge(bestProgram);
  return (
    <div className="flex flex-wrap items-center justify-end gap-1">
      <Link
        href={`/programs/${encodeURIComponent(bestProgram.pkey)}`}
        className="font-semibold text-[var(--sm-link)] hover:underline"
      >
        {bestProgram.name}
      </Link>
      {badge ? (
        <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--sm-link)]">
          {badge}
        </span>
      ) : null}
    </div>
  );
}

function formatScenarioDiscountCell(
  scenario: ProgramScenarioBreakdown | null,
): { text: string; emphasize: boolean } {
  if (!scenario) {
    return { text: "—", emphasize: false };
  }
  if (scenario.discountAmount > 0) {
    return { text: `-${formatPrice(scenario.discountAmount)}`, emphasize: true };
  }
  return { text: "$0.00", emphasize: false };
}

function resolveComparisonHeaderBadge(
  pricing: ProgramPricingResult,
  copy: YourPriceMessages,
): { text: string; emerald: boolean } | null {
  if (pricing.extraSavingsWithBestProgram > 0 && !pricing.userHasBestProgram) {
    return {
      text: copy.saveMoreBadge(formatMoney(pricing.extraSavingsWithBestProgram)),
      emerald: false,
    };
  }
  if (
    !pricing.userHasBestProgram &&
    pricing.bestProgram?.benefit_type === "tax_exempt"
  ) {
    return { text: copy.saveSalesTaxBadge, emerald: false };
  }
  if (pricing.userHasBestProgram && pricing.bestProgram) {
    return { text: copy.bestDiscountBadge, emerald: true };
  }
  return null;
}

function resolveComparisonFooterNote(
  pricing: ProgramPricingResult,
  copy: YourPriceMessages,
): string {
  if (pricing.userHasBestProgram && pricing.bestProgram) {
    return copy.bestAppliedFooter;
  }
  if (pricing.bestProgram && pricing.extraSavingsWithBestProgram > 0) {
    return copy.switchFooter(
      pricing.bestProgram.name,
      formatMoney(pricing.extraSavingsWithBestProgram),
    );
  }
  if (pricing.bestProgram?.benefit_type === "tax_exempt") {
    return copy.taxExemptFooter(pricing.bestProgram.name);
  }
  return copy.noProgramFooter;
}

function renderScenarioTotalCell(
  scenario: ProgramScenarioBreakdown | null,
  excludesTaxHint: string,
): React.ReactNode {
  if (!scenario) {
    return <span className="text-[var(--sm-text-muted)]">—</span>;
  }
  return (
    <>
      <span>{formatPrice(scenario.totalPrice)}</span>
      {!scenario.includesTax ? (
        <span className="ml-1 text-[10px] font-medium text-[var(--sm-text-muted)]">
          {excludesTaxHint}
        </span>
      ) : null}
    </>
  );
}

function YourPriceComparisonTooltip({
  pricing,
  salesTax,
  copy,
}: {
  pricing: ProgramPricingResult;
  salesTax: SalesTaxSummary | null;
  copy: YourPriceMessages;
}) {
  const { yourScenario, bestProgram, bestProgramScenario } = pricing;

  if (!yourScenario) {
    return null;
  }

  const taxHeaderLabel = salesTax
    ? `${copy.estTaxRow} (${salesTax.name ?? "ZIP"} ${salesTax.totalRate}%)`
    : copy.estTaxRow;
  const yourDiscountCell = formatScenarioDiscountCell(yourScenario);
  const bestDiscountCell = formatScenarioDiscountCell(bestProgramScenario);
  const yourTaxCell = formatScenarioTaxCell(yourScenario, copy);
  const bestTaxCell = formatScenarioTaxCell(bestProgramScenario, copy);
  const shippingText =
    yourScenario.shippingAmount > 0
      ? formatPrice(yourScenario.shippingAmount)
      : copy.freeLabel;
  const headerBadge = resolveComparisonHeaderBadge(pricing, copy);
  const footerNote = resolveComparisonFooterNote(pricing, copy);

  return (
    <div
      data-testid="your-price-comparison-tooltip"
      className="sm-numeral w-[min(520px,calc(100vw-2rem))] rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-elevated)] p-4 text-left text-[var(--sm-text)] shadow-[var(--sm-shadow-hover)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--sm-border-subtle)] pb-2.5">
        <p className="m-0 text-sm font-bold text-[var(--sm-text)]">
          {copy.tooltipTitle}
        </p>
        {headerBadge ? (
          <span
            className={[
              "inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] px-2.5 py-0.5 text-[11px] font-bold",
              headerBadge.emerald
                ? "bg-emerald-500/15 text-[var(--sm-accent-emerald)]"
                : "bg-[var(--sm-surface-tint)] text-[var(--sm-link)]",
            ].join(" ")}
          >
            {headerBadge.emerald ? (
              <CheckCircleFilled aria-hidden="true" className="text-[11px]" />
            ) : null}
            {headerBadge.text}
          </span>
        ) : null}
      </div>

      <div
        role="region"
        aria-label={copy.tableCaption}
        tabIndex={0}
        className="mt-3 overflow-x-auto"
      >
        <table className="w-full border-collapse text-xs">
          <caption className="sr-only">{copy.tableCaption}</caption>
          <thead>
            <tr className="border-b border-[var(--sm-border)] text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--sm-text-muted)]">
              <th scope="col" className="py-2 pr-3 text-left font-bold">
                {copy.breakdownColumn}
              </th>
              <th scope="col" className="px-3 py-2 text-right font-bold">
                {copy.yourPriceColumn}
              </th>
              <th scope="col" className="py-2 pl-3 text-right font-bold">
                {copy.bestProgramColumn}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sm-border-subtle)]">
            <tr>
              <th
                scope="row"
                className="py-2 pr-3 text-left align-top font-semibold text-[var(--sm-text-secondary)]"
              >
                {copy.programRow}
              </th>
              <td className="px-3 py-2 text-right align-top">
                {renderYourProgramsCell(yourScenario.programs, copy.noProgram)}
              </td>
              <td className="py-2 pl-3 text-right align-top">
                {renderBestProgramCell(bestProgram, copy.noBestProgram)}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-2 pr-3 text-left font-medium text-[var(--sm-text-secondary)]"
              >
                {copy.dealPriceRow}
              </th>
              <td className="px-3 py-2 text-right font-medium text-[var(--sm-text)]">
                {formatPrice(yourScenario.basePrice)}
              </td>
              <td className="py-2 pl-3 text-right font-medium text-[var(--sm-text)]">
                {bestProgramScenario
                  ? formatPrice(bestProgramScenario.basePrice)
                  : "—"}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-2 pr-3 text-left font-medium text-[var(--sm-text-secondary)]"
              >
                {copy.programDiscountRow}
              </th>
              <td
                className={[
                  "px-3 py-2 text-right font-semibold",
                  yourDiscountCell.emphasize
                    ? "text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text-muted)]",
                ].join(" ")}
              >
                {yourDiscountCell.text}
              </td>
              <td
                className={[
                  "py-2 pl-3 text-right font-semibold",
                  bestDiscountCell.emphasize
                    ? "text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text-muted)]",
                ].join(" ")}
              >
                {bestDiscountCell.text}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-2 pr-3 text-left font-medium text-[var(--sm-text-secondary)]"
              >
                {copy.shippingRow}
              </th>
              <td className="px-3 py-2 text-right text-[var(--sm-text)]">
                {shippingText}
              </td>
              <td className="py-2 pl-3 text-right text-[var(--sm-text)]">
                {bestProgramScenario ? shippingText : "—"}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-2 pr-3 text-left font-medium text-[var(--sm-text-secondary)]"
              >
                {taxHeaderLabel}
              </th>
              <td
                className={[
                  "px-3 py-2 text-right",
                  yourTaxCell.emphasize
                    ? "font-semibold text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text)]",
                ].join(" ")}
              >
                {yourTaxCell.text}
              </td>
              <td
                className={[
                  "py-2 pl-3 text-right",
                  bestTaxCell.emphasize
                    ? "font-semibold text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text)]",
                ].join(" ")}
              >
                {bestTaxCell.text}
              </td>
            </tr>

            <tr className="border-t-2 border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]">
              <th
                scope="row"
                className="rounded-l-[var(--sm-radius-sm)] py-2.5 pl-2 pr-3 text-left text-xs font-bold text-[var(--sm-text)]"
              >
                {copy.totalPriceRow}
              </th>
              <td className="px-3 py-2.5 text-right text-sm font-extrabold text-[var(--sm-text)]">
                {renderScenarioTotalCell(yourScenario, copy.excludesTaxHint)}
              </td>
              <td className="rounded-r-[var(--sm-radius-sm)] py-2.5 pl-3 pr-2 text-right text-sm font-extrabold text-[var(--sm-accent-emerald)]">
                {renderScenarioTotalCell(
                  bestProgramScenario,
                  copy.excludesTaxHint,
                )}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="mt-3 space-y-1.5 border-t border-[var(--sm-border-subtle)] pt-2.5 text-xs">
        <p className="m-0 text-[var(--sm-text-secondary)]">{footerNote}</p>
        {!salesTax ? (
          <p className="m-0 text-[11px] text-[var(--sm-text-muted)]">
            {copy.addZipHint}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {bestProgram ? (
            <Link
              href={`/programs/${encodeURIComponent(bestProgram.pkey)}`}
              className="font-semibold text-[var(--sm-link)] hover:underline"
            >
              {copy.howToSignUp} →
            </Link>
          ) : (
            <Link
              href="/programs"
              className="font-semibold text-[var(--sm-link)] hover:underline"
            >
              {copy.explorePrograms} →
            </Link>
          )}
          <Link
            href="/user-panel#programs"
            className="font-semibold text-[var(--sm-link)] hover:underline"
          >
            {copy.managePrograms}
          </Link>
        </div>
      </div>
    </div>
  );
}

/**
 * Compact "Your price" breakdown and hoverable comparison tooltip table
 * rendered inside the News Detail hero price card.
 */
export function NewsProgramPriceSummary({
  numericPrice,
  pricing,
  salesTax,
}: NewsProgramPriceSummaryProps) {
  const locale = useLocaleOrDefault();
  const copy = getNewsDetailMessages(locale).yourPrice;
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (numericPrice === null || !pricing.yourScenario) {
    return null;
  }

  const { yourScenario, bestProgram, extraSavingsWithBestProgram, userHasBestProgram } =
    pricing;
  const hasProgramPriceReduction = pricing.programDiscountAmount > 0;
  const hasTaxLine = salesTax !== null && pricing.effectiveTaxAmount !== null;
  const bestUnjoined = pricing.bestUnjoinedProgram;
  const bestUnjoinedBadge = bestUnjoined
    ? formatProgramBenefitBadge(bestUnjoined)
    : null;
  let upgradeCallout: string | null = null;
  if (!userHasBestProgram && bestProgram && extraSavingsWithBestProgram > 0) {
    upgradeCallout = `${copy.saveMoreBadge(formatMoney(extraSavingsWithBestProgram))} with ${bestProgram.name}`;
  } else if (pricing.joinedPrograms.length === 0 && bestUnjoined) {
    upgradeCallout = `Qualify for extra discount with ${bestUnjoined.name}${bestUnjoinedBadge ? ` (${bestUnjoinedBadge})` : ""}`;
  }

  return (
    <div
      className="mt-2.5 space-y-1.5 border-t border-[var(--sm-border-subtle)] pt-2.5 text-xs lg:text-right"
      data-testid="news-program-price-summary"
    >
      <Popover
        open={open}
        onOpenChange={setOpen}
        trigger={["hover", "focus", "click"]}
        placement="bottomRight"
        mouseEnterDelay={0.1}
        mouseLeaveDelay={0.2}
        arrow={false}
        styles={{
          root: { maxWidth: "min(540px, calc(100vw - 1.5rem))" },
          container: {
            padding: 0,
            background: "transparent",
            boxShadow: "none",
          },
          content: { padding: 0 },
        }}
        content={
          <YourPriceComparisonTooltip
            pricing={pricing}
            salesTax={salesTax}
            copy={copy}
          />
        }
      >
        <button
          type="button"
          aria-expanded={open}
          data-testid="your-price-trigger"
          className="group flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2 text-left transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]"
        >
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-secondary)] group-hover:text-[var(--sm-link)]">
            <span>{copy.label}</span>
            <InfoCircleOutlined aria-hidden="true" className="text-xs" />
          </span>
          <span className="flex items-baseline gap-1 text-right">
            <span
              data-testid="your-price-value"
              className="text-base font-extrabold tracking-[-0.02em] text-[var(--sm-text)]"
            >
              {formatPrice(yourScenario.totalPrice)}
            </span>
            <span className="text-[10px] font-medium text-[var(--sm-text-muted)]">
              {yourScenario.includesTax
                ? copy.includesTaxHint
                : copy.excludesTaxHint}
            </span>
          </span>
        </button>
      </Popover>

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

      {upgradeCallout ? (
        <p className="m-0">
          <Link
            href="/user-panel#programs"
            className="font-semibold text-[var(--sm-link)] transition hover:underline"
          >
            {upgradeCallout}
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
