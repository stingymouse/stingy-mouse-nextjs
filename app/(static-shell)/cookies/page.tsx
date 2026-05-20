import { CookiesPageClient } from "@/components/page/legal/cookies-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function CookiesPage() {
  return <CookiesPageClient />;
}
