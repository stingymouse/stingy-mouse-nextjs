import type { Metadata } from "next";

import { isSafeEntityParam } from "@/lib/entity-param";
import { buildEntityMetadata } from "@/lib/metadata";
import { getEntityDetail } from "@/lib/stingy-mouse-api";
import { renderSiteDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ sid: string; view: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { sid } = await params;
  const entity = isSafeEntityParam(sid) ? await getEntityDetail("site", sid, false) : null;

  return buildEntityMetadata(entity, "Store Detail", { prefix: "Store" });
}

export default async function SiteDetailViewRoute({
  params,
  searchParams,
}: Props) {
  const { sid, view } = await params;
  const resolvedSearchParams = await searchParams;

  return renderSiteDetailRoute(sid, view, resolvedSearchParams);
}
