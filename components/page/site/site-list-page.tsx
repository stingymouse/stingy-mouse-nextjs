import {
  EntityCatalogListPage,
  type EntityCatalogListPageProps,
} from "@/components/page/shared/entity-catalog-list-page";

export function SiteListPage(
  props: Omit<EntityCatalogListPageProps, "kind">,
) {
  return <EntityCatalogListPage {...props} kind="site" />;
}
