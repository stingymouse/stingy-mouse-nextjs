import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { useAuthMock, fetchBackendWithAuthMock } = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  fetchBackendWithAuthMock: vi.fn(),
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: React.AnchorHTMLAttributes<HTMLAnchorElement> & { href: string }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/providers/auth-provider", () => ({
  useAuth: () => useAuthMock(),
}));

vi.mock("@/lib/auth-backend-client", () => ({
  fetchBackendWithAuth: (...args: unknown[]) =>
    fetchBackendWithAuthMock(...args),
  unwrapBackendData: (payload: unknown) =>
    payload && typeof payload === "object" && "data" in payload
      ? ((payload as { data?: unknown }).data ?? null)
      : payload,
}));

import {
  computeProgramAdjustedPricing,
  extractUserSalesTax,
  normalizeProgramRecord,
} from "@/lib/program-pricing";
import {
  NewsProgramPriceSummary,
  NewsProgramTagsBanner,
  useNewsPrograms,
} from "./news-program-pricing";

function Harness({
  siteId,
  brandId,
  basePrice,
  profile,
}: {
  siteId: string;
  brandId: string;
  basePrice: number;
  profile: Record<string, unknown> | null;
}) {
  const { matchingPrograms, joinedProgramIds } = useNewsPrograms({
    siteId,
    brandId,
    enabled: true,
  });
  const salesTax = extractUserSalesTax(profile);
  const pricing = computeProgramAdjustedPricing({
    basePrice,
    shipping: 0,
    taxRatePercent: salesTax?.totalRate ?? null,
    matchingPrograms,
    joinedProgramIds,
  });

  return (
    <div>
      <div data-testid="adjusted-price">{pricing.adjustedItemPrice}</div>
      <NewsProgramPriceSummary
        numericPrice={basePrice}
        pricing={pricing}
        salesTax={salesTax}
      />
      <NewsProgramTagsBanner numericPrice={basePrice} pricing={pricing} />
    </div>
  );
}

