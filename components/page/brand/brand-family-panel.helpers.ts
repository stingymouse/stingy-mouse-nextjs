import { EntityRecord, resolveEntityTitle } from "@/lib/stingy-mouse-api";

export function sortBrandFamilyItems(items: EntityRecord[]) {
  return [...items].sort((left, right) => {
    const leftYear =
      "year" in left && (typeof left.year === "number" || typeof left.year === "string")
        ? Number(left.year)
        : Number.NEGATIVE_INFINITY;
    const rightYear =
      "year" in right && (typeof right.year === "number" || typeof right.year === "string")
        ? Number(right.year)
        : Number.NEGATIVE_INFINITY;

    if (leftYear !== rightYear) {
      return rightYear - leftYear;
    }

    return resolveEntityTitle(left, "").localeCompare(resolveEntityTitle(right, ""));
  });
}

export function groupBrandFamilyItemsByYear(items: EntityRecord[]) {
  return items.reduce<Record<string, EntityRecord[]>>((acc, item) => {
    const year =
      "year" in item && (typeof item.year === "number" || typeof item.year === "string")
        ? String(item.year)
        : "Unknown";
    acc[year] = acc[year] ? [...acc[year], item] : [item];
    return acc;
  }, {});
}

export function sortBrandFamilyYears(itemsByYear: Record<string, EntityRecord[]>) {
  return Object.keys(itemsByYear).sort((left, right) => {
    if (left === "Unknown") {
      return 1;
    }

    if (right === "Unknown") {
      return -1;
    }

    return Number(right) - Number(left);
  });
}

export function resolveInitialBrandFamilyYear(
  selectedYear: string | null,
  itemsByYear: Record<string, EntityRecord[]>,
  years: string[],
) {
  return selectedYear && itemsByYear[selectedYear] ? selectedYear : (years[0] ?? null);
}
