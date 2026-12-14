import type { Metadata } from "next";
import { WatchPageClient } from "@/components/page/static/watch-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Price Watch",
  description: "Track deal alerts, price drops, and item watchlists on StingyMouse.",
};

export default function WatchPage() {
  return <WatchPageClient />;
}
