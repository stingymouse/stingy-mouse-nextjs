import { describe, expect, it } from "vitest";

import {
  buildCurrentPageLink,
  buildRequestSubmissionPayload,
  mergeSelectedLookupOption,
  resolveLookupOption,
} from "./request-page-client.helpers";

describe("request-page-client helpers", () => {
  it("resolves lookup options from brand records", () => {
    expect(resolveLookupOption({ pkey: "brand-1", name: "Apple" })).toEqual({
      value: "brand-1",
      label: "Apple",
    });
    expect(resolveLookupOption({ pkey: "brand-2" })).toEqual({
      value: "brand-2",
      label: "brand-2",
    });
    expect(resolveLookupOption({})).toBeNull();
  });

  it("keeps the selected lookup option pinned when merging search results", () => {
    expect(
      mergeSelectedLookupOption(
        "brand-2",
        [{ value: "brand-2", label: "Apple" }],
        [{ value: "brand-1", label: "Acer" }],
      ),
    ).toEqual([
      { value: "brand-2", label: "Apple" },
      { value: "brand-1", label: "Acer" },
    ]);
  });

  it("builds markdown links for the current request page", () => {
    expect(buildCurrentPageLink("Request page", "https://example.com/request")).toBe(
      "[Request page](https://example.com/request)",
    );
  });

  it("builds family and generic request submission payloads", () => {
    expect(
      buildRequestSubmissionPayload({
        values: {
          type: "family",
          description: "Please add this product family.",
          brand: "brand-1",
        },
        brandOptions: [{ value: "brand-1", label: "Apple" }],
        brandLinkedPrefix: "Brand linked: ",
        currentHref: "https://example.com/request",
      }),
    ).toEqual({
      type: "family",
      title: "Request to change: Apple",
      description: [
        "Brand linked: Apple (brand-1)",
        "Page: [Apple](https://example.com/request)",
        "",
        "Please add this product family.",
      ].join("\n"),
    });

    expect(
      buildRequestSubmissionPayload({
        values: {
          type: "others",
          description: "General request body",
        },
        brandOptions: [],
        brandLinkedPrefix: "Brand linked: ",
        currentHref: "https://example.com/request",
      }),
    ).toEqual({
      type: "others",
      title: "Request: others",
      description: [
        "Page: [Request page](https://example.com/request)",
        "",
        "General request body",
      ].join("\n"),
    });
  });
});
