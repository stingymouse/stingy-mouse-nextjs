export type MacroTimePoint = {
  date: string;
  label: string;
  value: number;
};

export type BlsSeriesGroup =
  | "core"
  | "shopping"
  | "autoHealth"
  | "staple"
  | "labor";

export type BlsSeriesSummary = {
  id: string;
  label: string;
  shortLabel: string;
  group: BlsSeriesGroup;
  unit?: string;
  latestValue: number | null;
  latestLabel: string | null;
  yoyPercent: number | null;
  points: MacroTimePoint[];
};

export type FxCurrencyCode = "EUR" | "GBP" | "JPY" | "CAD" | "CNY";

export type FxCurrencyPoint = {
  date: string;
  rate: number;
  indexed: number;
};

export type FxCurrencySummary = {
  code: FxCurrencyCode;
  label: string;
  symbol: string;
  latestRate: number;
  change90dPercent: number | null;
  points: FxCurrencyPoint[];
};

export type HomeMacroSnapshot = {
  blsUpdatedLabel: string | null;
  cpiSeries: BlsSeriesSummary[];
  stapleSeries: BlsSeriesSummary[];
  unemploymentSeries: BlsSeriesSummary | null;
  wageSeries: BlsSeriesSummary | null;
  fxDate: string | null;
  fxCurrencies: FxCurrencySummary[];
};

type BlsCatalogEntry = {
  id: string;
  label: string;
  shortLabel: string;
  group: BlsSeriesGroup;
  unit?: string;
};

const BLS_ENDPOINT = "https://api.bls.gov/publicAPI/v2/timeseries/data/";
const FRANKFURTER_BASE = "https://api.frankfurter.dev/v1";
const BLS_CACHE_TTL_MS = 12 * 60 * 60 * 1000;
const FX_CACHE_TTL_MS = 6 * 60 * 60 * 1000;

export const BLS_SERIES_CATALOG: readonly BlsCatalogEntry[] = [
  // Core Essentials CPI
  { id: "CUUR0000SA0", label: "All Items (Headline CPI)", shortLabel: "All Items", group: "core" },
  { id: "CUUR0000SAF11", label: "Groceries (Food at Home)", shortLabel: "Groceries", group: "core" },
  { id: "CUUR0000SA0E", label: "Energy", shortLabel: "Energy", group: "core" },
  { id: "CUUR0000SETB01", label: "Gasoline (All Types)", shortLabel: "Gasoline", group: "core" },

  // Shopping & Lifestyle CPI
  { id: "CUUR0000SAA", label: "Apparel & Clothing", shortLabel: "Apparel", group: "shopping" },
  { id: "CUUR0000SEEE", label: "Tech & Electronics", shortLabel: "Tech & IT", group: "shopping" },
  { id: "CUUR0000SEFV", label: "Dining Out", shortLabel: "Dining Out", group: "shopping" },
  { id: "CUUR0000SAH1", label: "Shelter & Housing", shortLabel: "Shelter", group: "shopping" },

  // Auto & Health CPI
  { id: "CUUR0000SETA01", label: "New Vehicles", shortLabel: "New Cars", group: "autoHealth" },
  { id: "CUUR0000SETA02", label: "Used Cars & Trucks", shortLabel: "Used Cars", group: "autoHealth" },
  { id: "CUUR0000SAM", label: "Medical Care", shortLabel: "Medical", group: "autoHealth" },

  // Everyday Consumer Price Basket (BLS Average Retail Prices)
  { id: "APU0000708111", label: "Eggs (Grade A, Large)", shortLabel: "Eggs", group: "staple", unit: "/ doz" },
  { id: "APU0000709112", label: "Whole Milk", shortLabel: "Milk", group: "staple", unit: "/ gal" },
  { id: "APU000074714", label: "Regular Gasoline", shortLabel: "Gas", group: "staple", unit: "/ gal" },
  { id: "APU0000703112", label: "Ground Beef", shortLabel: "Ground Beef", group: "staple", unit: "/ lb" },
  { id: "APU0000702111", label: "White Bread", shortLabel: "Bread", group: "staple", unit: "/ lb" },
  { id: "APU0000717311", label: "Roast Coffee", shortLabel: "Coffee", group: "staple", unit: "/ lb" },
  { id: "APU000072610", label: "Electricity", shortLabel: "Electricity", group: "staple", unit: "/ kWh" },

  // Labor & Purchasing Power
  { id: "LNS14000000", label: "U.S. Unemployment Rate", shortLabel: "Unemployment", group: "labor", unit: "%" },
  { id: "CES0500000003", label: "Private Avg Hourly Earnings", shortLabel: "Hourly Wage", group: "labor", unit: "/ hr" },
] as const;

