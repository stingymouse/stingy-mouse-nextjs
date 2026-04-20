import { ItemListPage as ItemListView } from "@/components/page/item/item-list-page";
import { parseLegacyListSegments } from "@/lib/legacy-route";
import { getEntityList } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function ItemListRoute({ params }: Props) {
  const { slug } = await params;
  const { page, sort } = parseLegacyListSegments(slug);
  const data = await getEntityList("item", page, sort);

  return (
    <ItemListView
      items={data.items}
      page={page}
      sort={data.sort}
      totalCount={data.totalCount}
    />
  );
}
