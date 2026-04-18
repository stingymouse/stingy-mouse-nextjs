import { EntityDetailPage } from "@/components/page/shared/entity-detail-page";
import { getEntityDetail } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ nid: string }>;
};

export default async function NewsDetailPage({ params }: Props) {
  const { nid } = await params;
  const entity = await getEntityDetail("news", nid);

  return <EntityDetailPage kind="news" entityId={nid} entity={entity} />;
}
