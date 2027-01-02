import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BrandAnalyticsSection } from "@/components/page/brand/brand-analytics-section";
import { BrandDetailPage } from "@/components/page/brand/brand-detail-page";
import {
  buildEventTypeBreakdown,
  formatEventCountdown,
  formatEventDuration,
  formatEventScheduleRange,
} from "@/components/page/event/event-list-page.helpers";
import { ItemAnalyticsSection } from "@/components/page/item/item-analytics-section";
import { ItemDetailPage } from "@/components/page/item/item-detail-page";
import { NewsProgramTagsBanner } from "@/components/page/news/news-program-pricing";
import { buildEntityDiscussionCopy } from "@/components/page/shared/entity-discussion-panel-factory";
import { EntityShareButton } from "@/components/page/shared/entity-share-button";
import {
  SaveEditorPreviewBanner,
  SaveEditorSteps,
  SaveEditorTypeBadge,
} from "@/components/page/shared/save-editor-chrome";
import { SiteAnalyticsSection } from "@/components/page/site/site-analytics-section";
import { SiteDetailPage } from "@/components/page/site/site-detail-page";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getAppMessages, resolveEntitySortLabel } from "@/i18n/get-app-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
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

  it("renders Brand/Site/Item analytics and SaveEditor chrome in Chinese and Spanish", () => {
    const zhHansEntity = getEntityDetailMessages("zh-Hans");
    const zhHantAdmin = getAdminMessages("zh-Hant");
    const esEntity = getEntityDetailMessages("es");

    const { rerender } = render(
      <LocaleProvider key="zh-Hans" initialLocale="zh-Hans">
        <BrandAnalyticsSection
          title="Sony"
          stats={null}
          countData={{ count: 42 }}
          latestRatedItems={[]}
        />
        <ItemAnalyticsSection
          entity={{ pkey: "item-1", name: "WH-1000XM5" }}
          analytics={{ itemStats: null, brandStats: null, pricingRecords: [] }}
        />
      </LocaleProvider>,
    );

    expect(
      screen.getByText(zhHansEntity.brandAnalytics.eyebrow),
    ).toBeInTheDocument();
    expect(
      screen.getByText(zhHansEntity.brandAnalytics.kpiBrandRating),
    ).toBeInTheDocument();
    expect(
      screen.getByText(zhHansEntity.itemAnalytics.kpiAvgPrice),
    ).toBeInTheDocument();

    rerender(
      <LocaleProvider key="es" initialLocale="es">
        <SiteAnalyticsSection
          title="Costco"
          stats={null}
          countData={{ count: 100 }}
          ratingRecords={[]}
          scoreGroup={null}
          analyticsExperiences={null}
        />
      </LocaleProvider>,
    );

    expect(
      screen.getByText(esEntity.siteAnalytics.eyebrow),
    ).toBeInTheDocument();
    expect(
      screen.getByText(esEntity.siteAnalytics.kpiStoreRating),
    ).toBeInTheDocument();

    rerender(
      <LocaleProvider key="zh-Hant" initialLocale="zh-Hant">
        <SaveEditorTypeBadge entityType="news" />
        <SaveEditorSteps currentStep={0} entityType="news" />
        <SaveEditorPreviewBanner />
      </LocaleProvider>,
    );

    expect(
      screen.getByText(zhHantAdmin.saveEditor.types.news.label),
    ).toBeInTheDocument();
    expect(
      screen.getByText(zhHantAdmin.saveEditor.previewTitle),
    ).toBeInTheDocument();
  });

  it("localizes event helpers and entity discussion copy across locales", () => {
    const jaEvents = getAppMessages("ja").eventsPage;
    const sampleEvent = {
      pkey: "ev-1",
      name: "Summer Sale",
      event_type: "sale",
      allday: true,
      start_time: "2026-07-04T00:00:00Z",
      end_time: "2026-07-04T23:59:59Z",
    };

    expect(formatEventDuration(sampleEvent, "ja")).toBe(jaEvents.allDay);
    expect(
      formatEventCountdown(sampleEvent, Date.parse("2026-07-03T12:00:00Z"), "ja"),
    ).not.toContain("Starts in");
    expect(formatEventScheduleRange(sampleEvent, "ja")).toContain(jaEvents.allDay);
    expect(buildEventTypeBreakdown([sampleEvent], "ja").counts[0]?.label).toBe(
      jaEvents.types.sale,
    );

    const esDiscussion = buildEntityDiscussionCopy("brand", "es");
    expect(esDiscussion.communityTags).toBe(
      getEntityDetailMessages("es").discussionPanel.communityTags,
    );
    expect(esDiscussion.noTags).toContain(
      getEntityDetailMessages("es").discussionPanel.entityLabels.brand,
    );
  });

  it("localizes list sort option labels across non-English locales", () => {
    for (const locale of ["es", "ja", "zh-Hans", "zh-Hant"] as const) {
      const { filterSort } = getAppMessages(locale);
      expect(
        resolveEntitySortLabel("news", "popular", filterSort, "Most Popular"),
      ).toBe(filterSort.mostPopular);
      expect(
        resolveEntitySortLabel("news", "popular", filterSort, "Most Popular"),
      ).not.toBe("Most Popular");
      expect(
        resolveEntitySortLabel("news", "created_at", filterSort, "Newest First"),
      ).toBe(filterSort.newestFirst);
      expect(
        resolveEntitySortLabel("item", "asc", filterSort, "Name Ascending"),
      ).toBe(filterSort.nameAsc);
      expect(
        resolveEntitySortLabel("site", "asc", filterSort, "Site Name"),
      ).toBe(filterSort.siteName);
    }
  });
});