const FX_CATALOG: readonly {
  code: FxCurrencyCode;
  label: string;
  symbol: string;
}[] = [
  { code: "EUR", label: "Euro", symbol: "€" },
  { code: "GBP", label: "British Pound", symbol: "£" },
  { code: "JPY", label: "Japanese Yen", symbol: "¥" },
  { code: "CAD", label: "Canadian Dollar", symbol: "C$" },
  { code: "CNY", label: "Chinese Yuan", symbol: "¥" },
];

type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

type MacroCacheStore = {
  bls?: CacheEntry<{
    updatedLabel: string | null;
    series: BlsSeriesSummary[];
  }>;
  fx?: CacheEntry<{
    date: string | null;
    currencies: FxCurrencySummary[];
  }>;
};

const globalMacroCache = globalThis as typeof globalThis & {
  __smMacroCache?: MacroCacheStore;
};

function getCacheStore(): MacroCacheStore {
  globalMacroCache.__smMacroCache ??= {};
  return globalMacroCache.__smMacroCache;
}

export function clearMacroDataCacheForTest() {
  globalMacroCache.__smMacroCache = {};
}

const MONTH_INDEX: Record<string, number> = {
  M01: 0,
  M02: 1,
  M03: 2,
  M04: 3,
  M05: 4,
  M06: 5,
  M07: 6,
  M08: 7,
  M09: 8,
  M10: 9,
  M11: 10,
  M12: 11,
};

const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

type RawBlsObservation = {
  year?: unknown;
  period?: unknown;
  periodName?: unknown;
  value?: unknown;
};

export function parseBlsSeriesPoints(rows: unknown): MacroTimePoint[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  const parsed: MacroTimePoint[] = [];

  for (const row of rows) {
    if (!row || typeof row !== "object") {
      continue;
    }
    const obs = row as RawBlsObservation;
    const yearNum = typeof obs.year === "string" ? Number(obs.year) : Number.NaN;
    const period = typeof obs.period === "string" ? obs.period : "";
    const monthIndex = MONTH_INDEX[period];
    const value = typeof obs.value === "string" ? Number(obs.value) : Number.NaN;

    if (!Number.isInteger(yearNum) || monthIndex === undefined || !Number.isFinite(value)) {
      continue;
    }

    const monthPadded = String(monthIndex + 1).padStart(2, "0");
    parsed.push({
      date: `${yearNum}-${monthPadded}-01`,
      label: `${SHORT_MONTHS[monthIndex]} ${yearNum}`,
      value,
    });
  }

  return parsed.sort((a, b) => a.date.localeCompare(b.date));
}

export function computeYoYPercent(points: MacroTimePoint[]): number | null {
  if (points.length < 13) {
    return null;
  }

  const latest = points[points.length - 1];
  const prevYearTarget = `${Number(latest.date.slice(0, 4)) - 1}${latest.date.slice(4)}`;
  const baseline = points.find((point) => point.date === prevYearTarget);

  if (!baseline || baseline.value === 0) {
    return null;
  }

  const pct = ((latest.value - baseline.value) / baseline.value) * 100;
  return Number(pct.toFixed(2));
}

export function computeYoYSeries(points: MacroTimePoint[]): MacroTimePoint[] {
  const byDate = new Map(points.map((point) => [point.date, point]));
  const result: MacroTimePoint[] = [];

  for (const point of points) {
    const prevYearTarget = `${Number(point.date.slice(0, 4)) - 1}${point.date.slice(4)}`;
    const baseline = byDate.get(prevYearTarget);
    if (!baseline || baseline.value === 0) {
      continue;
    }

    const pct = ((point.value - baseline.value) / baseline.value) * 100;
    result.push({
      date: point.date,
      label: point.label,
      value: Number(pct.toFixed(2)),
    });
  }

  return result;
}

type RawBlsPayload = {
  status?: string;
  Results?: {
    series?: Array<{
      seriesID?: string;
      data?: unknown;
    }>;
  };
};

