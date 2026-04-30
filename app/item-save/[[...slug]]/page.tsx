import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function ItemSavePage({ params }: Props) {
  const { slug } = await params;
  const initialType = slug?.[0] ?? "item";
  const initialId = slug?.[1] ?? null;

  return <ItemSavePageClient initialType={initialType} initialId={initialId} />;
}
