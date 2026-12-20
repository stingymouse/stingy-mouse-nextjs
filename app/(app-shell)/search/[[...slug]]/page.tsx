import type { Metadata } from "next";

import { SearchPage } from "@/components/page/search/search-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacySearchSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import {
  getSearchBrandResults,
  getSearchCounts,
  getSearchItemResults,
  getSearchNewsResults,
  getSearchSiteResults,
} from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { keyword } = parseLegacySearchSegments(slug);
  const cleaned = (keyword || "").trim();

  if (cleaned) {
    return buildPageMetadata(
      `Search: ${cleaned}`,
      `Search deals, items, stores, and brands matching "${cleaned}" on StingyMouse.`,
    );
  }

  return buildPageMetadata(
    "Search",
    "Search deals, tracked items, stores, and brands across StingyMouse.",
  );
}

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : Number.NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export default async function SearchRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const resolvedSearchParams = await searchParams;
  const { keyword, tab } = parseLegacySearchSegments(slug);
  const requestedTab =
    tab === "news" || tab === "items" || tab === "sites" || tab === "brands" ? tab : "";
  const page = parsePositiveInt(readString(resolvedSearchParams.page), 1);
  const sort = readString(resolvedSearchParams.sort) === "created_at" ? "created_at" : "";
  const includeCrawled = readString(resolvedSearchParams.includeCrawled) === "1";
  const minimumLength = 3;

  const normalizedKeyword = (keyword || "").trim();
  const hasSearchableKeyword = normalizedKeyword.length >= minimumLength;

  const fetchTabResults = (targetTab: "news" | "items" | "sites" | "brands") =>
    Promise.all([
      targetTab === "news"
        ? getSearchNewsResults(normalizedKeyword, page, sort, includeCrawled)
        : Promise.resolve(null),
      targetTab === "items"
        ? getSearchItemResults(normalizedKeyword, page)
        : Promise.resolve(null),
      targetTab === "sites"
        ? getSearchSiteResults(normalizedKeyword, page)
        : Promise.resolve(null),
      targetTab === "brands"
        ? getSearchBrandResults(normalizedKeyword, page)
        : Promise.resolve(null),
    ]);

  let counts = { news: 0, items: 0, sites: 0, brands: 0 };
  let activeTab: "news" | "items" | "sites" | "brands" = requestedTab || "news";
  let newsResults = null;
  let itemResults = null;
  let siteResults = null;
  let brandResults = null;

  if (hasSearchableKeyword && requestedTab) {
    const [resolvedCounts, resolvedTabResults] = await Promise.all([
      getSearchCounts(normalizedKeyword, includeCrawled),
      fetchTabResults(requestedTab),
    ]);
    counts = resolvedCounts;
    [newsResults, itemResults, siteResults, brandResults] = resolvedTabResults;
  } else if (hasSearchableKeyword) {
    counts = await getSearchCounts(normalizedKeyword, includeCrawled);
    activeTab =
      counts.news > 0
        ? "news"
        : counts.items > 0
          ? "items"
          : counts.sites > 0
            ? "sites"
            : counts.brands > 0
              ? "brands"
              : "news";
    [newsResults, itemResults, siteResults, brandResults] =
      await fetchTabResults(activeTab);
  }

  return (
    <SearchPage
      keyword={normalizedKeyword}
      activeTab={activeTab}
      newsResults={newsResults}
      itemResults={itemResults}
      siteResults={siteResults}
      brandResults={brandResults}
      counts={counts}
      newsSort={sort}
      includeCrawled={includeCrawled}
      minimumLength={minimumLength}
      locale={locale}
    />
  );
}
