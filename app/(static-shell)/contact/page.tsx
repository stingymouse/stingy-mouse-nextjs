import { ContactPageClient } from "@/components/page/static/contact-page-client";

export const dynamic = "force-static";
export const revalidate = false;

export default function ContactPage() {
  return <ContactPageClient />;
}
