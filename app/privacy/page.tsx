import { PolicyHtml } from "@/components/page/shared/policy-html";
import { PolicyShell } from "@/components/page/shared/policy-shell";
import { loadStaticPolicyHtml } from "@/lib/policy-docs";

export default async function PrivacyPage() {
  const html = await loadStaticPolicyHtml("PrivacyPolicy.0.1.html");

  return (
    <PolicyShell
      eyebrow="Policy"
      title="Privacy Policy"
      description="A native, readable version of the privacy document for StingyMouse. This replaces the old embedded static page with a layout that is easier to scan on both desktop and mobile."
      updatedAt="June 17, 2021"
    >
      <PolicyHtml html={html} />
    </PolicyShell>
  );
}
