import { renderSiteDetailRoute } from "../route-content";

type Props = {
  params: Promise<{ sid: string; view: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SiteDetailViewRoute({
  params,
  searchParams,
}: Props) {
  const { sid, view } = await params;
  const resolvedSearchParams = await searchParams;

  return renderSiteDetailRoute(sid, view, resolvedSearchParams);
}
