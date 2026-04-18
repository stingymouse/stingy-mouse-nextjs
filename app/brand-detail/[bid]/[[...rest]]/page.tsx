import { EntityDetailPage } from "@/components/page/shared/entity-detail-page";
import { getEntityDetail } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ bid: string; rest?: string[] }>;
};

export default async function BrandDetailPage({ params }: Props) {
  const { bid } = await params;
  const entity = await getEntityDetail("brand", bid);

  return <EntityDetailPage kind="brand" entityId={bid} entity={entity} />;
}
