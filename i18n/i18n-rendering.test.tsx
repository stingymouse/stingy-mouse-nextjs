import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { NewsProgramTagsBanner } from "@/components/page/news/news-program-pricing";
import { EntityShareButton } from "@/components/page/shared/entity-share-button";
import { SiteDetailPage } from "@/components/page/site/site-detail-page";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { getProgramMessages } from "@/i18n/get-program-messages";
import {
  computeProgramAdjustedPricing,
  formatAcceptedCardNetworksLabel,
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  formatProgramTypeLabel,
  type ProgramSummary,
} from "@/lib/program-pricing";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/",
}));
vi.mock("@/components/page/shared/entity-programs-section", () => ({
  EntityProgramsSection: () => null,
}));
vi.mock("@/components/page/shared/entity-management-panel", () => ({
  EntityManagementPanel: () => null,
}));
vi.mock("@/components/page/shared/entity-social-actions", () => ({
  EntitySocialActions: () => null,
}));
vi.mock("@/components/page/brand/brand-discussion-panel", () => ({
  BrandDiscussionPanel: () => null,
}));
vi.mock("@/components/page/site/site-discussion-panel", () => ({
  SiteDiscussionPanel: () => null,
}));
vi.mock("@/components/page/item/item-discussion-panel", () => ({
  ItemDiscussionPanel: () => null,
}));
vi.mock("@/components/page/item/item-discussion-heading", () => ({
  ItemDiscussionHeading: () => null,
}));

const sampleProgram: ProgramSummary = {
  pkey: "prog-payboo",
  entity_id: "site-bh",
  entity_type: "s",
  name: "Payboo Credit Card",
  type: "credit_card",
  card_network: "store_card",
  description: "Instant sales tax savings at B&H.",
  benefit_type: "tax_exempt",
  benefit_value: null,
  signup_url: "https://example.com/payboo",
  signup_steps: null,
  offering_name: "B&H Photo",
  active: true,
};

describe("localized rendering across non-English locales", () => {
  it("formats card networks, site restrictions, types, and benefit badges in non-English locales", () => {
    const ja = getProgramMessages("ja");
    const es = getProgramMessages("es");
    const zhHans = getProgramMessages("zh-Hans");

    expect(formatCardNetworkLabel("store_card", ja.cardNetworks)).toBe(
      ja.cardNetworks.store_card,
    );
    expect(
      formatAcceptedCardNetworksLabel(["visa"], {
        networkLabels: ja.cardNetworks,
        onlySingleTemplate: ja.acceptedCards.onlySingle,
        acceptsMultipleTemplate: ja.acceptedCards.acceptsMultiple,
      }),
    ).toContain("Visa");
    expect(
      formatAcceptedCardNetworksLabel(["visa", "mastercard"], {
        networkLabels: es.cardNetworks,
        onlySingleTemplate: es.acceptedCards.onlySingle,
        acceptsMultipleTemplate: es.acceptedCards.acceptsMultiple,
      }),
    ).toContain("Mastercard");
    expect(
      formatProgramBenefitBadge(
        { benefit_type: "percent_off", benefit_value: 5 },
        zhHans.benefits,
      ),
    ).toContain("5");
    expect(
      formatProgramBenefitBadge(
        { benefit_type: "dollar_off", benefit_value: 10 },
        es.benefits,
      ),
    ).toContain("10");
    expect(formatProgramTypeLabel("credit_card", ja.types)).toBe(
      ja.types.creditCardTitle,
    );
    expect(formatProgramTypeLabel("membership", es.types)).toBe(
      es.types.membershipTitle,
    );
    expect(formatProgramTypeLabel("other", zhHans.types)).toBe(
      zhHans.types.defaultTitle,
    );
  });

  it("renders EntityShareButton and NewsProgramTagsBanner in Spanish", () => {
    const esPrograms = getProgramMessages("es");
    const pricing = computeProgramAdjustedPricing({
      basePrice: 100,
      shipping: 0,
      taxRatePercent: 8,
      matchingPrograms: [sampleProgram],
      joinedProgramIds: new Set(["prog-payboo"]),
    });

    render(
      <LocaleProvider initialLocale="es">
        <EntityShareButton title="Sony" path="/brand-detail/1" />
        <NewsProgramTagsBanner numericPrice={100} pricing={pricing} />
      </LocaleProvider>,
    );

    expect(screen.getByRole("button", { name: /Sony/ })).toHaveTextContent(
      "Compartir",
    );
    expect(
      screen.getByText(esPrograms.newsBanner.heading),
    ).toBeInTheDocument();
    expect(
      screen.getByText(esPrograms.newsBanner.programGuide),
    ).toBeInTheDocument();
  });

  it("renders BrandDetailPage, SiteDetailPage, and ItemDetailPage copy in Japanese", () => {
    const { rerender } = render(
      <LocaleProvider initialLocale="ja">
        <BrandDetailPage
          entityId="brand-1"
          entity={{ pkey: "brand-1", name: "Sony", url: "https://sony.com" }}
          families={[]}
          popularItems={[]}
          latestItems={[]}
          selectedFamilyId={null}
          selectedYear={null}
          familyItems={[]}
          experiences={null}
          countData={null}
          stats={null}
          latestRatedItems={[]}
          trendData={null}
          keywordNews={null}
          currentView="info"
          isPreview
          locale="ja"
        />
      </LocaleProvider>,
    );

    expect(screen.getByText("ブランド")).toBeInTheDocument();

    rerender(
      <LocaleProvider initialLocale="ja">
        <SiteDetailPage
          entityId="site-1"
          entity={{
            pkey: "site-1",
            name: "Costco",
            accepted_card_networks: ["visa"],
          }}
          stats={null}
          recentNews={[]}
          currentView="categories"
          currentNewsPage={1}
          newsList={null}
          experiences={null}
          countData={null}
          ratingRecords={[]}
          scoreGroup={null}
          analyticsExperiences={null}
          trendData={null}
          keywordNews={null}
          categories={[]}
          selectedCategory={null}
          selectedCategoryItems={[]}
          isPreview
          locale="ja"
        />
      </LocaleProvider>,
    );

    expect(screen.getByText("ストア")).toBeInTheDocument();

    rerender(
      <LocaleProvider initialLocale="ja">
        <ItemDetailPage
          entityId="item-1"
          entity={{ pkey: "item-1", name: "WH-1000XM5", description: "Headphones" }}
          analytics={null}
          recommendations={[]}
          experiences={null}
          newsList={null}
          currentView="overview"
          currentNewsPage={1}
          isPreview
          locale="ja"
        />
      </LocaleProvider>,
    );

    expect(screen.getByText("ブランド")).toBeInTheDocument();
  });
});
