import { ValuationPageClient } from "@/components/page/static/valuation-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function ValuationPage() {
  return <ValuationPageClient />;
}
