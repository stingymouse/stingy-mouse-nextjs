import { LegacyStaticPageFrame } from "@/components/page/shared/legacy-static-page-frame";
import { PageIntro } from "@/components/page/shared/page-intro";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";

export default async function ContactPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).staticPages.contact;

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={messages.title}
        description={messages.description}
      />
      <LegacyStaticPageFrame src="/static-pages/contact.html" title={messages.frameTitle} />
    </section>
  );
}
