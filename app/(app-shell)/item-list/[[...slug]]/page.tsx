import type { Metadata } from "next";

import { ItemListPage as ItemListView } from "@/components/page/item/item-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import { getItemList } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Items",
  "Explore tracked products, community ratings, and historical price benchmarks on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ brandId?: string; brandName?: string }>;
};

export default async function ItemListRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const query = await searchParams;
  const { page, sort } = parseLegacyListSegments(slug);
  const brandId =
    typeof query.brandId === "string" && query.brandId.trim()
      ? query.brandId
      : undefined;
  const brandName =
    typeof query.brandName === "string" && query.brandName.trim()
      ? query.brandName
      : null;
  const data = await getItemList(page, sort, brandId);

  return (
    <ItemListView
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      locale={locale}
      selectedBrandId={brandId ?? null}
      selectedBrandName={brandName}
    />
  );
}
