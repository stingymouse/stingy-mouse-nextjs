import { PolicyHtml } from "@/components/page/shared/policy-html";
import { PolicyShell } from "@/components/page/shared/policy-shell";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getRequestLocale } from "@/i18n/get-request-locale";
import { loadStaticPolicyHtml } from "@/lib/policy-docs";

export default async function PrivacyPage() {
  const locale = await getRequestLocale();
  const messages = getAppMessages(locale).privacy;
  const html = await loadStaticPolicyHtml("PrivacyPolicy.0.1.html");

  return (
    <PolicyShell
      eyebrow={messages.eyebrow}
      title={messages.title}
      description={messages.description}
      updatedAt={messages.updatedAt}
    >
      <PolicyHtml html={html} />
    </PolicyShell>
  );
}
