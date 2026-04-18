import { LegacyStaticPageFrame } from "@/components/page/shared/legacy-static-page-frame";
import { PageIntro } from "@/components/page/shared/page-intro";

export default function FaqPage() {
  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Support"
        title="Frequently Asked Questions"
        description="The FAQ is now available under Next.js while we continue replacing the remaining legacy routes."
      />
      <LegacyStaticPageFrame src="/static-pages/faq.html" title="FAQ" />
    </section>
  );
}
