import { describe, expect, it } from "vitest";

import {
  DEFAULT_SUPPORTED_SCRAPE_SITES,
  formatAvailableScrapeSites,
  matchSupportedScrapeSite,
} from "./scrape-targets";

describe("scrape-targets helpers", () => {
  it("matches supported Amazon domains and subdomains", () => {
    expect(
      matchSupportedScrapeSite("https://www.amazon.com/dp/B0C1234567"),
    )?.toMatchObject({ key: "amazon", siteName: "Amazon" });
    expect(matchSupportedScrapeSite("https://amazon.com/gp/product/B0C1234567"))
      ?.toMatchObject({ key: "amazon" });
    expect(matchSupportedScrapeSite("https://amzn.to/3abc123"))?.toMatchObject({
      key: "amazon",
    });
    expect(matchSupportedScrapeSite("https://a.co/d/abc123"))?.toMatchObject({
      key: "amazon",
    });
  });

  it("rejects unsupported domains, non-http schemes, and invalid urls", () => {
    expect(matchSupportedScrapeSite("https://www.bestbuy.com/site/123")).toBeNull();
    expect(matchSupportedScrapeSite("https://notamazon.com/dp/B0C1234567")).toBeNull();
    expect(matchSupportedScrapeSite("javascript:alert(1)")).toBeNull();
    expect(matchSupportedScrapeSite("not-a-url")).toBeNull();
    expect(matchSupportedScrapeSite("")).toBeNull();
    expect(matchSupportedScrapeSite(null)).toBeNull();
  });

  it("formats available scrape sites for tooltips and helper labels", () => {
    expect(formatAvailableScrapeSites(DEFAULT_SUPPORTED_SCRAPE_SITES)).toBe(
      "Amazon (amazon.com)",
    );
    expect(
      formatAvailableScrapeSites([
        { key: "amazon", siteName: "Amazon", domains: ["amazon.com"] },
        { key: "bestbuy", siteName: "Best Buy", domains: ["bestbuy.com"] },
      ]),
    ).toBe("Amazon (amazon.com), Best Buy (bestbuy.com)");
  });
});
