/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { EntityRecord, resolveEntityId, resolveEntityImage, resolveEntityTitle } from "@/lib/stingy-mouse-api";
import {
  buildAllCategoriesHref,
  buildCategoryHref,
  buildCategoryTree,
} from "./site-category-section.helpers";

type SiteCategorySectionProps = {
  entityId: string;
  categories: EntityRecord[];
  selectedCategory: EntityRecord | null;
  selectedItems: EntityRecord[];
};

function renderCategoryLinks(
  entityId: string,
  nodes: Array<EntityRecord & { children: EntityRecord[] }>,
  selectedId: string | null,
  depth = 0,
) {
  return nodes.map((node) => {
    const id = resolveEntityId(node);
    const active = selectedId === id;

    return (
      <div key={id} className="space-y-3">
        <Link
          href={buildCategoryHref(entityId, id)}
          className={[
            "block border px-4 py-3 text-sm font-medium transition",
            depth > 0 ? "ml-4" : "",
            active
              ? "border-[#00b3b3] bg-[#00b3b3] text-white"
              : "border-slate-200 bg-white text-slate-700 hover:border-[#9adede] hover:text-slate-900",
          ].join(" ")}
        >
          {resolveEntityTitle(node, "Category")}
        </Link>
        {node.children.length ? renderCategoryLinks(entityId, node.children as Array<EntityRecord & { children: EntityRecord[] }>, selectedId, depth + 1) : null}
      </div>
    );
  });
}

export function SiteCategorySection({
  entityId,
  categories,
  selectedCategory,
  selectedItems,
}: SiteCategorySectionProps) {
  const tree = buildCategoryTree(categories);
  const selectedId = selectedCategory ? resolveEntityId(selectedCategory) : null;

  return (
    <div className="grid gap-6 xl:grid-cols-[0.95fr_1.05fr]">
      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h3 className="text-lg font-semibold text-slate-900">Browse categories</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The old site detail page had a searchable category explorer. This version
          restores the hierarchy as routeable category selections.
        </p>

        {tree.length ? (
          <div className="mt-5 space-y-3">
            <Link
              href={buildAllCategoriesHref(entityId)}
              className={[
                "block border px-4 py-3 text-sm font-medium transition",
                !selectedId
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              All categories
            </Link>
            {renderCategoryLinks(entityId, tree, selectedId)}
          </div>
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
            No categories are available for this site yet.
          </div>
        )}
      </div>

      <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-5 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
        <h3 className="text-lg font-semibold text-slate-900">
          {selectedCategory ? resolveEntityTitle(selectedCategory, "Category") : "Choose a category"}
        </h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          {selectedCategory
            ? "Items linked to the selected site category."
            : "Select a category on the left to see the linked items here."}
        </p>

        {selectedCategory ? (
          selectedItems.length ? (
            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              {selectedItems.map((item, index) => {
                const id = resolveEntityId(item, `item-${index + 1}`);
                const title = resolveEntityTitle(item, `Item ${index + 1}`);
                const image = resolveEntityImage(item);

                return (
                  <Link
                    key={id}
                    href={`/item-detail/${encodeURIComponent(id)}`}
                    className="group overflow-hidden border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
                  >
                    <div className="flex aspect-[1.15/1] items-center justify-center bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)] p-6">
                      {image ? (
                        <img
                          src={image}
                          alt={title}
                          className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="text-center">
                          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#007c83]">
                            Item
                          </p>
                          <p className="mt-3 text-lg font-semibold text-slate-900">{title}</p>
                        </div>
                      )}
                    </div>

                    <div className="p-5">
                      <h4 className="text-base font-semibold text-slate-900">{title}</h4>
                    </div>
                  </Link>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No published items are linked to this category yet.
            </div>
          )
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
            Pick a category to inspect the linked products.
          </div>
        )}
      </div>
    </div>
  );
}
