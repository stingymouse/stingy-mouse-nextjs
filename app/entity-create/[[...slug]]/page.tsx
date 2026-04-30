import { EntityCreatePageClient } from "@/components/page/entity-create/entity-create-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function EntityCreatePage({ params }: Props) {
  const { slug } = await params;
  const initialTab = slug?.[0] ?? "news";

  return <EntityCreatePageClient initialTab={initialTab} />;
}
