import { EntityCreatePageClient } from "@/components/page/entity-create/entity-create-page-client";

type Props = {
  params: Promise<{ slug?: string[] }>;
  searchParams?: Promise<{ edit?: string | string[] }>;
};

export default async function EntityCreatePage({ params, searchParams }: Props) {
  const { slug } = await params;
  const resolvedSearch = searchParams ? await searchParams : undefined;
  const rawEdit = Array.isArray(resolvedSearch?.edit)
    ? resolvedSearch.edit[0]
    : resolvedSearch?.edit;
  const initialType = slug?.[0] ?? null;

  return (
    <EntityCreatePageClient
      initialType={initialType}
      initialProgramEditId={rawEdit ?? null}
    />
  );
}
