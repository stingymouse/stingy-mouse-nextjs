import type { Metadata } from "next";

import { isSafeEntityParam } from "@/lib/entity-param";
import { buildEntityMetadata } from "@/lib/metadata";
import { getNewsDetail } from "@/lib/stingy-mouse-api";
import { renderNewsDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ nid: string; view: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { nid } = await params;
  const entity = isSafeEntityParam(nid) ? await getNewsDetail(nid, false) : null;
  const price = typeof entity?.price === "number" ? entity.price : null;

  return buildEntityMetadata(entity, "Deal Detail", { prefix: "Deal", price });
}

export default async function NewsDetailViewRoute({ params }: Props) {
  const { nid, view } = await params;

  return renderNewsDetailRoute(nid, view);
}
