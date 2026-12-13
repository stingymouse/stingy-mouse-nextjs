import type { Metadata } from "next";

import { BrandListPage } from "@/components/page/brand/brand-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import { getEntityList } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Brands",
  "Discover tracked brands, product families, and community ratings on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function BrandListRoute({ params }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const { page, sort } = parseLegacyListSegments(slug);
  const data = await getEntityList("brand", page, sort);

  return (
    <BrandListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      locale={locale}
    />
  );
}
