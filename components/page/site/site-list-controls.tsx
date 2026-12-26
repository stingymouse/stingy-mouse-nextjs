"use client";

import {
  EntitySortSelect,
  type EntitySortOption,
} from "@/components/page/shared/entity-sort-select";

type SiteListControlsProps = {
  sortOptions: EntitySortOption[];
  groupLabel: string;
};

export function SiteListControls(props: SiteListControlsProps) {
  return <EntitySortSelect {...props} componentName="SiteListControls" />;
}
