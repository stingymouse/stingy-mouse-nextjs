import { renderNewsDetailRoute } from "./route-content";

type Props = {
  params: Promise<{ nid: string }>;
};

export default async function NewsDetailRoute({ params }: Props) {
  const { nid } = await params;

  return renderNewsDetailRoute(nid, undefined);
}
