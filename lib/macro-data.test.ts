import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  clearMacroDataCacheForTest,
  computeYoYPercent,
  computeYoYSeries,
  getHomeMacroSnapshot,
  parseBlsSeriesPoints,
} from "./macro-data";

describe("macro-data helpers", () => {
  it("parses and sorts valid BLS monthly observations while skipping invalid rows", () => {
    const points = parseBlsSeriesPoints([
      { year: "2026", period: "M02", periodName: "February", value: "310.5" },
      { year: "2026", period: "M01", periodName: "January", value: "308.0" },
      { year: "2026", period: "M13", periodName: "Annual", value: "309.0" },
      { year: "bad", period: "M03", value: "312.0" },
      { year: "2026", period: "M04", value: "not-a-number" },
      null,
    ]);

    expect(points).toEqual([
      { date: "2026-01-01", label: "Jan 2026", value: 308 },
      { date: "2026-02-01", label: "Feb 2026", value: 310.5 },
    ]);
    expect(parseBlsSeriesPoints("invalid")).toEqual([]);
  });

  it("computes YoY percent and YoY time series accurately", () => {
    const monthly = Array.from({ length: 14 }, (_, idx) => {
      const year = idx < 12 ? 2025 : 2026;
      const month = (idx % 12) + 1;
      return {
        date: `${year}-${String(month).padStart(2, "0")}-01`,
        label: `M${month} ${year}`,
        value: idx < 12 ? 100 : 103.5,
      };
    });

    expect(computeYoYPercent(monthly)).toBe(3.5);
    expect(computeYoYSeries(monthly)).toHaveLength(2);
    expect(computeYoYSeries(monthly)[0]?.value).toBe(3.5);
    expect(computeYoYPercent(monthly.slice(0, 6))).toBeNull();
  });
});

describe("getHomeMacroSnapshot", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    clearMacroDataCacheForTest();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    delete process.env.BLS_API_KEY;
    vi.restoreAllMocks();
  });

  it("fetches BLS batch and ECB FX range, caches results, and returns structured snapshot", async () => {
    process.env.BLS_API_KEY = "demo-key";
    const buildRows = (base: number, delta: number) =>
      Array.from({ length: 14 }, (_, idx) => ({
        year: idx < 12 ? "2025" : "2026",
        period: `M${String((idx % 12) + 1).padStart(2, "0")}`,
        value: String(idx < 12 ? base : base + delta),
      }));

    const fetchMock = vi.fn(async (input: string | URL) => {
      const hostname = new URL(String(input)).hostname;
      if (hostname === "api.bls.gov") {
        return new Response(
          JSON.stringify({
            status: "REQUEST_SUCCEEDED",
            Results: {
              series: [
                { seriesID: "CUUR0000SA0", data: buildRows(300, 9) },
                { seriesID: "CUUR0000SAF11", data: buildRows(300, 6) },
                { seriesID: "CUUR0000SAA", data: buildRows(130, -2.6) },
                { seriesID: "APU0000708111", data: buildRows(3.0, -0.6) },
                { seriesID: "LNS14000000", data: buildRows(4.0, 0.1) },
                { seriesID: "CES0500000003", data: buildRows(36.0, 1.8) },
              ],
            },
          }),
          { status: 200 },
        );
      }

      return new Response(
        JSON.stringify({
          rates: {
            "2026-09-20": { EUR: 0.9, GBP: 0.75, JPY: 150, CAD: 1.4, CNY: 7.0 },
            "2026-12-18": { EUR: 0.945, GBP: 0.78, JPY: 157.5, CAD: 1.428, CNY: 6.72 },
          },
        }),
        { status: 200 },
      );
    });

    globalThis.fetch = fetchMock as typeof fetch;

    const first = await getHomeMacroSnapshot();
    expect(first.blsUpdatedLabel).toBe("Feb 2026");
    expect(first.cpiSeries).toHaveLength(3);
    expect(first.cpiSeries[0]?.yoyPercent).toBe(3);
    expect(first.stapleSeries).toHaveLength(1);
    expect(first.stapleSeries[0]?.yoyPercent).toBe(-20);
    expect(first.unemploymentSeries?.latestValue).toBe(4.1);
    expect(first.wageSeries?.yoyPercent).toBe(5);
    expect(first.fxDate).toBe("2026-12-18");
    expect(first.fxCurrencies).toHaveLength(5);
    expect(first.fxCurrencies[0]?.change90dPercent).toBe(5);
    expect(fetchMock).toHaveBeenCalledTimes(2);

    // Second call hits in-memory cache without re-fetching
    const second = await getHomeMacroSnapshot();
    expect(second.blsUpdatedLabel).toBe("Feb 2026");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("falls back gracefully when BLS or ECB APIs return errors or reject", async () => {
    globalThis.fetch = vi.fn(async (input: string | URL) => {
      if (new URL(String(input)).hostname === "api.bls.gov") {
        return new Response("rate limited", { status: 429 });
      }
      throw new Error("network down");
    }) as typeof fetch;

    const result = await getHomeMacroSnapshot();
    expect(result).toEqual({
      blsUpdatedLabel: null,
      cpiSeries: [],
      stapleSeries: [],
      unemploymentSeries: null,
      wageSeries: null,
      fxDate: null,
      fxCurrencies: [],
    });
  });

  it("handles empty series payloads cleanly", async () => {
    globalThis.fetch = vi.fn(async () => new Response(JSON.stringify({}), { status: 200 })) as typeof fetch;

    const result = await getHomeMacroSnapshot();
    expect(result.cpiSeries).toEqual([]);
    expect(result.fxCurrencies).toEqual([]);
  });
});
