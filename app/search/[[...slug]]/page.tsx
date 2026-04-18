import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import { parseLegacySearchSegments } from "@/lib/legacy-route";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function SearchPage({ params }: Props) {
  const { slug } = await params;
  const { keyword, tab } = parseLegacySearchSegments(slug);

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Search"
        title={keyword ? `Results for "${keyword}"` : "Search StingyMouse"}
        description="The search route shape from the legacy app is preserved. The page shell is ready for the tabbed search results UI to move over next."
      />
      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <p className="text-sm leading-7 text-slate-600">
          {keyword
            ? `Captured legacy route params: keyword="${keyword}"${tab ? `, tab="${tab}"` : ""}.`
            : "Use the search field in the header to generate the same legacy route shape the old React app expected."}
        </p>
        <Link
          href="/news-list"
          className="mt-6 inline-flex rounded-full bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
        >
          Browse migrated content
        </Link>
      </div>
    </section>
  );
}
