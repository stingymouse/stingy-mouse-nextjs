import type { Metadata } from "next";

import { BrandListPage } from "@/components/page/brand/brand-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import {
  entityListConfig,
  getEntityList,
  getSearchBrandResults,
} from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Brands",
  "Discover tracked brands, product families, and community ratings on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams?: Promise<{ q?: string }>;
};

export default async function BrandListRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const query = searchParams ? await searchParams : {};
  const { page, sort } = parseLegacyListSegments(slug);
  const keyword =
    typeof query.q === "string" && query.q.trim() ? query.q.trim() : null;
  const config = entityListConfig.brand;
  const normalizedSort = config.sortOptions.some(
    (option) => option.value === sort,
  )
    ? sort
    : config.defaultSort;

  const data = keyword
    ? {
        ...(await getSearchBrandResults(
          keyword,
          page,
          config.pageSize,
          normalizedSort,
        )),
        sort: normalizedSort,
      }
    : await getEntityList("brand", page, sort);

  return (
    <BrandListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      locale={locale}
      currentQuery={keyword}
    />
  );
}
