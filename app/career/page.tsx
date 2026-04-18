import { LegacyStaticPageFrame } from "@/components/page/shared/legacy-static-page-frame";
import { PageIntro } from "@/components/page/shared/page-intro";

export default function CareerPage() {
  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Company"
        title="Careers"
        description="The existing career content is available here while we decide whether to keep the static page or rebuild it as native Next.js content."
      />
      <LegacyStaticPageFrame src="/static-pages/career.html" title="Careers" />
    </section>
  );
}
