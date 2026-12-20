import type { Metadata } from "next";

import {
  MIN_SEARCH_LENGTH,
  type SearchTab,
} from "@/components/page/search/search-helpers";
import { SearchPage } from "@/components/page/search/search-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacySearchSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import {
  getSearchBrandResults,
  getSearchCounts,
  getSearchEventResults,
  getSearchItemResults,
  getSearchNewsResults,
  getSearchSiteResults,
  type SearchCountsBundle,
  type SearchResultsBundle,
} from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

const ALL_TAB_LIMIT_PER_TYPE = 10;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { keyword } = parseLegacySearchSegments(slug);
  const cleaned = (keyword || "").trim();

  if (cleaned) {
    return buildPageMetadata(
      `Search: ${cleaned}`,
      `Search deals, items, stores, brands, and events matching "${cleaned}" on StingyMouse.`,
    );
  }

  return buildPageMetadata(
    "Search",
    "Search deals, tracked items, stores, brands, and events across StingyMouse.",
  );
}

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function parseSearchTab(tab: string): SearchTab | "" {
  if (
    tab === "all" ||
    tab === "news" ||
    tab === "items" ||
    tab === "sites" ||
    tab === "brands" ||
    tab === "events"
  ) {
    return tab;
  }

  return "";
}

export default async function SearchRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const { keyword, tab } = parseLegacySearchSegments(slug);
  const requestedTab = parseSearchTab(tab);
  const activeTab: SearchTab = requestedTab || "all";
  const page = parsePositiveInt(readString(resolvedSearchParams.page), 1);
  const sort = readString(resolvedSearchParams.sort) === "created_at" ? "created_at" : "";
  const includeCrawled = readString(resolvedSearchParams.includeCrawled) === "1";

  const normalizedKeyword = (keyword || "").trim();
  const hasSearchableKeyword = normalizedKeyword.length >= MIN_SEARCH_LENGTH;

  let counts: SearchCountsBundle = {
    news: 0,
    items: 0,
    sites: 0,
    brands: 0,
    events: 0,
  };
  let newsResults: SearchResultsBundle | null = null;
  let itemResults: SearchResultsBundle | null = null;
  let siteResults: SearchResultsBundle | null = null;
  let brandResults: SearchResultsBundle | null = null;
  let eventResults: SearchResultsBundle | null = null;

  if (hasSearchableKeyword) {
    if (activeTab === "all") {
      const [
        resolvedCounts,
        resolvedNews,
        resolvedItems,
        resolvedSites,
        resolvedBrands,
        resolvedEvents,
      ] = await Promise.all([
        getSearchCounts(normalizedKeyword, includeCrawled),
        getSearchNewsResults(
          normalizedKeyword,
          1,
          sort,
          includeCrawled,
          ALL_TAB_LIMIT_PER_TYPE,
        ),
        getSearchItemResults(normalizedKeyword, 1, ALL_TAB_LIMIT_PER_TYPE),
        getSearchSiteResults(normalizedKeyword, 1, ALL_TAB_LIMIT_PER_TYPE),
        getSearchBrandResults(normalizedKeyword, 1, ALL_TAB_LIMIT_PER_TYPE),
        getSearchEventResults(normalizedKeyword, 1, ALL_TAB_LIMIT_PER_TYPE),
      ]);
      counts = resolvedCounts;
      newsResults = resolvedNews;
      itemResults = resolvedItems;
      siteResults = resolvedSites;
      brandResults = resolvedBrands;
      eventResults = resolvedEvents;
    } else {
      const [
        resolvedCounts,
        resolvedNews,
        resolvedItems,
        resolvedSites,
        resolvedBrands,
        resolvedEvents,
      ] = await Promise.all([
        getSearchCounts(normalizedKeyword, includeCrawled),
        activeTab === "news"
          ? getSearchNewsResults(normalizedKeyword, page, sort, includeCrawled)
          : Promise.resolve(null),
        activeTab === "items"
          ? getSearchItemResults(normalizedKeyword, page)
          : Promise.resolve(null),
        activeTab === "sites"
          ? getSearchSiteResults(normalizedKeyword, page)
          : Promise.resolve(null),
        activeTab === "brands"
          ? getSearchBrandResults(normalizedKeyword, page)
          : Promise.resolve(null),
        activeTab === "events"
          ? getSearchEventResults(normalizedKeyword, page)
          : Promise.resolve(null),
      ]);
      counts = resolvedCounts;
      newsResults = resolvedNews;
      itemResults = resolvedItems;
      siteResults = resolvedSites;
      brandResults = resolvedBrands;
      eventResults = resolvedEvents;
    }
  }

  return (
    <SearchPage
      keyword={normalizedKeyword}
      activeTab={activeTab}
      newsResults={newsResults}
      itemResults={itemResults}
      siteResults={siteResults}
      brandResults={brandResults}
      eventResults={eventResults}
      counts={counts}
      newsSort={sort}
      includeCrawled={includeCrawled}
      minimumLength={MIN_SEARCH_LENGTH}
      locale={locale}
    />
  );
}
