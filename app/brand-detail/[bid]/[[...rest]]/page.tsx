import { renderBrandDetailRoute } from "./route-content";

type Props = {
  params: Promise<{ bid: string; rest?: string[] }>;
};

export default async function BrandDetailPage({ params }: Props) {
  const { bid, rest } = await params;

  return renderBrandDetailRoute(bid, rest);
}
