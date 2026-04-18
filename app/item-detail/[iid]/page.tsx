import { EntityDetailPage } from "@/components/page/shared/entity-detail-page";
import { getEntityDetail } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ iid: string }>;
};

export default async function ItemDetailPage({ params }: Props) {
  const { iid } = await params;
  const entity = await getEntityDetail("item", iid);

  return <EntityDetailPage kind="item" entityId={iid} entity={entity} />;
}
