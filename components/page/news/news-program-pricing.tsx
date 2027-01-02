"use client";

import React from "react";
import Link from "next/link";
import { Popover } from "antd";
import {
  CheckCircleFilled,
  GiftOutlined,
  InfoCircleOutlined,
} from "@ant-design/icons";

import { formatPrice } from "@/components/page/shared/entity-detail-format";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getNewsDetailMessages } from "@/i18n/get-news-detail-messages";
import { getProgramMessages } from "@/i18n/get-program-messages";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  extractUserSalesTax,
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  isValidUsZipcode,
  normalizeProgramRecord,
  parseSalesTaxRecord,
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

let cachedGuestSalesTax: SalesTaxSummary | null = null;
let cachedDetectedSalesTax: SalesTaxSummary | null | undefined;
let detectedSalesTaxRequest: Promise<SalesTaxSummary | null> | null = null;

async function fetchSalesTaxForArea(
  areaCode: string,
): Promise<SalesTaxSummary | null> {
  const response = await fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
    `/state-sales-tax/zipcode/${encodeURIComponent(areaCode)}`,
  );
  return parseSalesTaxRecord(unwrapBackendData(response));
}

async function fetchDetectedSalesTax(): Promise<SalesTaxSummary | null> {
  if (cachedDetectedSalesTax !== undefined) {
    return cachedDetectedSalesTax;
  }
  if (!detectedSalesTaxRequest) {
    detectedSalesTaxRequest = fetchBackendWithAuth<{
      data?: Record<string, unknown> | null;
    }>("/state-sales-tax/detect")
      .then((response) => {
        const parsed = parseSalesTaxRecord(unwrapBackendData(response));
        cachedDetectedSalesTax = parsed;
        return parsed;
      })
      .catch(() => {
        cachedDetectedSalesTax = null;
        return null;
      })
      .finally(() => {
        detectedSalesTaxRequest = null;
      });
  }
  return detectedSalesTaxRequest;
}

export function resetDetectedSalesTaxCache(): void {
  cachedGuestSalesTax = null;
  cachedDetectedSalesTax = undefined;
  detectedSalesTaxRequest = null;
}

/**
 * Resolves the active US sales tax rate for the current viewer:
 * 1. Signed-in user's profile State_sales_tax (mapped from saved ZIP code).
 * 2. Guest-selected ZIP code stored in localStorage (/state-sales-tax/zipcode/:zip).
 * 3. Best-effort location auto-detection (/state-sales-tax/detect).
 */
