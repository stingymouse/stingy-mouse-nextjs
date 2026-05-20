import { FaqPageClient } from "@/components/page/static/faq-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function FaqPage() {
  return <FaqPageClient />;
}
