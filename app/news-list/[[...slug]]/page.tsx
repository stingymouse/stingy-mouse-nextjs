import { NewsListPage } from "@/components/page/news/news-list-page";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { getNewsList } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams: Promise<{ includeCrawled?: string }>;
};

export default async function NewsListRoute({ params, searchParams }: Props) {
  const locale = await getRequestLocale();
  const { slug } = await params;
  const query = await searchParams;
  const { page, sort } = parseLegacyListSegments(slug);
  const includeCrawled = query.includeCrawled === "1";
  const data = await getNewsList(page, sort || "created_at", includeCrawled);

  return (
    <NewsListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
      includeCrawled={data.includeCrawled}
      locale={locale}
    />
  );
}