export function useEffectiveSalesTax({ enabled }: { enabled: boolean }) {
  const auth = useAuth();
  const profileRecord =
    auth.profile && typeof auth.profile === "object" ? auth.profile : null;
  const profileSalesTax = React.useMemo(
    () => extractUserSalesTax(profileRecord),
    [profileRecord],
  );
  const [fallbackTax, setFallbackTax] = React.useState<SalesTaxSummary | null>(
    () => cachedGuestSalesTax,
  );
  const [savingZip, setSavingZip] = React.useState(false);
  const [zipError, setZipError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!enabled || profileSalesTax || cachedGuestSalesTax) {
      return;
    }

    let cancelled = false;
    void (async () => {
      try {
        const detected = await fetchDetectedSalesTax();
        if (!cancelled && detected) {
          setFallbackTax(detected);
        }
      } catch {
        // Keep graceful fallback when tax detection is unavailable.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [enabled, profileSalesTax]);

  const applyZipcode = React.useCallback(
    async (rawZip: string): Promise<boolean> => {
      const trimmed = rawZip.trim();
      if (!isValidUsZipcode(trimmed)) {
        setZipError("invalid");
        return false;
      }

      setSavingZip(true);
      setZipError(null);
      try {
        if (auth.user) {
          const response = await fetchBackendWithAuth<{
            data?: Record<string, unknown>;
          }>("/user/profile", {
            method: "PUT",
            body: JSON.stringify({ zipcode: trimmed }),
          });
          const updatedProfile = unwrapBackendData(response) as
            | Record<string, unknown>
            | null;
          const resolved = extractUserSalesTax(updatedProfile);
          if (resolved) {
            setFallbackTax(resolved);
          }
          if (typeof auth.refreshProfile === "function") {
            await auth.refreshProfile();
          }
          return true;
        }

        const resolved = await fetchSalesTaxForArea(trimmed);
        if (!resolved) {
          setZipError("invalid");
          return false;
        }
        cachedGuestSalesTax = resolved;
        setFallbackTax(resolved);
        return true;
      } catch {
        setZipError("invalid");
        return false;
      } finally {
        setSavingZip(false);
      }
    },
    [auth],
  );

  const salesTax = profileSalesTax ?? fallbackTax;

  return {
    salesTax,
    zipcode: salesTax?.zipcode ?? null,
    savingZip,
    zipError,
    applyZipcode,
  };
}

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
                  ...(siteId ? { for_site_id: siteId } : {}),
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
  onApplyZipcode?: (zipcode: string) => Promise<boolean>;
  savingZip?: boolean;
  zipError?: string | null;
};

type YourPriceMessages = ReturnType<typeof getNewsDetailMessages>["yourPrice"];

const TABLE_CURRENCY_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatMoney(value: number): string {
  return String(formatPrice(value));
}

function formatTableMoney(value: number): string {
  return TABLE_CURRENCY_FORMATTER.format(value);
}

function formatScenarioTaxCell(
  scenario: ProgramScenarioBreakdown | null,
  copy: YourPriceMessages,
): { text: string; emphasize: boolean; needsZip: boolean } {
  if (!scenario) {
    return { text: "—", emphasize: false, needsZip: false };
  }
  if (scenario.taxExemptApplied) {
    return { text: copy.waivedTax, emphasize: true, needsZip: false };
  }
  if (scenario.effectiveTaxAmount !== null) {
    return {
      text: formatTableMoney(scenario.effectiveTaxAmount),
      emphasize: false,
      needsZip: false,
    };
  }
  return { text: copy.setZipPrompt, emphasize: false, needsZip: true };
}

type ProgramMessages = ReturnType<typeof getProgramMessages>;

function renderYourProgramsHeader(
  programs: ProgramSummary[],
  noProgramLabel: string,
  programCopy: ProgramMessages,
): React.ReactNode {
  if (programs.length === 0) {
    return (
      <span className="mt-1 block text-[11px] font-normal text-[var(--sm-text-muted)]">
        {noProgramLabel}
      </span>
    );
  }

  return (
    <div className="mt-1 flex flex-col items-end gap-1">
      {programs.map((program) => {
        const badge = formatProgramBenefitBadge(program, programCopy.benefits);
        return (
          <div
            key={program.pkey}
            className="flex flex-wrap items-center justify-end gap-1 leading-snug"
          >
            <Link
              href={`/programs/${encodeURIComponent(program.pkey)}`}
              className="text-[11px] font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
            >
              {program.name}
            </Link>
            {badge ? (
              <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-emerald-500/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sm-accent-emerald)]">
                {badge}
              </span>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}

function renderBestProgramHeader(
  bestProgram: ProgramSummary | null,
  noBestProgramLabel: string,
  programCopy: ProgramMessages,
): React.ReactNode {
  if (!bestProgram) {
    return (
      <span className="mt-1 block text-[11px] font-normal text-[var(--sm-text-muted)]">
        {noBestProgramLabel}
      </span>
    );
  }

  const badge = formatProgramBenefitBadge(bestProgram, programCopy.benefits);
  const networkLabel = formatCardNetworkLabel(
    bestProgram.card_network,
    programCopy.cardNetworks,
  );
  return (
    <div className="mt-1 flex flex-col items-end gap-1 leading-snug">
      <Link
        href={`/programs/${encodeURIComponent(bestProgram.pkey)}`}
        className="text-[11px] font-semibold text-[var(--sm-text)] hover:text-[var(--sm-link)] hover:underline"
      >
        {bestProgram.name}
      </Link>
      {badge || networkLabel ? (
        <div className="flex flex-wrap items-center justify-end gap-1">
          {networkLabel ? (
            <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sm-text-secondary)]">
              {networkLabel}
            </span>
          ) : null}
          {badge ? (
            <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--sm-link)] shadow-2xs">
              {badge}
            </span>
          ) : null}
        </div>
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
    return {
      text: `-${formatTableMoney(scenario.discountAmount)}`,
      emphasize: true,
    };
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

function renderScenarioTaxContent(
  cell: {
    text: string;
    emphasize: boolean;
    needsZip: boolean;
  },
  onOpenZipEditor?: () => void,
): React.ReactNode {
  if (cell.needsZip) {
    if (onOpenZipEditor) {
      return (
        <button
          type="button"
          onClick={onOpenZipEditor}
          className="cursor-pointer border-0 bg-transparent p-0 font-medium text-[var(--sm-link)] underline decoration-dotted underline-offset-2 hover:decoration-solid"
        >
          {cell.text}
        </button>
      );
    }
    return (
      <Link
        href="/user-panel"
        className="font-medium text-[var(--sm-link)] underline decoration-dotted underline-offset-2 hover:decoration-solid"
      >
        {cell.text}
      </Link>
    );
  }
  return cell.text;
}

function renderScenarioTotalCell(
  scenario: ProgramScenarioBreakdown | null,
  excludesTaxHint: string,
): React.ReactNode {
  if (!scenario) {
    return <span className="text-[var(--sm-text-muted)]">—</span>;
  }
  return (
    <span className="inline-flex flex-col items-end leading-tight">
      <span className="tabular-nums">{formatTableMoney(scenario.totalPrice)}</span>
      {!scenario.includesTax ? (
        <span className="mt-0.5 text-[10px] font-normal text-[var(--sm-text-muted)]">
          {excludesTaxHint}
        </span>
      ) : null}
    </span>
  );
}

function formatTaxRegionLabel(salesTax: SalesTaxSummary): string | null {
  if (salesTax.taxRegionName && salesTax.stateCode) {
    return `${salesTax.taxRegionName}, ${salesTax.stateCode}`;
  }
  return salesTax.taxRegionName ?? salesTax.stateCode ?? salesTax.name ?? null;
}

function formatTaxHeaderLabel(
  salesTax: SalesTaxSummary | null,
  estTaxRow: string,
): string {
  if (!salesTax) {
    return estTaxRow;
  }
  const regionLabel = formatTaxRegionLabel(salesTax);
  if (regionLabel) {
    return `${estTaxRow} (${regionLabel} ${salesTax.totalRate}%)`;
  }
  return `${estTaxRow} (${salesTax.totalRate}%)`;
}

function YourPriceComparisonTooltip({
  pricing,
  salesTax,
  copy,
  onApplyZipcode,
  savingZip = false,
  zipError = null,
}: {
  pricing: ProgramPricingResult;
  salesTax: SalesTaxSummary | null;
  copy: YourPriceMessages;
  onApplyZipcode?: (zipcode: string) => Promise<boolean>;
  savingZip?: boolean;
  zipError?: string | null;
}) {
  const { yourScenario, bestProgram, bestProgramScenario } = pricing;
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const [editingZip, setEditingZip] = React.useState(false);
  const [zipDraft, setZipDraft] = React.useState(salesTax?.zipcode ?? "");
  const [localError, setLocalError] = React.useState(false);

  if (!yourScenario) {
    return null;
  }

  const taxHeaderLabel = formatTaxHeaderLabel(salesTax, copy.estTaxRow);
  const yourDiscountCell = formatScenarioDiscountCell(yourScenario);
  const bestDiscountCell = formatScenarioDiscountCell(bestProgramScenario);
  const yourTaxCell = formatScenarioTaxCell(yourScenario, copy);
  const bestTaxCell = formatScenarioTaxCell(bestProgramScenario, copy);
  const shippingText =
    yourScenario.shippingAmount > 0
      ? formatTableMoney(yourScenario.shippingAmount)
      : copy.freeLabel;
  const headerBadge = resolveComparisonHeaderBadge(pricing, copy);
  const openZipEditor = onApplyZipcode
    ? () => {
        setZipDraft(salesTax?.zipcode ?? "");
        setLocalError(false);
        setEditingZip(true);
      }
    : undefined;

  async function handleZipSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onApplyZipcode) {
      return;
    }
    const digits = zipDraft.trim();
    if (!isValidUsZipcode(digits)) {
      setLocalError(true);
      return;
    }
    setLocalError(false);
    const ok = await onApplyZipcode(digits);
    if (ok) {
      setEditingZip(false);
    } else {
      setLocalError(true);
    }
  }

  return (
    <div
      data-testid="your-price-comparison-tooltip"
      className="w-[min(430px,calc(100vw-2rem))] overflow-hidden rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-elevated)] font-sans text-left text-[var(--sm-text)] shadow-[0_14px_38px_rgba(17,30,32,0.14),0_2px_8px_rgba(17,30,32,0.06)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.55)]"
    >
      <div className="flex items-center justify-between gap-3 border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-4 py-2.5">
        <p className="m-0 text-xs font-semibold tracking-[0.01em] text-[var(--sm-text)]">
          {copy.tooltipTitle}
        </p>
        {headerBadge ? (
          <span
            className={[
              "inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] px-2.5 py-0.5 text-[11px] font-semibold",
              headerBadge.emerald
                ? "bg-emerald-500/15 text-[var(--sm-accent-emerald)]"
                : "bg-[var(--sm-primary)] text-[var(--sm-primary-contrast)]",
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
        className="overflow-x-auto px-3.5 pt-3 pb-2.5"
      >
        <table className="w-full table-fixed border-collapse text-xs">
          <caption className="sr-only">{copy.tableCaption}</caption>
          <colgroup>
            <col className="w-[27%]" />
            <col className="w-[35%]" />
            <col className="w-[38%]" />
          </colgroup>
          <thead>
            <tr className="border-b border-[var(--sm-border-subtle)]">
              <th
                scope="col"
                className="pt-2 pb-2.5 pr-2 text-left align-top text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-muted)]"
              >
                {copy.breakdownColumn}
              </th>
              <th scope="col" className="px-2.5 pt-2 pb-2.5 text-right align-top">
                <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--sm-text-muted)]">
                  {copy.yourPriceColumn}
                </span>
                {renderYourProgramsHeader(
                  yourScenario.programs,
                  copy.noProgram,
                  programCopy,
                )}
              </th>
              <th
                scope="col"
                className="rounded-t-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)]/60 px-2.5 pt-2 pb-2.5 text-right align-top"
              >
                <span className="block text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--sm-link)]">
                  {copy.bestProgramColumn}
                </span>
                {renderBestProgramHeader(
                  bestProgram,
                  copy.noBestProgram,
                  programCopy,
                )}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sm-border-subtle)]/70">
            <tr>
              <th
                scope="row"
                className="py-1.5 pr-2 text-left font-normal text-[var(--sm-text-secondary)]"
              >
                {copy.dealPriceRow}
              </th>
              <td className="px-2.5 py-1.5 text-right font-medium tabular-nums text-[var(--sm-text)]">
                {formatTableMoney(yourScenario.basePrice)}
              </td>
              <td className="bg-[var(--sm-surface-tint)]/60 px-2.5 py-1.5 text-right font-medium tabular-nums text-[var(--sm-text)]">
                {bestProgramScenario
                  ? formatTableMoney(bestProgramScenario.basePrice)
                  : "—"}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-1.5 pr-2 text-left font-normal text-[var(--sm-text-secondary)]"
              >
                {copy.programDiscountRow}
              </th>
              <td
                className={[
                  "px-2.5 py-1.5 text-right font-semibold tabular-nums",
                  yourDiscountCell.emphasize
                    ? "text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text-muted)]",
                ].join(" ")}
              >
                {yourDiscountCell.text}
              </td>
              <td
                className={[
                  "bg-[var(--sm-surface-tint)]/60 px-2.5 py-1.5 text-right font-semibold tabular-nums",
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
                className="py-1.5 pr-2 text-left font-normal text-[var(--sm-text-secondary)]"
              >
                {copy.shippingRow}
              </th>
              <td className="px-2.5 py-1.5 text-right tabular-nums text-[var(--sm-text)]">
                {shippingText}
              </td>
              <td className="bg-[var(--sm-surface-tint)]/60 px-2.5 py-1.5 text-right tabular-nums text-[var(--sm-text)]">
                {bestProgramScenario ? shippingText : "—"}
              </td>
            </tr>

            <tr>
              <th
                scope="row"
                className="py-1.5 pr-2 text-left font-normal text-[var(--sm-text-secondary)]"
              >
                <span className="block">{taxHeaderLabel}</span>
                {salesTax && openZipEditor && !editingZip ? (
                  <button
                    type="button"
                    onClick={openZipEditor}
                    className="mt-0.5 cursor-pointer border-0 bg-transparent p-0 text-[10px] font-medium text-[var(--sm-link)] underline decoration-dotted underline-offset-2 hover:decoration-solid"
                  >
                    {salesTax.zipcode
                      ? formatMessage(programCopy.newsBanner.zipCodeLabel, {
                          zipcode: salesTax.zipcode,
                        })
                      : copy.changeZip}
                  </button>
                ) : null}
              </th>
              <td
                className={[
                  "px-2.5 py-1.5 text-right tabular-nums",
                  yourTaxCell.emphasize
                    ? "font-semibold text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text)]",
                ].join(" ")}
              >
                {renderScenarioTaxContent(yourTaxCell, openZipEditor)}
              </td>
              <td
                className={[
                  "bg-[var(--sm-surface-tint)]/60 px-2.5 py-1.5 text-right tabular-nums",
                  bestTaxCell.emphasize
                    ? "font-semibold text-[var(--sm-accent-emerald)]"
                    : "text-[var(--sm-text)]",
                ].join(" ")}
              >
                {renderScenarioTaxContent(bestTaxCell, openZipEditor)}
              </td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="border-t border-[var(--sm-border)]">
              <th
                scope="row"
                className="pt-2.5 pb-1 pr-2 text-left align-top text-xs font-bold text-[var(--sm-text)]"
              >
                {copy.totalPriceRow}
              </th>
              <td className="px-2.5 pt-2.5 pb-1 text-right align-top text-sm font-bold text-[var(--sm-text)]">
                {renderScenarioTotalCell(yourScenario, copy.excludesTaxHint)}
              </td>
              <td className="rounded-b-[var(--sm-radius-md)] bg-[var(--sm-surface-tint)]/75 px-2.5 pt-2.5 pb-1.5 text-right align-top text-sm font-extrabold text-[var(--sm-accent-emerald)]">
                {renderScenarioTotalCell(
                  bestProgramScenario,
                  copy.excludesTaxHint,
                )}
              </td>
            </tr>
          </tfoot>
        </table>

        {editingZip && onApplyZipcode ? (
          <form
            onSubmit={(event) => void handleZipSubmit(event)}
            data-testid="tooltip-zip-form"
            className="mt-2.5 border-t border-[var(--sm-border-subtle)] pt-2.5"
          >
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                maxLength={5}
                value={zipDraft}
                onChange={(event) => {
                  setZipDraft(event.target.value.replaceAll(/\D/g, "").slice(0, 5));
                  if (localError) {
                    setLocalError(false);
                  }
                }}
                placeholder={copy.zipPlaceholder}
                aria-label={copy.zipPlaceholder}
                className="min-w-0 flex-1 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-1 text-xs text-[var(--sm-text)] outline-none focus:border-[var(--sm-brand-500)] focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40"
              />
              <button
                type="submit"
                disabled={savingZip}
                className="cursor-pointer rounded-[var(--sm-radius-sm)] border-0 bg-[var(--sm-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--sm-primary-contrast)] transition hover:opacity-90 disabled:opacity-60"
              >
                {copy.applyZip}
              </button>
            </div>
            {localError || zipError ? (
              <p className="mt-1 mb-0 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                {copy.invalidZip}
              </p>
            ) : null}
          </form>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]/70 px-4 py-2 text-[11px]">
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
          className="font-semibold text-[var(--sm-text-secondary)] hover:text-[var(--sm-link)] hover:underline"
        >
          {copy.managePrograms}
        </Link>
      </div>
    </div>
  );
}

/**
 * Compact "Price estimate" pill and hoverable comparison card rendered directly
 * beneath the News Detail price stack.
 */
export function NewsProgramPriceSummary({
  numericPrice,
  pricing,
  salesTax,
  onApplyZipcode,
  savingZip,
  zipError,
}: NewsProgramPriceSummaryProps) {
  const locale = useLocaleOrDefault();
  const copy = getNewsDetailMessages(locale).yourPrice;
  const programCopy = getProgramMessages(locale);
  const bannerCopy = programCopy.newsBanner;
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

  const { yourScenario } = pricing;
  const hasProgramPriceReduction = pricing.programDiscountAmount > 0;
  const hasTaxLine = salesTax !== null && pricing.effectiveTaxAmount !== null;

  return (
    <div
      className="mt-1 flex flex-col items-start gap-0.5 text-[11px] lg:items-end"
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
          root: { maxWidth: "min(448px, calc(100vw - 1.5rem))" },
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
            onApplyZipcode={onApplyZipcode}
            savingZip={savingZip}
            zipError={zipError}
          />
        }
      >
        <button
          type="button"
          aria-expanded={open}
          aria-label={`${copy.tooltipTitle}: ${formatMoney(yourScenario.totalPrice)}`}
          data-testid="your-price-trigger"
          className="group inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent px-0 py-0.5 font-sans text-[11px] font-medium text-[var(--sm-text-muted)] transition hover:text-[var(--sm-link)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]"
        >
          <span className="underline decoration-dotted underline-offset-2 group-hover:decoration-solid">
            {copy.label}{" "}
            <span
              data-testid="your-price-value"
              className="font-semibold tabular-nums text-[var(--sm-text-secondary)] group-hover:text-[var(--sm-link)]"
            >
              {formatMoney(yourScenario.totalPrice)}
            </span>
          </span>
          <InfoCircleOutlined
            aria-hidden="true"
            className="text-[10px] text-[var(--sm-text-muted)] group-hover:text-[var(--sm-link)]"
          />
        </button>
      </Popover>

      {hasProgramPriceReduction ? (
        <p className="m-0 font-sans text-[11px] font-semibold text-[var(--sm-accent-emerald)]">
          {formatMessage(bannerCopy.programPriceApplied, {
            amount: formatMoney(pricing.programDiscountAmount),
          })}
        </p>
      ) : null}

      {pricing.taxExemptApplied ? (
        <p className="m-0 font-sans text-[11px] font-semibold text-[var(--sm-accent-emerald)]">
          {pricing.taxSavedAmount > 0
            ? formatMessage(bannerCopy.salesTaxWaivedWithAmount, {
                amount: formatMoney(pricing.taxSavedAmount),
              })
            : bannerCopy.salesTaxWaived}
        </p>
      ) : null}

      {hasTaxLine && salesTax ? (
        <p className="m-0 font-sans text-[11px] text-[var(--sm-text-muted)]">
          {pricing.taxExemptApplied
            ? formatMessage(bannerCopy.estTaxZero, {
                region:
                  (salesTax.taxRegionName && salesTax.stateCode
                    ? `${salesTax.taxRegionName}, ${salesTax.stateCode}`
                    : salesTax.name) ?? bannerCopy.zipFallback,
              })
            : formatMessage(bannerCopy.estTaxAmount, {
                region:
                  (salesTax.taxRegionName && salesTax.stateCode
                    ? `${salesTax.taxRegionName}, ${salesTax.stateCode}`
                    : salesTax.name) ?? bannerCopy.zipFallback,
                rate: salesTax.totalRate,
                amount: formatMoney(pricing.effectiveTaxAmount ?? 0),
              })}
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
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const bannerCopy = programCopy.newsBanner;

  if (
    pricing.joinedPrograms.length === 0 &&
    pricing.unjoinedPrograms.length === 0
  ) {
    return null;
  }

  return (
    <div
      className="space-y-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-2.5"
      data-testid="news-program-tags-banner"
    >
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 truncate text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
          {bannerCopy.heading}
        </p>
        <Link
          href="/programs"
          className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[var(--sm-link)] transition hover:underline"
        >
          {bannerCopy.exploreAll}
        </Link>
      </div>

      <div className="space-y-1">
        {pricing.joinedPrograms.map((program) => {
          const benefit = formatProgramBenefitBadge(
            program,
            programCopy.benefits,
          );
          return (
            <div
              key={program.pkey}
              data-testid={`joined-program-tag-${program.pkey}`}
              title={bannerCopy.checkoutReminder}
              className="flex items-center justify-between gap-2 rounded-[var(--sm-radius-sm)] border border-emerald-500/30 bg-emerald-500/8 px-2.5 py-1 text-xs"
            >
              <div className="flex min-w-0 items-center gap-1.5">
                <CheckCircleFilled
                  aria-hidden="true"
                  className="shrink-0 text-xs text-emerald-600 dark:text-emerald-400"
                />
                <span className="truncate font-semibold text-[var(--sm-text)]">
                  {program.name}
                </span>
                {benefit ? (
                  <span className="shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-emerald-600/15 px-1.5 py-0.5 text-[11px] leading-none font-bold text-emerald-700 dark:text-emerald-300">
                    {benefit}
                  </span>
                ) : null}
              </div>
              <Link
                href={`/programs/${encodeURIComponent(program.pkey)}`}
                className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[var(--sm-link)] transition hover:underline"
              >
                {bannerCopy.programGuide}
              </Link>
            </div>
          );
        })}

        {pricing.unjoinedPrograms.map((program) => {
          const benefit = formatProgramBenefitBadge(
            program,
            programCopy.benefits,
          );
          let extraSavingsHint: string | null = null;
          if (
            numericPrice !== null &&
            numericPrice > 0 &&
            program.benefit_type === "percent_off" &&
            program.benefit_value
          ) {
            const saved = (numericPrice * program.benefit_value) / 100;
            extraSavingsHint = formatMessage(bannerCopy.saveAmount, {
              amount: formatPrice(saved) ?? formatMoney(saved),
            });
          } else if (
            numericPrice !== null &&
            numericPrice > 0 &&
            program.benefit_type === "dollar_off" &&
            program.benefit_value
          ) {
            const saved = Math.min(numericPrice, program.benefit_value);
            extraSavingsHint = formatMessage(bannerCopy.saveAmount, {
              amount: formatPrice(saved) ?? formatMoney(saved),
            });
          } else if (
            program.benefit_type === "tax_exempt" &&
            pricing.estimatedTaxAmount !== null &&
            pricing.estimatedTaxAmount > 0
          ) {
            extraSavingsHint = formatMessage(bannerCopy.saveEstTax, {
              amount:
                formatPrice(pricing.estimatedTaxAmount) ??
                formatMoney(pricing.estimatedTaxAmount),
            });
          }

          return (
            <div
              key={program.pkey}
              data-testid={`unjoined-program-tag-${program.pkey}`}
              className="flex items-center justify-between gap-2 rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-1 text-xs"
            >
              <Link
                href="/user-panel#programs"
                title={formatMessage(bannerCopy.qualifyForExtra, {
                  name: program.name,
                })}
                className="group flex min-w-0 items-center gap-1.5 no-underline"
              >
                <GiftOutlined
                  aria-hidden="true"
                  className="shrink-0 text-xs text-[var(--sm-link)]"
                />
                <span className="truncate font-semibold text-[var(--sm-text)] group-hover:text-[var(--sm-link)] group-hover:underline">
                  {program.name}
                </span>
                {benefit ? (
                  <span className="shrink-0 whitespace-nowrap rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-1.5 py-0.5 text-[11px] leading-none font-bold text-[var(--sm-link)]">
                    {benefit}
                  </span>
                ) : null}
                {extraSavingsHint ? (
                  <span className="shrink-0 whitespace-nowrap text-[11px] font-semibold text-[var(--sm-accent-emerald)]">
                    · {extraSavingsHint}
                  </span>
                ) : null}
              </Link>
              <div className="flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px]">
                <Link
                  href="/user-panel#programs"
                  className="font-semibold text-[var(--sm-text-secondary)] transition hover:text-[var(--sm-link)] hover:underline"
                >
                  {bannerCopy.addShort}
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
                  {bannerCopy.howToSignUp}
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
