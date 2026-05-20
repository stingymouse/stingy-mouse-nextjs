import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
};

export default async function NewsSavePage({ params }: Props) {
  const { slug } = await params;
  const initialType = slug?.[0] ?? "news";
  const initialId = slug?.[1] ?? null;

  return <NewsSavePageClient initialType={initialType} initialId={initialId} />;
}
