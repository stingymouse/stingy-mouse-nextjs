import { describe, expect, it } from "vitest";

import {
  computeProgramAdjustedPricing,
  extractUserSalesTax,
  formatProgramBenefitBadge,
  formatProgramTypeLabel,
  isValidUsZipcode,
  normalizeProgramRecord,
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
});