describe("News program pricing and tags", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows green checkmark reminder and adjusted price when user has a matching program tag", async () => {
    const profile = {
      pkey: "u-1",
      zipcode: "94105",
      State_sales_tax: {
        pkey: "ca",
        name: "California",
        state_rate: 7.25,
        average_local_rate: 1.5,
      },
    };
    useAuthMock.mockReturnValue({
      user: { uid: "u-1" },
      profile,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            {
              pkey: "prog-redcard",
              entity_id: "site-target",
              entity_type: "s",
              name: "Target Circle Card",
              type: "credit_card",
              benefit_type: "percent_off",
              benefit_value: 5,
              offering_name: "Target",
              active: true,
            },
          ],
        };
      }
      if (path === "/program/mine") {
        return {
          data: [{ pkey: "prog-redcard", name: "Target Circle Card" }],
        };
      }
      return { data: [] };
    });

    render(
      <Harness
        siteId="site-target"
        brandId=""
        basePrice={200}
        profile={profile}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("adjusted-price")).toHaveTextContent("190");
    });

    expect(
      screen.getByTestId("joined-program-tag-prog-redcard"),
    ).toHaveTextContent(/Using Target Circle Card/);
    expect(
      screen.getByTestId("joined-program-tag-prog-redcard"),
    ).toHaveTextContent(/Please use this program at checkout/);
    expect(screen.getByTestId("news-program-price-summary")).toHaveTextContent(
      /Program price applied \(save \$10\)/,
    );
    expect(screen.getByTestId("news-program-price-summary")).toHaveTextContent(
      /Est\. tax \(California 8\.75%\)/,
    );
    expect(screen.getByRole("link", { name: "Program guide" })).toHaveAttribute(
      "href",
      "/programs/prog-redcard",
    );
  });

  it("shows clickable qualification tag linking to /user-panel#programs for non-tagged users", async () => {
    const profile = {
      pkey: "u-2",
      zipcode: "10001",
      State_sales_tax: {
        pkey: "ny",
        name: "New York",
        state_rate: 4,
        average_local_rate: 4.5,
      },
    };
    useAuthMock.mockReturnValue({
      user: { uid: "u-2" },
      profile,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string) => {
      if (path === "/program/list") {
        return {
          data: [
            {
              pkey: "prog-payboo",
              entity_id: "site-bh",
              entity_type: "s",
              name: "B&H Payboo",
              type: "credit_card",
              benefit_type: "tax_exempt",
              offering_name: "B&H Photo",
              active: true,
            },
          ],
        };
      }
      if (path === "/program/mine") {
        return { data: [] };
      }
      return { data: [] };
    });

    render(
      <Harness
        siteId="site-bh"
        brandId=""
        basePrice={1000}
        profile={profile}
      />,
    );

    await waitFor(() => {
      expect(
        screen.getByTestId("unjoined-program-tag-prog-payboo"),
      ).toBeInTheDocument();
    });

    expect(screen.getByTestId("adjusted-price")).toHaveTextContent("1000");
    const addLink = screen.getByRole("link", {
      name: /You qualify for extra discount with B&H Payboo/i,
    });
    expect(addLink).toHaveAttribute("href", "/user-panel#programs");
    expect(
      screen.getByTestId("unjoined-program-tag-prog-payboo"),
    ).toHaveTextContent(/save ~\$85 est\. tax/);
    expect(screen.getByRole("link", { name: "How to sign up" })).toHaveAttribute(
      "href",
      "/programs/prog-payboo",
    );
  });

  it("handles tax-exempt joined programs, brand+site deduplication, dollar_off unjoined hints, null prices, and fetch failures", async () => {
    const profile = {
      pkey: "u-3",
      zipcode: "94105",
      State_sales_tax: {
        pkey: "ca",
        name: "California",
        state_rate: 7.25,
        average_local_rate: 1.5,
      },
    };
    useAuthMock.mockReturnValue({
      user: { uid: "u-3" },
      profile,
    });
    fetchBackendWithAuthMock.mockImplementation(async (path: string, init?: RequestInit) => {
      if (path === "/program/list") {
        const body = typeof init?.body === "string" ? init.body : "";
        if (body.includes('"brand"')) {
          return {
            data: [
              {
                pkey: "prog-payboo",
                entity_id: "site-bh",
                entity_type: "s",
                name: "B&H Payboo",
                type: "credit_card",
                benefit_type: "tax_exempt",
                active: true,
              },
              {
                pkey: "prog-cash",
                entity_id: "brand-sony",
                entity_type: "b",
                name: "Sony Rewards",
                type: "membership",
                benefit_type: "dollar_off",
                benefit_value: 25,
                active: true,
              },
              {
                pkey: "prog-pct",
                entity_id: "brand-sony",
                entity_type: "b",
                name: "Sony 10% Card",
                type: "credit_card",
                benefit_type: "percent_off",
                benefit_value: 10,
                active: true,
              },
            ],
          };
        }
        return {
          data: [
            {
              pkey: "prog-payboo",
              entity_id: "site-bh",
              entity_type: "s",
              name: "B&H Payboo",
              type: "credit_card",
              benefit_type: "tax_exempt",
              active: true,
            },
          ],
        };
      }
      if (path === "/program/mine") {
        return { data: [{ pkey: "prog-payboo" }] };
      }
      return { data: [] };
    });

    const { unmount } = render(
      <Harness
        siteId="site-bh"
        brandId="brand-sony"
        basePrice={400}
        profile={profile}
      />,
    );

    await waitFor(() => {
      expect(screen.getByTestId("news-program-price-summary")).toHaveTextContent(
        /Sales tax waived with your program/,
      );
    });
    expect(
      screen.getByTestId("unjoined-program-tag-prog-cash"),
    ).toHaveTextContent(/save \$25/);
    expect(
      screen.getByTestId("unjoined-program-tag-prog-pct"),
    ).toHaveTextContent(/save \$40/);
    unmount();

    // Null price renders nothing from NewsProgramPriceSummary
    const emptyPricing = computeProgramAdjustedPricing({
      basePrice: null,
      matchingPrograms: [],
      joinedProgramIds: new Set(),
    });
    const { container } = render(
      <NewsProgramPriceSummary
        numericPrice={null}
        pricing={emptyPricing}
        salesTax={null}
      />,
    );
    expect(container).toBeEmptyDOMElement();

    // Fetch failure is handled gracefully
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchBackendWithAuthMock.mockRejectedValueOnce(new Error("offline"));
    render(
      <Harness siteId="site-err" brandId="" basePrice={100} profile={null} />,
    );
    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalled();
    });
    consoleSpy.mockRestore();
  });

  it("shows Your price area and opens big comparison tooltip table (associated program vs best program) with Escape dismiss", async () => {
    const twoPct = normalizeProgramRecord({
      pkey: "prog-2pct",
      name: "Costco Anywhere Visa",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 2,
    })!;
    const fivePct = normalizeProgramRecord({
      pkey: "prog-5pct",
      name: "Target Circle Card",
      type: "credit_card",
      benefit_type: "percent_off",
      benefit_value: 5,
    })!;
    const salesTax = {
      pkey: "ca",
      name: "California",
      stateRate: 7.25,
      avgLocalRate: 1.5,
      totalRate: 8.75,
    };

    const pricing = computeProgramAdjustedPricing({
      basePrice: 500,
      shipping: 10,
      taxRatePercent: salesTax.totalRate,
      matchingPrograms: [twoPct, fivePct],
      joinedProgramIds: new Set(["prog-2pct"]),
    });

    render(
      <NewsProgramPriceSummary
        numericPrice={500}
        pricing={pricing}
        salesTax={salesTax}
      />,
    );

    const trigger = screen.getByTestId("your-price-trigger");
    expect(trigger).toHaveTextContent(/Your price/i);
    expect(screen.getByTestId("your-price-value")).toHaveTextContent("$542.88");
    expect(trigger).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(trigger);

    const tooltip = await screen.findByTestId("your-price-comparison-tooltip");
    expect(tooltip).toHaveTextContent("Your Price vs. Best Program");
    expect(tooltip).toHaveTextContent("Save $16.32 more");
    expect(tooltip).toHaveTextContent("Costco Anywhere Visa");
    expect(tooltip).toHaveTextContent("Target Circle Card");
    expect(tooltip).toHaveTextContent("-$10");
    expect(tooltip).toHaveTextContent("-$25");
    expect(tooltip).toHaveTextContent("$10");
    expect(tooltip).toHaveTextContent("$542.88");
    expect(tooltip).toHaveTextContent("$526.56");
    expect(
      screen.getByRole("link", { name: /Program guide/i }),
    ).toHaveAttribute("href", "/programs/prog-5pct");
    expect(
      screen.getByRole("link", { name: /Manage my programs/i }),
    ).toHaveAttribute("href", "/user-panel#programs");

    // Pressing Escape dismisses the open tooltip
    fireEvent.keyDown(window, { key: "Escape" });
    await waitFor(() => {
      expect(trigger).toHaveAttribute("aria-expanded", "false");
    });
  });

  it("renders comparison tooltip states for best-applied, unjoined tax_exempt without ZIP, and no matching programs", async () => {
    const payboo = normalizeProgramRecord({
      pkey: "prog-payboo",
      name: "B&H Payboo Credit Card",
      type: "credit_card",
      benefit_type: "tax_exempt",
    })!;

    // 1) User already has best program (B&H Payboo with tax set)
    const caTax = {
      pkey: "ca",
      name: "California",
      stateRate: 7.25,
      avgLocalRate: 1.5,
      totalRate: 8.75,
    };
    const bestAppliedPricing = computeProgramAdjustedPricing({
      basePrice: 1000,
      shipping: 0,
      taxRatePercent: caTax.totalRate,
      matchingPrograms: [payboo],
      joinedProgramIds: new Set(["prog-payboo"]),
    });

    const { rerender } = render(
      <NewsProgramPriceSummary
        numericPrice={1000}
        pricing={bestAppliedPricing}
        salesTax={caTax}
      />,
    );

    fireEvent.click(screen.getByTestId("your-price-trigger"));
    const bestTooltip = await screen.findByTestId("your-price-comparison-tooltip");
    expect(bestTooltip).toHaveTextContent("Best discount");
    expect(bestTooltip).toHaveTextContent("$0.00 (waived)");
    expect(bestTooltip).toHaveTextContent("Free");
    expect(bestTooltip).toHaveTextContent(
      /already associated with the best program discount/i,
    );

    // 2) No ZIP code set + unjoined tax_exempt program
    const noZipPricing = computeProgramAdjustedPricing({
      basePrice: 1000,
      shipping: 0,
      taxRatePercent: null,
      matchingPrograms: [payboo],
      joinedProgramIds: new Set(),
    });
    rerender(
      <NewsProgramPriceSummary
        numericPrice={1000}
        pricing={noZipPricing}
        salesTax={null}
      />,
    );
    expect(screen.getByTestId("your-price-comparison-tooltip")).toHaveTextContent(
      "Set ZIP",
    );
    expect(screen.getByTestId("your-price-comparison-tooltip")).toHaveTextContent(
      "Saves sales tax",
    );
    expect(screen.getByTestId("your-price-comparison-tooltip")).toHaveTextContent(
      /Add your ZIP code in User Settings/i,
    );

    // 3) No matching programs + paid shipping
    const noProgramsPricing = computeProgramAdjustedPricing({
      basePrice: 120,
      shipping: 12,
      taxRatePercent: null,
      matchingPrograms: [],
      joinedProgramIds: new Set(),
    });
    rerender(
      <NewsProgramPriceSummary
        numericPrice={120}
        pricing={noProgramsPricing}
        salesTax={null}
      />,
    );
    expect(screen.getByTestId("your-price-value")).toHaveTextContent("$132");
    expect(screen.getByTestId("your-price-comparison-tooltip")).toHaveTextContent(
      "None associated",
    );
    expect(screen.getByTestId("your-price-comparison-tooltip")).toHaveTextContent(
      "No program found",
    );
    expect(
      screen.getByRole("link", { name: /Explore all programs/i }),
    ).toHaveAttribute("href", "/programs");
  });
});
