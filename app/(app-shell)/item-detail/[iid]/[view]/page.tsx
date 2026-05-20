import { renderItemDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ iid: string; view: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ItemDetailViewRoute({
  params,
  searchParams,
}: Props) {
  const { iid, view } = await params;
  const resolvedSearchParams = await searchParams;

  return renderItemDetailRoute(iid, view, resolvedSearchParams);
}
