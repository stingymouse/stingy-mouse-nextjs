import { ListingPage } from "@/components/page/shared/listing-page";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { getEntityList } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function BrandListPage({ params }: Props) {
  const { slug } = await params;
  const { page, sort } = parseLegacyListSegments(slug);
  const data = await getEntityList("brand", page, sort);

  return (
    <ListingPage
      kind="brand"
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
    />
  );
}
