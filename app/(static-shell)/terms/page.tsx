import { TermsPageClient } from "@/components/page/legal/terms-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function TermsPage() {
  return <TermsPageClient />;
}
