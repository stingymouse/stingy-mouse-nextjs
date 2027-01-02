export type ProgramBenefitType =
  | "tax_exempt"
  | "percent_off"
  | "dollar_off"
  | "info";

export const CARD_NETWORKS = [
  "visa",
  "mastercard",
  "amex",
  "discover",
  "store_card",
  "other",
] as const;

export type CardNetwork = (typeof CARD_NETWORKS)[number];

export const CARD_NETWORK_LABELS: Readonly<Record<CardNetwork, string>> = {
  visa: "Visa",
  mastercard: "Mastercard",
  amex: "American Express",
  discover: "Discover",
  store_card: "Store Card",
  other: "Other",
};

const VALID_CARD_NETWORKS = new Set<string>(CARD_NETWORKS);

export function normalizeCardNetwork(raw: unknown): CardNetwork | null {
  if (typeof raw !== "string") {
    return null;
  }
  const normalized = raw.trim().toLowerCase();
  return VALID_CARD_NETWORKS.has(normalized)
    ? (normalized as CardNetwork)
    : null;
}

export function normalizeCardNetworks(raw: unknown): CardNetwork[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const result: CardNetwork[] = [];
  const seen = new Set<CardNetwork>();
  for (const item of raw) {
    const normalized = normalizeCardNetwork(item);
    if (normalized && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

export function formatCardNetworkLabel(
  network: string | null | undefined,
  labels: Readonly<Record<CardNetwork, string>> = CARD_NETWORK_LABELS,
): string | null {
  const normalized = normalizeCardNetwork(network);
  return normalized ? labels[normalized] : null;
}

export function formatAcceptedCardNetworksLabel(
  networks: readonly string[] | null | undefined,
  options?: {
    networkLabels?: Readonly<Record<CardNetwork, string>>;
    onlySingleTemplate?: string;
    acceptsMultipleTemplate?: string;
  },
): string | null {
  const normalized = normalizeCardNetworks(networks);
  if (normalized.length === 0) {
    return null;
  }
  const networkLabels = options?.networkLabels ?? CARD_NETWORK_LABELS;
  const labels = normalized.map((code) => networkLabels[code]);
  if (labels.length === 1) {
    const template = options?.onlySingleTemplate ?? "{network} only";
    return template.replace("{network}", labels[0]);
  }
  const template = options?.acceptsMultipleTemplate ?? "Accepts {networks}";
  return template.replace("{networks}", labels.join(", "));
}

export function isProgramCompatibleWithSite(
  program: Pick<ProgramSummary, "type" | "card_network">,
  acceptedCardNetworks?: readonly string[] | null,
): boolean {
  if (program.type !== "credit_card") {
    return true;
  }
  const allowed = normalizeCardNetworks(acceptedCardNetworks);
  if (allowed.length === 0) {
    return true;
  }
  if (!program.card_network) {
    return true;
  }
  return allowed.includes(program.card_network);
}

export type ProgramSummary = {
  pkey: string;
  entity_id: string;
  entity_type: string;
  name: string;
  type: string;
  card_network: CardNetwork | null;
  description: string | null;
  benefit_type: ProgramBenefitType;
  benefit_value: number | null;
  signup_url: string | null;
  signup_steps: string | null;
  image?: string | null;
  offering_name: string | null;
  offering_image?: string | null;
  active: boolean;
  like_count?: number;
  comment_count?: number;
};

export type SalesTaxSummary = {
  pkey: string | null;
  name: string | null;
  stateCode?: string | null;
  taxRegionName?: string | null;
  countyName?: string | null;
  stateRate: number;
  avgLocalRate: number;
  localRate?: number;
  totalRate: number;
  granularity?: "zipcode" | "state_average";
  year?: number | null;
  zipcode?: string | null;
};

const VALID_BENEFIT_TYPES = new Set<ProgramBenefitType>([
  "tax_exempt",
  "percent_off",
  "dollar_off",
  "info",
]);

const US_ZIPCODE_RE = /^\d{5}$/;

export function isValidUsZipcode(value: string): boolean {
  return US_ZIPCODE_RE.test(value.trim());
}

function readOptionalString(
  record: Record<string, unknown>,
  key: string,
): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function readOptionalNumber(
  record: Record<string, unknown>,
  key: string,
): number | null {
  const value = record[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
}

export function normalizeProgramRecord(
  raw: Record<string, unknown> | null | undefined,
): ProgramSummary | null {
  if (!raw || typeof raw !== "object") {
    return null;
  }

  const pkey = readOptionalString(raw, "pkey") ?? readOptionalString(raw, "id");
  const name = readOptionalString(raw, "name");
  if (!pkey || !name) {
    return null;
  }

  const rawBenefitType = readOptionalString(raw, "benefit_type");
  const benefitType: ProgramBenefitType =
    rawBenefitType &&
    VALID_BENEFIT_TYPES.has(rawBenefitType as ProgramBenefitType)
      ? (rawBenefitType as ProgramBenefitType)
      : "info";

  const benefitValue =
    benefitType === "percent_off" || benefitType === "dollar_off"
      ? readOptionalNumber(raw, "benefit_value")
      : null;

  const type = readOptionalString(raw, "type") ?? "other";
  const cardNetwork =
    type === "credit_card" ? normalizeCardNetwork(raw.card_network) : null;

  return {
    pkey,
    entity_id: readOptionalString(raw, "entity_id") ?? "",
    entity_type: readOptionalString(raw, "entity_type") ?? "",
    name,
    type,
    card_network: cardNetwork,
    description: readOptionalString(raw, "description"),
    benefit_type: benefitType,
    benefit_value: benefitValue,
    signup_url: readOptionalString(raw, "signup_url"),
    signup_steps: readOptionalString(raw, "signup_steps"),
    image: readOptionalString(raw, "image"),
    offering_name: readOptionalString(raw, "offering_name"),
    offering_image: readOptionalString(raw, "offering_image"),
    active: raw.active !== false,
    like_count: readOptionalNumber(raw, "like_count") ?? 0,
    comment_count: readOptionalNumber(raw, "comment_count") ?? 0,
  };
}

export function formatProgramBenefitBadge(
  program: Pick<ProgramSummary, "benefit_type" | "benefit_value">,
  labels?: {
    savesSalesTax: string;
    percentOff: string;
    dollarOff: string;
  },
): string | null {
  if (program.benefit_type === "tax_exempt") {
    return labels?.savesSalesTax ?? "Saves sales tax";
  }
  if (
    program.benefit_type === "percent_off" &&
    program.benefit_value !== null &&
    program.benefit_value > 0
  ) {
    const formatted = Number.isInteger(program.benefit_value)
      ? String(program.benefit_value)
      : program.benefit_value.toFixed(1).replace(/\.0$/, "");
    return (labels?.percentOff ?? "{value}% off").replace("{value}", formatted);
  }
  if (
    program.benefit_type === "dollar_off" &&
    program.benefit_value !== null &&
    program.benefit_value > 0
  ) {
    const formatted = Number.isInteger(program.benefit_value)
      ? String(program.benefit_value)
      : program.benefit_value.toFixed(2);
    return (labels?.dollarOff ?? "${value} off").replace("{value}", formatted);
  }
  return null;
}

export function formatProgramTypeLabel(
  type: string,
  labels?: {
    creditCardTitle: string;
    membershipTitle: string;
    defaultTitle: string;
  },
): string {
  switch (type) {
    case "credit_card":
      return labels?.creditCardTitle ?? "Credit Card";
    case "membership":
      return labels?.membershipTitle ?? "Membership";
    default:
      return labels?.defaultTitle ?? "Program";
  }
}

export function parseSalesTaxRecord(
  rawTax: unknown,
): SalesTaxSummary | null {
  if (!rawTax || typeof rawTax !== "object") {
    return null;
  }

  const record = rawTax as Record<string, unknown>;
  const pkey = readOptionalString(record, "pkey");
  const name = readOptionalString(record, "name");
  const stateRate = readOptionalNumber(record, "state_rate");
  const localRate = readOptionalNumber(record, "local_rate");
  const avgLocalRate = readOptionalNumber(record, "average_local_rate");
  const explicitTotal = readOptionalNumber(record, "total_rate");
  if (
    !pkey &&
    !name &&
    stateRate === null &&
    avgLocalRate === null &&
    explicitTotal === null
  ) {
    return null;
  }

  const safeStateRate = stateRate ?? 0;
  const safeAvgLocalRate =
    avgLocalRate ??
    localRate ??
    (explicitTotal !== null
      ? Number(Math.max(0, explicitTotal - safeStateRate).toFixed(4))
      : 0);
  const totalRate =
    explicitTotal !== null
      ? Number(explicitTotal.toFixed(4))
      : Number((safeStateRate + safeAvgLocalRate).toFixed(4));
  const stateCode = readOptionalString(record, "state_code");
  const taxRegionName = readOptionalString(record, "tax_region_name");
  const countyName = readOptionalString(record, "county_name");
  const rawGranularity = readOptionalString(record, "granularity");
  const granularity =
    rawGranularity === "zipcode" || rawGranularity === "state_average"
      ? rawGranularity
      : undefined;
  const year = readOptionalNumber(record, "year");
  const zipcode = readOptionalString(record, "zipcode");

  return {
    pkey,
    name,
    ...(stateCode ? { stateCode } : {}),
    ...(taxRegionName ? { taxRegionName } : {}),
    ...(countyName ? { countyName } : {}),
    stateRate: safeStateRate,
    avgLocalRate: safeAvgLocalRate,
    ...(localRate !== null ? { localRate } : {}),
    totalRate,
    ...(granularity ? { granularity } : {}),
    ...(year !== null ? { year } : {}),
    ...(zipcode ? { zipcode } : {}),
  };
}

export function extractUserSalesTax(
  profile: Record<string, unknown> | null | undefined,
): SalesTaxSummary | null {
  if (!profile || typeof profile !== "object") {
    return null;
  }

  const parsed = parseSalesTaxRecord(profile.State_sales_tax);
  if (!parsed) {
    return null;
  }

  const profileZip = readOptionalString(profile, "zipcode");
  return profileZip && !parsed.zipcode
    ? { ...parsed, zipcode: profileZip }
    : parsed;
}

export type ProgramScenarioBreakdown = {
  programs: ProgramSummary[];
  basePrice: number;
  discountAmount: number;
  adjustedItemPrice: number;
  shippingAmount: number;
  estimatedTaxAmount: number | null;
  effectiveTaxAmount: number | null;
  taxExemptApplied: boolean;
  taxSavedAmount: number;
  totalPrice: number;
  includesTax: boolean;
  totalSavings: number;
};

export type ProgramPricingResult = {
  joinedPrograms: ProgramSummary[];
  unjoinedPrograms: ProgramSummary[];
  shippingAmount: number;
  programDiscountAmount: number;
  adjustedItemPrice: number;
  estimatedTaxAmount: number | null;
  effectiveTaxAmount: number | null;
  taxExemptApplied: boolean;
  taxSavedAmount: number;
  totalProgramSavings: number;
  adjustedTotalWithTax: number | null;
  baselineTotalWithTax: number | null;
  bestUnjoinedProgram: ProgramSummary | null;
  potentialUnjoinedSavings: number;
  yourScenario: ProgramScenarioBreakdown | null;
  bestProgram: ProgramSummary | null;
  bestProgramScenario: ProgramScenarioBreakdown | null;
  extraSavingsWithBestProgram: number;
  userHasBestProgram: boolean;
};

function computeSingleProgramItemDiscount(
  program: ProgramSummary,
  basePrice: number,
): number {
  if (
    program.benefit_type === "percent_off" &&
    program.benefit_value !== null &&
    program.benefit_value > 0
  ) {
    return Math.min(basePrice, (basePrice * program.benefit_value) / 100);
  }
  if (
    program.benefit_type === "dollar_off" &&
    program.benefit_value !== null &&
    program.benefit_value > 0
  ) {
    return Math.min(basePrice, program.benefit_value);
  }
  return 0;
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

function buildScenarioBreakdown(params: {
  programs: ProgramSummary[];
  safePrice: number;
  safeShipping: number;
  taxRatePercent: number | null;
  hasTaxRate: boolean;
  baselineEstimatedTax: number | null;
}): ProgramScenarioBreakdown {
  const {
    programs,
    safePrice,
    safeShipping,
    taxRatePercent,
    hasTaxRate,
    baselineEstimatedTax,
  } = params;

  let rawDiscount = 0;
  for (const program of programs) {
    const discount = computeSingleProgramItemDiscount(program, safePrice);
    if (discount > rawDiscount) {
      rawDiscount = discount;
    }
  }
  const discountAmount = roundCurrency(rawDiscount);
  const adjustedItemPrice = roundCurrency(Math.max(0, safePrice - discountAmount));
  const taxExemptApplied = programs.some(
    (program) => program.benefit_type === "tax_exempt",
  );
  let effectiveTaxAmount: number | null = null;
  if (taxExemptApplied) {
    effectiveTaxAmount = 0;
  } else if (hasTaxRate && taxRatePercent !== null) {
    effectiveTaxAmount = roundCurrency((adjustedItemPrice * taxRatePercent) / 100);
  }

  const taxSavedAmount =
    baselineEstimatedTax !== null && effectiveTaxAmount !== null
      ? roundCurrency(Math.max(0, baselineEstimatedTax - effectiveTaxAmount))
      : 0;
  const totalPrice = roundCurrency(
    adjustedItemPrice + safeShipping + (effectiveTaxAmount ?? 0),
  );
  const totalSavings = roundCurrency(discountAmount + taxSavedAmount);

  return {
    programs,
    basePrice: roundCurrency(safePrice),
    discountAmount,
    adjustedItemPrice,
    shippingAmount: roundCurrency(safeShipping),
    estimatedTaxAmount: baselineEstimatedTax,
    effectiveTaxAmount,
    taxExemptApplied,
    taxSavedAmount,
    totalPrice,
    includesTax: hasTaxRate || taxExemptApplied,
    totalSavings,
  };
}

function isBetterProgramCandidate(
  candidate: ProgramScenarioBreakdown,
  currentBest: ProgramScenarioBreakdown,
  hasTaxRate: boolean,
): boolean {
  if (candidate.totalSavings !== currentBest.totalSavings) {
    return candidate.totalSavings > currentBest.totalSavings;
  }
  if (!hasTaxRate && candidate.taxExemptApplied !== currentBest.taxExemptApplied) {
    return candidate.taxExemptApplied;
  }
  return candidate.totalPrice < currentBest.totalPrice;
}

export function computeProgramAdjustedPricing(params: {
  basePrice: number | null;
  shipping?: number | null;
  taxRatePercent?: number | null;
  matchingPrograms: ProgramSummary[];
  joinedProgramIds: ReadonlySet<string>;
  acceptedCardNetworks?: readonly string[] | null;
}): ProgramPricingResult {
  const {
    basePrice,
    shipping = 0,
    taxRatePercent = null,
    matchingPrograms,
    joinedProgramIds,
    acceptedCardNetworks = null,
  } = params;

  const eligiblePrograms = matchingPrograms.filter((program) =>
    isProgramCompatibleWithSite(program, acceptedCardNetworks),
  );
  const joinedPrograms = eligiblePrograms.filter((program) =>
    joinedProgramIds.has(program.pkey),
  );
  const unjoinedPrograms = eligiblePrograms.filter(
    (program) => !joinedProgramIds.has(program.pkey),
  );

  const safePrice = basePrice !== null && basePrice > 0 ? basePrice : 0;
  const safeShipping = shipping !== null && shipping > 0 ? shipping : 0;
  const hasTaxRate =
    taxRatePercent !== null && Number.isFinite(taxRatePercent) && taxRatePercent >= 0;

  const estimatedTaxAmount =
    basePrice !== null && hasTaxRate
      ? roundCurrency((safePrice * taxRatePercent) / 100)
      : null;

  const yourScenario =
    basePrice !== null
      ? buildScenarioBreakdown({
          programs: joinedPrograms,
          safePrice,
          safeShipping,
          taxRatePercent,
          hasTaxRate,
          baselineEstimatedTax: estimatedTaxAmount,
        })
      : null;

  const programDiscountAmount = yourScenario?.discountAmount ?? 0;
  const adjustedItemPrice = yourScenario?.adjustedItemPrice ?? 0;
  const taxExemptApplied = joinedPrograms.some(
    (program) => program.benefit_type === "tax_exempt",
  );
  const effectiveTaxAmount =
    basePrice !== null && hasTaxRate
      ? taxExemptApplied
        ? 0
        : roundCurrency((adjustedItemPrice * taxRatePercent) / 100)
      : null;

  const taxSavedAmount =
    taxExemptApplied && estimatedTaxAmount !== null ? estimatedTaxAmount : 0;
  const totalProgramSavings = roundCurrency(
    programDiscountAmount + taxSavedAmount,
  );

  const baselineTotalWithTax =
    basePrice !== null && estimatedTaxAmount !== null
      ? roundCurrency(safePrice + safeShipping + estimatedTaxAmount)
      : null;
  const adjustedTotalWithTax =
    basePrice !== null && effectiveTaxAmount !== null
      ? roundCurrency(adjustedItemPrice + safeShipping + effectiveTaxAmount)
      : null;

  // Find the most valuable unjoined program so we can tell non-tagged users how much
  // extra they could save by associating with that program.
  let bestUnjoinedProgram: ProgramSummary | null = null;
  let potentialUnjoinedSavings = 0;
  for (const program of unjoinedPrograms) {
    const itemSave = computeSingleProgramItemDiscount(program, safePrice);
    const taxSave =
      program.benefit_type === "tax_exempt" &&
      !taxExemptApplied &&
      estimatedTaxAmount !== null
        ? estimatedTaxAmount
        : 0;
    const totalSave = roundCurrency(itemSave + taxSave);
    if (!bestUnjoinedProgram || totalSave > potentialUnjoinedSavings) {
      bestUnjoinedProgram = program;
      potentialUnjoinedSavings = totalSave;
    }
  }

  // Evaluate every matching program (joined or unjoined) to identify the single best
  // discount option for the side-by-side "Your price vs. Best program" comparison table.
  let bestProgram: ProgramSummary | null = null;
  let bestProgramScenario: ProgramScenarioBreakdown | null = null;
  if (basePrice !== null) {
    for (const program of eligiblePrograms) {
      const candidate = buildScenarioBreakdown({
        programs: [program],
        safePrice,
        safeShipping,
        taxRatePercent,
        hasTaxRate,
        baselineEstimatedTax: estimatedTaxAmount,
      });
      if (
        !bestProgramScenario ||
        isBetterProgramCandidate(candidate, bestProgramScenario, hasTaxRate)
      ) {
        bestProgram = program;
        bestProgramScenario = candidate;
      }
    }
  }

  const extraSavingsWithBestProgram =
    yourScenario && bestProgramScenario
      ? roundCurrency(Math.max(0, yourScenario.totalPrice - bestProgramScenario.totalPrice))
      : 0;

  const userHasBestProgram =
    bestProgram !== null &&
    yourScenario !== null &&
    bestProgramScenario !== null &&
    (joinedProgramIds.has(bestProgram.pkey) ||
      (yourScenario.totalPrice <= bestProgramScenario.totalPrice &&
        (!bestProgramScenario.taxExemptApplied || yourScenario.taxExemptApplied)));

  return {
    joinedPrograms,
    unjoinedPrograms,
    shippingAmount: roundCurrency(safeShipping),
    programDiscountAmount,
    adjustedItemPrice,
    estimatedTaxAmount,
    effectiveTaxAmount,
    taxExemptApplied,
    taxSavedAmount,
    totalProgramSavings,
    adjustedTotalWithTax,
    baselineTotalWithTax,
    bestUnjoinedProgram,
    potentialUnjoinedSavings,
    yourScenario,
    bestProgram,
    bestProgramScenario,
    extraSavingsWithBestProgram,
    userHasBestProgram,
  };
}
