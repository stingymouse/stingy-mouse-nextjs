"use client";

import {
  EntitySortSelect,
  type EntitySortOption,
} from "@/components/page/shared/entity-sort-select";

type BrandListControlsProps = {
  sortOptions: EntitySortOption[];
  groupLabel: string;
};

export function BrandListControls(props: BrandListControlsProps) {
  return <EntitySortSelect {...props} componentName="BrandListControls" />;
}
