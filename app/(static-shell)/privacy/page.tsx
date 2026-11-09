import { PrivacyPageClient } from "@/components/page/legal/privacy-page-client";
import { loadStaticPolicyHtml } from "@/lib/policy-docs";

export const dynamic = "force-static";
export const revalidate = false;

export default async function PrivacyPage() {
  const [enHtml, zhHantHtml] = await Promise.all([
    loadStaticPolicyHtml("PrivacyPolicy.0.1.html", "en"),
    loadStaticPolicyHtml("PrivacyPolicy.0.1.html", "zh-Hant"),
  ]);

  return (
    <PrivacyPageClient
      html={enHtml}
      htmlByLocale={{ en: enHtml, "zh-Hant": zhHantHtml }}
    />
  );
}
