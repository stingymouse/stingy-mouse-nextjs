import Link from "next/link";

import { EntityImage, EntityImagePlaceholder } from "@/components/page/shared/entity-image";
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
              ? "sm-btn-primary"
              : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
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
        <h2 className="text-lg font-semibold text-slate-900">Browse categories</h2>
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
                  ? "sm-btn-primary"
                  : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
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
        <h2 className="text-lg font-semibold text-slate-900">
          {selectedCategory ? resolveEntityTitle(selectedCategory, "Category") : "Choose a category"}
        </h2>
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
                    className="sm-card group overflow-hidden transition hover:-translate-y-1 hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)]"
                  >
                    <div className="flex aspect-[1.15/1] items-center justify-center bg-gradient-to-br from-[var(--sm-brand-100)] to-[var(--sm-brand-50)] p-6">
                      <EntityImage
                        src={image}
                        alt={title}
                        className="max-h-full max-w-full object-contain transition duration-500 group-hover:scale-105"
                        fallback={
                          <EntityImagePlaceholder className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--sm-link)]" />
                        }
                      />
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
