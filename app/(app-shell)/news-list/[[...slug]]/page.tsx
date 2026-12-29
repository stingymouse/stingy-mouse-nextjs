import type { Metadata } from "next";

import { NewsListPage } from "@/components/page/news/news-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { buildPageMetadata } from "@/lib/metadata";
import { getNewsList, type NewsPostTypeFilter } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Deals & News",
  "Browse the latest community-curated deals, discounts, and price drops on StingyMouse.",
);

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ includeCrawled?: string; type?: string }>;
};

export default async function NewsListRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const query = await searchParams;
  const { page, sort } = parseLegacyListSegments(slug);
  const includeCrawled = query.includeCrawled === "1";
  const postType: NewsPostTypeFilter =
    query.type === "discussion" || query.type === "news" ? query.type : "all";
  const data = await getNewsList(
    page,
    sort || "created_at",
    includeCrawled,
    postType,
  );

  return (
    <NewsListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      includeCrawled={data.includeCrawled}
      postType={data.postType}
      locale={locale}
    />
  );
}
