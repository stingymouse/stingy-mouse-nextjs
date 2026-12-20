import Link from "next/link";

import {
  HighlightedText,
  SearchEntityBadge,
  SearchEntityIcon,
} from "@/components/page/search/search-entity-badge";
import {
  extractDisplayHost,
  formatSearchPrice,
  parseNumericValue,
  resolveSearchEntityHref,
  type SearchEntityKind,
} from "@/components/page/search/search-helpers";
import { EntityImage } from "@/components/page/shared/entity-image";
import type { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  formatDateLabel,
  resolveEntityDate,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
  resolveNestedEntity,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";

type SearchMessages = ReturnType<typeof getAppMessages>["search"];

export type SearchTableDetailLink = {
  label: string;
  href: string;
};

export type SearchTableRow = {
  key: string;
  kind: SearchEntityKind;
  kindLabel: string;
  title: string;
  href: string;
  image: string | null;
  priceLabel: string | null;
  shippingLabel: string | null;
  secondaryLink: SearchTableDetailLink | null;
  detailTags: string[];
  dateLabel: string | null;
};

function readStringField(record: EntityRecord, key: string): string | null {
  const value = record[key];
  return typeof value === "string" && value.trim().length > 0 ? value.trim() : null;
}

function getKindLabel(kind: SearchEntityKind, messages: SearchMessages): string {
  switch (kind) {
    case "news":
      return messages.tabs.news;
    case "item":
      return messages.tabs.items;
    case "site":
      return messages.tabs.sites;
    case "brand":
      return messages.tabs.brands;
    case "event":
      return messages.tabs.events;
  }
}

export function normalizeSearchTableRows(
  kind: SearchEntityKind,
  items: EntityRecord[],
  locale: SupportedLocale,
  messages: SearchMessages,
): SearchTableRow[] {
  const kindLabel = getKindLabel(kind, messages);
  const seenKeys = new Set<string>();
  const rows: SearchTableRow[] = [];

  items.forEach((entity, index) => {
    const id = resolveEntityId(entity, `${kind}-${index + 1}`);
    const key = `${kind}:${id}`;
    if (seenKeys.has(key)) {
      return;
    }
    seenKeys.add(key);

    const title = resolveEntityTitle(entity, `${kindLabel} ${index + 1}`);
    const href = resolveSearchEntityHref(kind, id);
    const image = resolveEntityImage(entity);

    let priceLabel: string | null = null;
    let shippingLabel: string | null = null;
    let secondaryLink: SearchTableDetailLink | null = null;
    const detailTags: string[] = [];
    let dateLabel = formatDateLabel(resolveEntityDate(entity));

    if (kind === "news") {
      priceLabel = formatSearchPrice(entity.price, locale);
      const shippingNumber = parseNumericValue(entity.shipping);
      if (shippingNumber === 0) {
        shippingLabel = messages.table.freeShipping;
      } else if (shippingNumber !== null && shippingNumber > 0) {
        const formattedShipping = formatSearchPrice(shippingNumber, locale);
        if (formattedShipping) {
          shippingLabel = `${messages.shipping}: ${formattedShipping}`;
        }
      }

      const site = resolveNestedEntity(entity, "Site");
      if (site) {
        const siteId = resolveEntityId(site, "");
        const siteName = resolveEntityTitle(site, "");
        if (siteId && siteName) {
          secondaryLink = {
            label: siteName,
            href: resolveSearchEntityHref("site", siteId),
          };
        }
      }

      const linkedItem = resolveNestedEntity(entity, "Item");
      if (linkedItem) {
        const itemName = resolveEntityTitle(linkedItem, "");
        if (itemName) {
          detailTags.push(itemName);
        }
      }
    } else if (kind === "item") {
      const brand = resolveNestedEntity(entity, "Brand");
      if (brand) {
        const brandId = resolveEntityId(brand, "");
        const brandName = resolveEntityTitle(brand, "");
        if (brandId && brandName) {
          secondaryLink = {
            label: brandName,
            href: resolveSearchEntityHref("brand", brandId),
          };
        }
      }

      const model = readStringField(entity, "model");
      const year = parseNumericValue(entity.year);
      if (model) {
        detailTags.push(model);
      }
      if (year !== null) {
        detailTags.push(String(year));
      }
    } else if (kind === "brand" || kind === "site") {
      const host = extractDisplayHost(entity.url);
      if (host) {
        detailTags.push(host);
      }
      const description = resolveEntityDescription(entity);
      if (description && detailTags.length === 0) {
        detailTags.push(description.slice(0, 90));
      }
    } else if (kind === "event") {
      const eventType = readStringField(entity, "event_type");
      const location = readStringField(entity, "location");
      const organizer = readStringField(entity, "organizer");
      const startLabel = formatDateLabel(readStringField(entity, "start_time"));
      const endLabel = formatDateLabel(readStringField(entity, "end_time"));

      if (eventType) {
        detailTags.push(eventType);
      }
      if (location) {
        detailTags.push(location);
      } else if (organizer) {
        detailTags.push(organizer);
      }

      if (startLabel && endLabel && startLabel !== endLabel) {
        dateLabel = `${startLabel} – ${endLabel}`;
      } else if (startLabel) {
        dateLabel = startLabel;
      }
    }

    rows.push({
      key,
      kind,
      kindLabel,
      title,
      href,
      image,
      priceLabel,
      shippingLabel,
      secondaryLink,
      detailTags,
      dateLabel,
    });
  });

  return rows;
}

type SearchResultsTableProps = {
  rows: SearchTableRow[];
  keyword: string;
  messages: SearchMessages;
  toolbar?: React.ReactNode;
  categoryFooters?: Array<{
    key: string;
    label: string;
    href: string;
  }>;
};

export function SearchResultsTable({
  rows,
  keyword,
  messages,
  toolbar,
  categoryFooters,
}: SearchResultsTableProps) {
  return (
    <div className="sm-card overflow-hidden">
      {toolbar ? (
        <div className="border-b border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-5 py-3.5">
          {toolbar}
        </div>
      ) : null}

      <div
        role="region"
        aria-label={messages.table.caption}
        tabIndex={0}
        className="overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]"
      >
        <table className="w-full min-w-[640px] border-collapse text-left">
          <caption className="sr-only">
            {messages.table.caption}: {keyword}
          </caption>
          <thead>
            <tr className="border-b border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              <th scope="col" className="px-5 py-3.5">
                {messages.table.result}
              </th>
              <th scope="col" className="w-32 px-4 py-3.5">
                {messages.table.type}
              </th>
              <th scope="col" className="px-4 py-3.5">
                {messages.table.details}
              </th>
              <th scope="col" className="w-40 px-4 py-3.5 whitespace-nowrap">
                {messages.table.date}
              </th>
              <th scope="col" className="w-28 px-5 py-3.5 text-right">
                {messages.table.action}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--sm-border-subtle)]">
            {rows.map((row) => (
              <tr
                key={row.key}
                className="group transition-colors hover:bg-[var(--sm-surface-subtle)]/80"
              >
                <td className="px-5 py-3.5 align-middle">
                  <div className="flex items-center gap-3.5">
                    <Link
                      href={row.href}
                      tabIndex={-1}
                      aria-hidden="true"
                      className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]"
                    >
                      {row.image ? (
                        <EntityImage
                          src={row.image}
                          alt=""
                          className="h-full w-full object-contain p-1"
                          fallback={
                            <SearchEntityIcon
                              kind={row.kind}
                              className="text-sm text-[var(--sm-link)]"
                            />
                          }
                        />
                      ) : (
                        <SearchEntityIcon
                          kind={row.kind}
                          className="text-sm text-[var(--sm-link)]"
                        />
                      )}
                    </Link>

                    <div className="min-w-0">
                      <Link
                        href={row.href}
                        aria-label={row.title}
                        className="line-clamp-2 text-sm font-semibold text-[var(--sm-text)] transition group-hover:text-[var(--sm-link)] hover:underline"
                      >
                        <HighlightedText text={row.title} keyword={keyword} />
                      </Link>
                    </div>
                  </div>
                </td>

                <td className="px-4 py-3.5 align-middle">
                  <SearchEntityBadge kind={row.kind} label={row.kindLabel} />
                </td>

                <td className="px-4 py-3.5 align-middle">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {row.priceLabel ? (
                      <span className="sm-numeral rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-tint)] px-2 py-0.5 font-bold text-[var(--sm-link)]">
                        {row.priceLabel}
                      </span>
                    ) : null}
                    {row.shippingLabel ? (
                      <span className="rounded-[var(--sm-radius-xs)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-0.5 text-[var(--sm-text-secondary)]">
                        {row.shippingLabel}
                      </span>
                    ) : null}
                    {row.secondaryLink ? (
                      <Link
                        href={row.secondaryLink.href}
                        className="rounded-[var(--sm-radius-xs)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2 py-0.5 font-medium text-[var(--sm-text)] transition hover:border-[var(--sm-brand-500)] hover:text-[var(--sm-link)]"
                      >
                        {row.secondaryLink.label}
                      </Link>
                    ) : null}
                    {row.detailTags.map((tag) => (
                      <span
                        key={tag}
                        className="max-w-[220px] truncate rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)] px-2 py-0.5 text-[var(--sm-text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                    {!row.priceLabel &&
                    !row.shippingLabel &&
                    !row.secondaryLink &&
                    row.detailTags.length === 0 ? (
                      <span className="text-[var(--sm-text-muted)]">—</span>
                    ) : null}
                  </div>
                </td>

                <td className="sm-numeral px-4 py-3.5 align-middle text-xs whitespace-nowrap text-[var(--sm-text-muted)]">
                  {row.dateLabel ?? "—"}
                </td>

                <td className="px-5 py-3.5 text-right align-middle">
                  <Link
                    href={row.href}
                    className="inline-flex items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-[var(--sm-text)] transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)] hover:text-[var(--sm-link)]"
                  >
                    <span>{messages.table.view}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {categoryFooters && categoryFooters.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2 border-t border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-5 py-3">
          {categoryFooters.map((footerLink) => (
            <Link
              key={footerLink.key}
              href={footerLink.href}
              className="inline-flex items-center gap-1.5 rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)]"
            >
              <span>{footerLink.label}</span>
              <span aria-hidden="true">→</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}
