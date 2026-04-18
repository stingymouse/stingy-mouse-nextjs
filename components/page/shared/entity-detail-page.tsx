/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { PageIntro } from "@/components/page/shared/page-intro";
import {
  entityListConfig,
  EntityKind,
  LegacyEntity,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type EntityDetailPageProps = {
  kind: EntityKind;
  entityId: string;
  entity: LegacyEntity | null;
};

function formatFieldValue(value: unknown) {
  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  if (Array.isArray(value)) {
    const flattened = value
      .filter(
        (item): item is string | number | boolean =>
          typeof item === "string" ||
          typeof item === "number" ||
          typeof item === "boolean",
      )
      .slice(0, 4)
      .map((item) => String(item));

    return flattened.length > 0 ? flattened.join(", ") : null;
  }

  return null;
}

export function EntityDetailPage({
  kind,
  entityId,
  entity,
}: EntityDetailPageProps) {
  const config = entityListConfig[kind];
  const title = entity
    ? resolveEntityTitle(entity, `${config.title} detail`)
    : `${config.title} detail`;
  const description =
    (entity && resolveEntityDescription(entity)) ??
    `This route is now live in Next.js. The rest of the detailed widgets can be migrated incrementally on top of this detail shell.`;
  const image = entity ? resolveEntityImage(entity) : null;
  const visibleFields = entity
    ? Object.entries(entity)
        .filter(([key]) => !["description", "summary", "content", "media"].includes(key))
        .map(([key, value]) => ({
          label: key.replaceAll("_", " "),
          value: formatFieldValue(value),
        }))
        .filter((entry) => entry.value)
        .slice(0, 8)
    : [];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow={`Detail Route • ${config.detailBasePath}/${entityId}`}
        title={title}
        description={description}
      />

      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="relative h-72 bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]">
            {image ? (
              <img src={image} alt={title} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-sm font-semibold uppercase tracking-[0.25em] text-[#007c83]">
                {config.title}
              </div>
            )}
          </div>
          <div className="p-6">
            <p className="text-sm leading-7 text-slate-600">
              {entity
                ? "This is a lightweight detail rendering against the existing backend response. We can keep layering back the old analytics, tabs, ratings, and comments here."
                : "The route is registered and ready, but there is no backend response available yet for this record in the Next.js app."}
            </p>
            <div className="mt-6 flex gap-3">
              <Link
                href={config.basePath}
                className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
              >
                Back to {config.title}
              </Link>
              {entity ? (
                <span className="rounded-full bg-[#eaf9f8] px-4 py-2 text-sm font-medium text-[#007c83]">
                  Record ID: {resolveEntityId(entity, entityId)}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Snapshot</h2>
          {visibleFields.length > 0 ? (
            <div className="mt-5 space-y-4">
              {visibleFields.map((field) => (
                <div key={field.label} className="border-b border-slate-100 pb-4 last:border-b-0 last:pb-0">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    {field.label}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-slate-700">
                    {field.value}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 text-sm leading-7 text-slate-600">
              No structured fields are available yet for this response. The route
              shell is in place and ready for the old tabs and widgets to be
              migrated next.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
