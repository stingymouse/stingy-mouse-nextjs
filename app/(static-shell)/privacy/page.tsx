import { PrivacyPageClient } from "@/components/page/legal/privacy-page-client";
import { loadStaticPolicyHtml } from "@/lib/policy-docs";
import { getRequestLocale } from "@/i18n/get-request-locale";

export const dynamic = "force-static";
export const revalidate = false;

export default async function PrivacyPage() {
  const locale = await getRequestLocale();
  const html = await loadStaticPolicyHtml("PrivacyPolicy.0.1.html", locale);

  return <PrivacyPageClient html={html} />;
}
