import type { Metadata } from "next";

import { buildEntityMetadata } from "@/lib/metadata";
import { getEntityDetail } from "@/lib/stingy-mouse-api";
import { renderBrandDetailRoute } from "./route-content";

type Props = {
  params: Promise<{ bid: string; rest?: string[] }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { bid } = await params;
  const entity = await getEntityDetail("brand", bid, false);

  return buildEntityMetadata(entity, "Brand Detail", { prefix: "Brand" });
}

export default async function BrandDetailPage({ params }: Props) {
  const { bid, rest } = await params;

  return renderBrandDetailRoute(bid, rest);
}
