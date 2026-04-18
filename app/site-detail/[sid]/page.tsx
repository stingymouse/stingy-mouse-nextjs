import { EntityDetailPage } from "@/components/page/shared/entity-detail-page";
import { getEntityDetail } from "@/lib/stingy-mouse-api";

type Props = {
  params: Promise<{ sid: string }>;
};

export default async function SiteDetailPage({ params }: Props) {
  const { sid } = await params;
  const entity = await getEntityDetail("site", sid);

  return <EntityDetailPage kind="site" entityId={sid} entity={entity} />;
}
