import { SearchPage } from "@/components/page/search/search-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacySearchSegments } from "@/lib/legacy-route";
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

function readString(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function parsePositiveInt(value: string | undefined, fallback = 1) {
  const parsed = value ? Number.parseInt(value, 10) : NaN;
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

  const normalizedKeyword = decodeURIComponent(keyword || "");
  const counts =
    normalizedKeyword.length >= minimumLength
      ? await getSearchCounts(normalizedKeyword, includeCrawled)
      : { news: 0, items: 0, sites: 0, brands: 0 };

  const activeTab =
    requestedTab ||
    (counts.news > 0
      ? "news"
      : counts.items > 0
        ? "items"
        : counts.sites > 0
          ? "sites"
          : counts.brands > 0
            ? "brands"
            : "news");

  const [newsResults, itemResults, siteResults, brandResults] =
    normalizedKeyword.length >= minimumLength
      ? await Promise.all([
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
        ])
      : [null, null, null, null];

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
