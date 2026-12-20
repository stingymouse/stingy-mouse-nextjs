import type { Metadata } from "next";

import { isSafeEntityParam } from "@/lib/entity-param";
import { buildEntityMetadata } from "@/lib/metadata";
import { getEntityDetail } from "@/lib/stingy-mouse-api";
import { renderItemDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ iid: string; view: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { iid } = await params;
  const entity = isSafeEntityParam(iid) ? await getEntityDetail("item", iid, false) : null;

  return buildEntityMetadata(entity, "Item Detail", { prefix: "Item" });
}

export default async function ItemDetailViewRoute({
  params,
  searchParams,
}: Props) {
  const { iid, view } = await params;
  const resolvedSearchParams = await searchParams;

  return renderItemDetailRoute(iid, view, resolvedSearchParams);
}
