import { renderSiteDetailRoute } from "./route-content";

type Props = {
  params: Promise<{ sid: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

export default async function SiteDetailRoute({ params, searchParams }: Props) {
  const { sid } = await params;
  const resolvedSearchParams = await searchParams;

  return renderSiteDetailRoute(sid, undefined, resolvedSearchParams);
}
