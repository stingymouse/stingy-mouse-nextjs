import type { Metadata } from "next";

import { SiteListPage } from "@/components/page/site/site-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import { getEntityList } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Stores & Sites",
  "Compare retailers, store ratings, and active deal frequency on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SiteListRoute({ params }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const { page, sort } = parseLegacyListSegments(slug);
  const data = await getEntityList("site", page, sort);

  return (
    <SiteListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      locale={locale}
    />
  );
}
