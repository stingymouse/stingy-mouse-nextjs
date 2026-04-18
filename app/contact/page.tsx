import { LegacyStaticPageFrame } from "@/components/page/shared/legacy-static-page-frame";
import { PageIntro } from "@/components/page/shared/page-intro";

export default function ContactPage() {
  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Support"
        title="Contact Us"
        description="The existing contact page is mounted directly into the new app while we migrate the surrounding shell."
      />
      <LegacyStaticPageFrame src="/static-pages/contact.html" title="Contact Us" />
    </section>
  );
}
