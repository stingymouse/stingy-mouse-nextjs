import type { Metadata } from "next";
import { ContactPageClient } from "@/components/page/static/contact-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with the StingyMouse team for support, partnerships, or catalog questions.",
};

export default function ContactPage() {
  return <ContactPageClient />;
}
