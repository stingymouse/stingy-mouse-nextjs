import { describe, expect, it } from "vitest";

import {
  computeProgramAdjustedPricing,
  extractUserSalesTax,
  formatAcceptedCardNetworksLabel,
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  formatProgramTypeLabel,
  isProgramCompatibleWithSite,
  isValidUsZipcode,
  normalizeCardNetwork,
  normalizeCardNetworks,
  normalizeProgramRecord,
  parseSalesTaxRecord,
} from "./program-pricing";

describe("program-pricing", () => {
  it("validates 5-digit US zipcodes", () => {
    expect(isValidUsZipcode("94105")).toBe(true);
    expect(isValidUsZipcode(" 02138 ")).toBe(true);
    expect(isValidUsZipcode("9410")).toBe(false);
    expect(isValidUsZipcode("abcde")).toBe(false);
  });

  it("normalizes program records and formats benefit badges", () => {
    const redCard = normalizeProgramRecord({
      pkey: "p-target",
      entity_id: "site-target",
      entity_type: "s",
      name: "Target Circle Card",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: "5.00",
      signup_url: "https://www.target.com/circlecard",
      signup_steps: "Apply online",
      offering_name: "Target",
      active: true,
    });
    expect(redCard).toMatchObject({
      pkey: "p-target",
      benefit_type: "percent_off",
      benefit_value: 5,
      offering_name: "Target",
    });
    expect(redCard && formatProgramBenefitBadge(redCard)).toBe("5% off");

    const payboo = normalizeProgramRecord({
      pkey: "p-bh",
      entity_id: "site-bh",
      entity_type: "s",
      name: "B&H Payboo",
      type: "credit_card",
      benefit_type: "tax_exempt",
      active: true,
    });
    expect(payboo && formatProgramBenefitBadge(payboo)).toBe("Saves sales tax");

    const flat = normalizeProgramRecord({
      pkey: "p-flat",
      name: "Member Credit",
      benefit_type: "dollar_off",
      benefit_value: 15,
    });
    expect(flat && formatProgramBenefitBadge(flat)).toBe("$15 off");
    expect(normalizeProgramRecord(null)).toBeNull();
  });

  it("extracts sales tax rates from user profile State_sales_tax", () => {
    expect(extractUserSalesTax(null)).toBeNull();
    expect(
      extractUserSalesTax({
        State_sales_tax: {
          pkey: "st-ca",
          name: "California",
          state_rate: "7.25",
          average_local_rate: "1.50",
        },
      }),
    ).toEqual({
      pkey: "st-ca",
      name: "California",
      stateRate: 7.25,
      avgLocalRate: 1.5,
      totalRate: 8.75,
    });
  });

  it("computes adjusted discounted price when user has a percent_off program", () => {
    const redCard = normalizeProgramRecord({
      pkey: "p-target",
      name: "Target Circle Card",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 5,
    })!;

    const result = computeProgramAdjustedPricing({
      basePrice: 200,
      shipping: 0,
      taxRatePercent: 8.75,
      matchingPrograms: [redCard],
      joinedProgramIds: new Set(["p-target"]),
    });

    expect(result.joinedPrograms).toHaveLength(1);
    expect(result.unjoinedPrograms).toHaveLength(0);
    expect(result.programDiscountAmount).toBe(10);
    expect(result.adjustedItemPrice).toBe(190);
    expect(result.estimatedTaxAmount).toBe(17.5);
    expect(result.effectiveTaxAmount).toBe(16.63);
    expect(result.adjustedTotalWithTax).toBe(206.63);
    expect(result.baselineTotalWithTax).toBe(217.5);
  });

  it("eliminates estimated sales tax for tax_exempt programs and calculates unjoined savings", () => {
    const payboo = normalizeProgramRecord({
      pkey: "p-bh",
      name: "B&H Payboo",
      type: "credit_card",
      benefit_type: "tax_exempt",
    })!;

    const joined = computeProgramAdjustedPricing({
      basePrice: 1000,
      shipping: 0,
      taxRatePercent: 8.75,
      matchingPrograms: [payboo],
      joinedProgramIds: new Set(["p-bh"]),
    });
    expect(joined.taxExemptApplied).toBe(true);
    expect(joined.effectiveTaxAmount).toBe(0);
    expect(joined.taxSavedAmount).toBe(87.5);
    expect(joined.adjustedTotalWithTax).toBe(1000);
    expect(joined.baselineTotalWithTax).toBe(1087.5);

    const unjoined = computeProgramAdjustedPricing({
      basePrice: 1000,
      shipping: 0,
      taxRatePercent: 8.75,
      matchingPrograms: [payboo],
      joinedProgramIds: new Set(),
    });
    expect(unjoined.joinedPrograms).toHaveLength(0);
    expect(unjoined.bestUnjoinedProgram?.pkey).toBe("p-bh");
    expect(unjoined.potentialUnjoinedSavings).toBe(87.5);
  });

  it("handles normalization edge cases, type labels, fractional badges, and null sales tax", () => {
    expect(normalizeProgramRecord({ pkey: "p1" })).toBeNull();
    expect(
      normalizeProgramRecord({
        id: "p2",
        name: "Perks",
        benefit_type: "unknown_type",
        benefit_value: "bad",
      }),
    ).toMatchObject({
      pkey: "p2",
      benefit_type: "info",
      benefit_value: null,
    });
    expect(
      formatProgramBenefitBadge({ benefit_type: "percent_off", benefit_value: 2.5 }),
    ).toBe("2.5% off");
    expect(
      formatProgramBenefitBadge({ benefit_type: "dollar_off", benefit_value: 12.5 }),
    ).toBe("$12.50 off");
    expect(
      formatProgramBenefitBadge({ benefit_type: "info", benefit_value: null }),
    ).toBeNull();
    expect(formatProgramTypeLabel("credit_card")).toBe("Credit Card");
    expect(formatProgramTypeLabel("membership")).toBe("Membership");
    expect(formatProgramTypeLabel("other")).toBe("Program");
    expect(extractUserSalesTax({ State_sales_tax: null })).toBeNull();
  });

  it("compares your joined program total vs the best available program total", () => {
    const twoPct = normalizeProgramRecord({
      pkey: "p-2pct",
      name: "Costco Anywhere Visa",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 2,
    })!;
    const fivePct = normalizeProgramRecord({
      pkey: "p-5pct",
      name: "Store 5% Card",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 5,
    })!;
    const infoOnly = normalizeProgramRecord({
      pkey: "p-info",
      name: "Free Shipping Club",
      type: "membership",
      benefit_type: "info",
    })!;

    const result = computeProgramAdjustedPricing({
      basePrice: 500,
      shipping: 10,
      taxRatePercent: 8.75,
      matchingPrograms: [infoOnly, twoPct, fivePct],
      joinedProgramIds: new Set(["p-2pct"]),
    });

    expect(result.shippingAmount).toBe(10);
    expect(result.yourScenario?.totalPrice).toBe(542.88);
    expect(result.bestProgram?.pkey).toBe("p-5pct");
    expect(result.bestProgramScenario?.totalPrice).toBe(526.56);
    expect(result.extraSavingsWithBestProgram).toBe(16.32);
    expect(result.userHasBestProgram).toBe(false);
  });

  it("marks userHasBestProgram when joined program is best or beats single programs, and ranks tax_exempt above info without ZIP", () => {
    const payboo = normalizeProgramRecord({
      pkey: "p-payboo",
      name: "B&H Payboo Credit Card",
      type: "credit_card",
      benefit_type: "tax_exempt",
    })!;
    const infoOnly = normalizeProgramRecord({
      pkey: "p-info",
      name: "Store Membership",
      type: "membership",
      benefit_type: "info",
    })!;
    const fivePct = normalizeProgramRecord({
      pkey: "p-5pct",
      name: "Brand 5% Card",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 5,
    })!;

    // Without ZIP (taxRatePercent = null), tax_exempt still beats info-only
    const noZip = computeProgramAdjustedPricing({
      basePrice: 1000,
      shipping: 0,
      taxRatePercent: null,
      matchingPrograms: [infoOnly, payboo],
      joinedProgramIds: new Set(),
    });
    expect(noZip.yourScenario?.includesTax).toBe(false);
    expect(noZip.yourScenario?.totalPrice).toBe(1000);
    expect(noZip.bestProgram?.pkey).toBe("p-payboo");
    expect(noZip.bestProgramScenario?.taxExemptApplied).toBe(true);
    expect(noZip.bestProgramScenario?.includesTax).toBe(true);
    expect(noZip.userHasBestProgram).toBe(false);

    // Combined joined programs (tax_exempt + 5% off) beat any single program
    const combined = computeProgramAdjustedPricing({
      basePrice: 400,
      shipping: 10,
      taxRatePercent: 8.75,
      matchingPrograms: [payboo, fivePct],
      joinedProgramIds: new Set(["p-payboo", "p-5pct"]),
    });
    expect(combined.yourScenario?.totalPrice).toBe(390);
    expect(combined.bestProgram?.pkey).toBe("p-payboo");
    expect(combined.bestProgramScenario?.totalPrice).toBe(410);
    expect(combined.extraSavingsWithBestProgram).toBe(0);
    expect(combined.userHasBestProgram).toBe(true);

    // Empty matching programs still builds yourScenario
    const noPrograms = computeProgramAdjustedPricing({
      basePrice: 150,
      shipping: 5,
      taxRatePercent: null,
      matchingPrograms: [],
      joinedProgramIds: new Set(),
    });
    expect(noPrograms.yourScenario?.totalPrice).toBe(155);
    expect(noPrograms.bestProgram).toBeNull();
    expect(noPrograms.bestProgramScenario).toBeNull();
    expect(noPrograms.extraSavingsWithBestProgram).toBe(0);
    expect(noPrograms.userHasBestProgram).toBe(false);

    // Null basePrice produces null scenarios
    const nullPrice = computeProgramAdjustedPricing({
      basePrice: null,
      matchingPrograms: [payboo],
      joinedProgramIds: new Set(),
    });
    expect(nullPrice.yourScenario).toBeNull();
    expect(nullPrice.bestProgram).toBeNull();
  });

  it("parses standalone sales tax lookup responses including state_code, year, and zipcode", () => {
    expect(parseSalesTaxRecord(null)).toBeNull();
    expect(parseSalesTaxRecord({})).toBeNull();
    expect(
      parseSalesTaxRecord({
        pkey: "st-ca",
        name: "California",
        state_code: "CA",
        state_rate: 7.25,
        average_local_rate: 1.74,
        year: 2026,
        zipcode: "94105",
      }),
    ).toEqual({
      pkey: "st-ca",
      name: "California",
      stateCode: "CA",
      stateRate: 7.25,
      avgLocalRate: 1.74,
      totalRate: 8.99,
      year: 2026,
      zipcode: "94105",
    });

    expect(
      extractUserSalesTax({
        zipcode: "20001",
        State_sales_tax: {
          pkey: "st-dc",
          name: "District of Columbia",
          state_code: "DC",
          state_rate: 6,
          average_local_rate: 0,
          year: 2026,
        },
      }),
    ).toEqual({
      pkey: "st-dc",
      name: "District of Columbia",
      stateCode: "DC",
      stateRate: 6,
      avgLocalRate: 0,
      totalRate: 6,
      year: 2026,
      zipcode: "20001",
    });
  });

  it("filters incompatible credit card networks against site restrictions (e.g. Costco Visa-only)", () => {
    expect(normalizeCardNetwork("VISA")).toBe("visa");
    expect(normalizeCardNetwork("unknown")).toBeNull();
    expect(normalizeCardNetworks(["Visa", "visa", "MASTERCARD", "bad"])).toEqual([
      "visa",
      "mastercard",
    ]);
    expect(formatCardNetworkLabel("amex")).toBe("American Express");
    expect(formatCardNetworkLabel("store_card")).toBe("Store Card");
    expect(formatAcceptedCardNetworksLabel(["visa"])).toBe("Visa only");
    expect(formatAcceptedCardNetworksLabel(["visa", "mastercard"])).toBe(
      "Accepts Visa, Mastercard",
    );
    expect(formatAcceptedCardNetworksLabel([])).toBeNull();

    const appleMastercard = normalizeProgramRecord({
      pkey: "p-apple-mc",
      name: "Apple Card",
      type: "credit_card",
      card_network: "mastercard",
      benefit_type: "percent_off",
      benefit_value: 3,
    })!;
    const costcoVisa = normalizeProgramRecord({
      pkey: "p-costco-visa",
      name: "Costco Anywhere Visa",
      type: "credit_card",
      card_network: "visa",
      benefit_type: "percent_off",
      benefit_value: 2,
    })!;
    const costcoExec = normalizeProgramRecord({
      pkey: "p-costco-exec",
      name: "Costco Executive Membership",
      type: "membership",
      card_network: "visa",
      benefit_type: "percent_off",
      benefit_value: 2,
    })!;

    expect(appleMastercard.card_network).toBe("mastercard");
    expect(costcoExec.card_network).toBeNull();
    expect(isProgramCompatibleWithSite(appleMastercard, ["visa"])).toBe(false);
    expect(isProgramCompatibleWithSite(costcoVisa, ["visa"])).toBe(true);
    expect(isProgramCompatibleWithSite(costcoExec, ["visa"])).toBe(true);
    expect(isProgramCompatibleWithSite(appleMastercard, [])).toBe(true);

    const pricing = computeProgramAdjustedPricing({
      basePrice: 289.99,
      shipping: 5,
      taxRatePercent: 8.99,
      matchingPrograms: [appleMastercard, costcoVisa, costcoExec],
      joinedProgramIds: new Set(["p-apple-mc"]),
      acceptedCardNetworks: ["visa"],
    });

    expect(pricing.joinedPrograms).toEqual([]);
    expect(pricing.unjoinedPrograms.map((p) => p.pkey)).toEqual([
      "p-costco-visa",
      "p-costco-exec",
    ]);
    expect(pricing.bestProgram?.pkey).toBe("p-costco-visa");
  });

  it("parses ZIP-level tax metadata (tax_region_name, county_name, total_rate, granularity)", () => {
    const parsed = parseSalesTaxRecord({
      pkey: "ca-1",
      name: "California",
      state_code: "CA",
      zipcode: "95110",
      tax_region_name: "San Jose",
      county_name: "Santa Clara",
      state_rate: 7.25,
      local_rate: 2.75,
      average_local_rate: 2.75,
      total_rate: 10,
      granularity: "zipcode",
      year: 2026,
    });

    expect(parsed).toEqual({
      pkey: "ca-1",
      name: "California",
      stateCode: "CA",
      taxRegionName: "San Jose",
      countyName: "Santa Clara",
      stateRate: 7.25,
      avgLocalRate: 2.75,
      localRate: 2.75,
      totalRate: 10,
      granularity: "zipcode",
      year: 2026,
      zipcode: "95110",
    });

    // Also derives local rate from explicit total_rate when average_local_rate is omitted
    const fromTotalOnly = parseSalesTaxRecord({
      state_rate: 7.25,
      total_rate: 9.75,
      tax_region_name: "Sunnyvale",
      granularity: "state_average",
    });
    expect(fromTotalOnly).toMatchObject({
      stateRate: 7.25,
      avgLocalRate: 2.5,
      totalRate: 9.75,
      taxRegionName: "Sunnyvale",
      granularity: "state_average",
    });
    expect(parseSalesTaxRecord({})).toBeNull();
  });
});
