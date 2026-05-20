import { RequestPageClient } from "@/components/page/request/request-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function RequestPage({ params }: Props) {
  const { slug } = await params;
  const initialType = slug?.[0] ?? "others";

  return <RequestPageClient initialType={initialType} />;
}
