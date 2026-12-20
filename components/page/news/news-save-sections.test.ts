import { describe, expect, it } from "vitest";

import {
  validateNonNegativeNumber,
  validatePositiveInteger,
} from "./news-save-sections";

describe("news-save-sections numeric validators", () => {
  it("accepts empty values and valid non-negative numbers, and rejects invalid inputs", async () => {
    await expect(validateNonNegativeNumber({}, undefined)).resolves.toBeUndefined();
    await expect(validateNonNegativeNumber({}, "")).resolves.toBeUndefined();
    await expect(validateNonNegativeNumber({}, "0")).resolves.toBeUndefined();
    await expect(validateNonNegativeNumber({}, "19.99")).resolves.toBeUndefined();

    await expect(validateNonNegativeNumber({}, "-1")).rejects.toThrow(
      "Enter a valid non-negative number.",
    );
    await expect(validateNonNegativeNumber({}, "$19.99")).rejects.toThrow(
      "Enter a valid non-negative number.",
    );
    await expect(validateNonNegativeNumber({}, "free")).rejects.toThrow(
      "Enter a valid non-negative number.",
    );
  });

  it("accepts empty values and positive integers >= 1, and rejects decimals/zero/negative", async () => {
    await expect(validatePositiveInteger({}, undefined)).resolves.toBeUndefined();
    await expect(validatePositiveInteger({}, "")).resolves.toBeUndefined();
    await expect(validatePositiveInteger({}, "1")).resolves.toBeUndefined();
    await expect(validatePositiveInteger({}, "12")).resolves.toBeUndefined();

    await expect(validatePositiveInteger({}, "0")).rejects.toThrow(
      "Enter a whole number of at least 1.",
    );
    await expect(validatePositiveInteger({}, "2.5")).rejects.toThrow(
      "Enter a whole number of at least 1.",
    );
    await expect(validatePositiveInteger({}, "abc")).rejects.toThrow(
      "Enter a whole number of at least 1.",
    );
  });
});
