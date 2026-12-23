import Link from "next/link";

import { EmptyStateCard } from "@/components/page/shared/empty-state-card";
import { formatPrice, readNumber } from "@/components/page/shared/entity-detail-format";
import {
  resolveEntityId,
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

function RelatedEntityLink({
  entity,
  route,
}: {
  entity: EntityRecord | null;
  route: "item-detail" | "site-detail";
}) {
  const name = entity ? resolveEntityTitle(entity, "") : "";
  const id = entity ? resolveEntityId(entity, "") : "";

  return name && id ? (
    <Link
      href={`/${route}/${encodeURIComponent(id)}`}
      prefetch={false}
      className="text-[var(--sm-link)] hover:underline"
    >
      {name}
    </Link>
  ) : name || "—";
}

export function BrandNewsPanel({ items }: { items: EntityRecord[] }) {
  if (items.length === 0) {
    return <EmptyStateCard>No recent news is available for this brand.</EmptyStateCard>;
  }

  return (
    <div
      aria-label="Recent brand news listings"
      role="region"
      tabIndex={0}
      className="min-w-0 overflow-x-auto rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)]"
    >
      <table aria-label="Related News" className="w-full min-w-96 border-collapse text-left text-sm">
        <thead className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-xs text-[var(--sm-text-secondary)]">
          <tr>
            <th scope="col" className="px-2.5 py-2.5 font-semibold sm:px-4">Title</th>
            <th scope="col" className="w-[27%] px-2 py-2.5 font-semibold sm:px-4">Item</th>
            <th scope="col" className="w-[18%] px-2 py-2.5 font-semibold sm:px-4">Seller</th>
            <th scope="col" className="w-px px-2.5 py-2.5 text-right font-semibold sm:px-4">Price</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--sm-border-subtle)]">
          {items.map((news, index) => {
            const newsId = resolveEntityId(news, "");
            const title = resolveEntityTitle(news, "News");
            const price = readNumber(typeof news.price === "string" ? news.price.trim() || null : news.price);

            return (
              <tr key={newsId || `news-${index + 1}`} className="hover:bg-[var(--sm-surface-subtle)]/60">
                <td className="px-2.5 py-3 align-top font-medium wrap-anywhere sm:px-4">
                  {newsId ? (
                    <Link
                      href={`/news-detail/${encodeURIComponent(newsId)}`}
                      prefetch={false}
                      className="text-[var(--sm-link)] hover:underline"
                    >
                      {title}
                    </Link>
                  ) : title}
                </td>
                <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                  <RelatedEntityLink entity={resolveNestedEntity(news, "Item")} route="item-detail" />
                </td>
                <td className="px-2 py-3 align-top wrap-anywhere text-[var(--sm-text-secondary)] sm:px-4">
                  <RelatedEntityLink entity={resolveNestedEntity(news, "Site")} route="site-detail" />
                </td>
                <td className="sm-numeral px-2.5 py-3 text-right align-top font-semibold whitespace-nowrap sm:px-4">
                  {(Number.isFinite(price) ? formatPrice(price) : null) ?? "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