async function fetchBlsSeriesBatch(): Promise<{
  updatedLabel: string | null;
  series: BlsSeriesSummary[];
}> {
  const store = getCacheStore();
  if (store.bls && store.bls.expiresAt > Date.now()) {
    return store.bls.value;
  }

  const currentYear = new Date().getUTCFullYear();
  const payload: Record<string, unknown> = {
    seriesid: BLS_SERIES_CATALOG.map((entry) => entry.id),
    startyear: String(currentYear - 2),
    endyear: String(currentYear),
  };
  if (process.env.BLS_API_KEY?.trim()) {
    payload.registrationkey = process.env.BLS_API_KEY.trim();
  }

  try {
    const response = await fetch(BLS_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(5500),
      next: { revalidate: 43200 },
    });

    if (!response.ok) {
      return { updatedLabel: null, series: [] };
    }

    const json = (await response.json()) as RawBlsPayload;
    const rawSeries = Array.isArray(json.Results?.series) ? json.Results.series : [];
    if (!rawSeries.length) {
      return { updatedLabel: null, series: [] };
    }

    const rawById = new Map(
      rawSeries
        .filter((entry): entry is { seriesID: string; data?: unknown } => typeof entry.seriesID === "string")
        .map((entry) => [entry.seriesID, entry.data]),
    );

    const summaries: BlsSeriesSummary[] = BLS_SERIES_CATALOG.map((meta) => {
      const points = parseBlsSeriesPoints(rawById.get(meta.id));
      const latest = points[points.length - 1] ?? null;

      return {
        ...meta,
        latestValue: latest?.value ?? null,
        latestLabel: latest?.label ?? null,
        yoyPercent: computeYoYPercent(points),
        points,
      };
    }).filter((summary) => summary.points.length > 0);

    const headline = summaries.find((entry) => entry.id === "CUUR0000SA0") ?? summaries[0] ?? null;
    const result = {
      updatedLabel: headline?.latestLabel ?? null,
      series: summaries,
    };

    if (summaries.length > 0) {
      store.bls = {
        value: result,
        expiresAt: Date.now() + BLS_CACHE_TTL_MS,
      };
    }

    return result;
  } catch {
    return { updatedLabel: null, series: [] };
  }
}

type RawFrankfurterRangePayload = {
  rates?: Record<string, Record<string, number>>;
};

function formatIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

async function fetchEcbFxSeries(): Promise<{
  date: string | null;
  currencies: FxCurrencySummary[];
}> {
  const store = getCacheStore();
  if (store.fx && store.fx.expiresAt > Date.now()) {
    return store.fx.value;
  }

  const endDate = new Date();
  const startDate = new Date(endDate.getTime() - 90 * 24 * 60 * 60 * 1000);
  const symbols = FX_CATALOG.map((item) => item.code).join(",");
  const url = `${FRANKFURTER_BASE}/${formatIsoDay(startDate)}..${formatIsoDay(endDate)}?base=USD&symbols=${symbols}`;

  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(4500),
      next: { revalidate: 21600 },
    });

    if (!response.ok) {
      return { date: null, currencies: [] };
    }

    const json = (await response.json()) as RawFrankfurterRangePayload;
    const rateEntries =
      json.rates && typeof json.rates === "object"
        ? Object.entries(json.rates).sort(([left], [right]) => left.localeCompare(right))
        : [];

    if (!rateEntries.length) {
      return { date: null, currencies: [] };
    }

    const latestDate = rateEntries[rateEntries.length - 1][0];
    const currencies: FxCurrencySummary[] = [];

    for (const meta of FX_CATALOG) {
      const rawPoints: Array<{ date: string; rate: number }> = [];
      for (const [date, dailyRates] of rateEntries) {
        const rate = dailyRates?.[meta.code];
        if (typeof rate === "number" && Number.isFinite(rate) && rate > 0) {
          rawPoints.push({ date, rate });
        }
      }

      if (!rawPoints.length) {
        continue;
      }

      const firstRate = rawPoints[0].rate;
      const latestRate = rawPoints[rawPoints.length - 1].rate;
      const change90dPercent =
        rawPoints.length >= 2
          ? Number((((latestRate - firstRate) / firstRate) * 100).toFixed(2))
          : null;

      currencies.push({
        code: meta.code,
        label: meta.label,
        symbol: meta.symbol,
        latestRate,
        change90dPercent,
        points: rawPoints.map((pt) => ({
          date: pt.date,
          rate: pt.rate,
          indexed: Number(((pt.rate / firstRate) * 100).toFixed(2)),
        })),
      });
    }

    const result = {
      date: latestDate,
      currencies,
    };

    if (currencies.length > 0) {
      store.fx = {
        value: result,
        expiresAt: Date.now() + FX_CACHE_TTL_MS,
      };
    }

    return result;
  } catch {
    return { date: null, currencies: [] };
  }
}

export async function getHomeMacroSnapshot(): Promise<HomeMacroSnapshot> {
  const [bls, fx] = await Promise.all([fetchBlsSeriesBatch(), fetchEcbFxSeries()]);

  const cpiSeries = bls.series.filter(
    (entry) =>
      entry.group === "core" ||
      entry.group === "shopping" ||
      entry.group === "autoHealth",
  );
  const stapleSeries = bls.series.filter((entry) => entry.group === "staple");
  const unemploymentSeries =
    bls.series.find((entry) => entry.id === "LNS14000000") ?? null;
  const wageSeries =
    bls.series.find((entry) => entry.id === "CES0500000003") ?? null;

  return {
    blsUpdatedLabel: bls.updatedLabel,
    cpiSeries,
    stapleSeries,
    unemploymentSeries,
    wageSeries,
    fxDate: fx.date,
    fxCurrencies: fx.currencies,
  };
}
