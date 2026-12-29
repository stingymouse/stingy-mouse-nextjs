import type { Metadata } from "next";

import {
  HomePageClient,
  type HomeViewMode,
} from "@/components/page/home/home-page-client";
import { getHomeMacroSnapshot } from "@/lib/macro-data";
import { buildPageMetadata } from "@/lib/metadata";
import { getHomeDashboardData } from "@/lib/stingy-mouse-api";

export const metadata: Metadata = buildPageMetadata(
  "Home",
  "Live deal activity, trending items, top stores and brands, BLS inflation & retail prices, and global USD purchasing power on StingyMouse.",
);

type HomeSearchParams = {
  view?: string;
  section?: string;
  tab?: string;
  item?: string;
};

type HomePageProps = {
  searchParams?: Promise<HomeSearchParams>;
};

export default async function HomePage({ searchParams }: HomePageProps = {}) {
  const [dashboardData, macro, query] = await Promise.all([
    getHomeDashboardData(),
    getHomeMacroSnapshot(),
    searchParams ?? Promise.resolve<HomeSearchParams>({}),
  ]);

  const initialView: HomeViewMode =
    query.view === "public" ? "public" : "personal";

  return (
    <section>
      <HomePageClient
        data={dashboardData}
        macro={macro}
        initialView={initialView}
        initialSection={typeof query.section === "string" ? query.section : null}
        initialTab={typeof query.tab === "string" ? query.tab : null}
        initialWatchItemId={typeof query.item === "string" ? query.item : null}
      />
    </section>
  );
}
