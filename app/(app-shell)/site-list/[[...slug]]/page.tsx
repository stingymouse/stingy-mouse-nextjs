import type { Metadata } from "next";

import { SiteListPage } from "@/components/page/site/site-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import {
  entityListConfig,
  getEntityList,
  getSearchSiteResults,
} from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Stores & Sites",
  "Compare retailers, store ratings, and active deal frequency on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams?: Promise<{ q?: string }>;
};

export default async function SiteListRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const { page, sort } = parseLegacyListSegments(slug);
  const keyword =
    typeof query.q === "string" && query.q.trim() ? query.q.trim() : null;
  const config = entityListConfig.site;
  const normalizedSort = config.sortOptions.some(
    (option) => option.value === sort,
  )
    ? sort
    : config.defaultSort;

  const data = keyword
    ? {
        ...(await getSearchSiteResults(
          keyword,
          page,
          config.pageSize,
          normalizedSort,
        )),
        sort: normalizedSort,
      }
    : await getEntityList("site", page, sort);

  return (
    <SiteListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      locale={locale}
      currentQuery={keyword}
    />
  );
}
