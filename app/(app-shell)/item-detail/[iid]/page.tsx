import { renderItemDetailRoute } from "./route-content";

type Props = {
  params: Promise<{ iid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function ItemDetailRoute({ params, searchParams }: Props) {
  const { iid } = await params;
  const resolvedSearchParams = await searchParams;

  return renderItemDetailRoute(iid, undefined, resolvedSearchParams);
}
