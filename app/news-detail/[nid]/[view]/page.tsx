import { renderNewsDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ nid: string; view: string }>;
};

export default async function NewsDetailViewRoute({ params }: Props) {
  const { nid, view } = await params;

  return renderNewsDetailRoute(nid, view);
}
