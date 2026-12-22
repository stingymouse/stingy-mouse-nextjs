import { EntityCreatePageClient } from "@/components/page/entity-create/entity-create-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function EntityCreatePage({ params }: Props) {
  const { slug } = await params;
  const initialType = slug?.[0] ?? null;

  return <EntityCreatePageClient initialType={initialType} />;
}
