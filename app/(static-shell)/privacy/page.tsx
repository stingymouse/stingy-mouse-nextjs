import { PrivacyPageClient } from "@/components/page/legal/privacy-page-client";
import { loadStaticPolicyHtml } from "@/lib/policy-docs";

export const dynamic = "force-static";
export const revalidate = false;

export default async function PrivacyPage() {
  const html = await loadStaticPolicyHtml("PrivacyPolicy.0.1.html");

  return <PrivacyPageClient html={html} />;
}
