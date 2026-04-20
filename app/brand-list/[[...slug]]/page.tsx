import { BrandListPage } from "@/components/page/brand/brand-list-page";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { getEntityList } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function BrandListRoute({ params }: Props) {
  const { slug } = await params;
  const { page, sort } = parseLegacyListSegments(slug);
  const data = await getEntityList("brand", page, sort);

  return (
    <BrandListPage
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
    />
  );
}
