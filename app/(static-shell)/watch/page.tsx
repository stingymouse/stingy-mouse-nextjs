import { WatchPageClient } from "@/components/page/static/watch-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function WatchPage() {
  return <WatchPageClient />;
}
