import type { Metadata } from "next";
import { CookiesPageClient } from "@/components/page/legal/cookies-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Cookies Policy",
  description: "How StingyMouse uses cookies for preferences, localization, and sessions.",
};

export default function CookiesPage() {
  return <CookiesPageClient />;
}
