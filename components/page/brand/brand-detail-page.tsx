/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { BrandAnalyticsSection } from "@/components/page/brand/brand-analytics-section";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  EntityExperienceBundle,
  LegacyEntity,
  LegacyStats,
  formatDateLabel,
  resolveEntityDescription,
  resolveEntityId,
  resolveEntityImage,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type BrandDetailPageProps = {
  entityId: string;
  entity: LegacyEntity | null;
  families: LegacyEntity[];
  popularItems: LegacyEntity[];
  latestItems: LegacyEntity[];
  selectedFamilyId: string | null;
  selectedYear: string | null;
  familyItems: LegacyEntity[];
  experiences: EntityExperienceBundle | null;
  countData: LegacyEntity | null;
  stats: LegacyStats | null;
  latestRatedItems: LegacyEntity[];
  currentView: "info" | "family" | "discussion" | "analytics";
};

function readNumber(value: unknown) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function readString(entity: LegacyEntity | null, keys: string[]) {
  if (!entity) {
    return null;
  }

  for (const key of keys) {
    const value = entity[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  return null;
}

function readObject(entity: LegacyEntity | null, key: string) {
  if (!entity) {
    return null;
  }

  const value = entity[key];
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readAverageRating(source: LegacyEntity | null, key?: string) {
  const root = key ? readObject(source, key) : source;
  const avg = root ? readObject(root, "_avg") : null;
  const rating = avg ? readNumber(avg.rating) : null;
  return rating !== null ? rating / 2 : null;
}

function readExperienceCount(entry: LegacyEntity) {
  const countValue = entry._count;
  if (typeof countValue === "number") {
    return countValue;
  }

  if (typeof countValue === "object" && countValue) {
    if ("experience_id" in countValue) {
      return readNumber((countValue as { experience_id?: unknown }).experience_id) ?? 0;
    }
  }

  return 0;
}

function getHref(url: string | null) {
  if (!url) {
    return null;
  }

  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function getHostnameLabel(url: string | null) {
  const href = getHref(url);
  if (!href) {
    return null;
  }

  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function buildDescription(entity: LegacyEntity | null) {
  const description = entity ? resolveEntityDescription(entity) : null;
  if (description) {
    return description;
  }

  const url = readString(entity, ["url"]);
  if (url) {
    return `Explore product families, related items, and community signals connected to ${getHostnameLabel(url) ?? url}.`;
  }

  return "This brand profile is now migrated into Next.js and backed by the existing StingyMouse backend.";
}

function buildBrandPath(
  entityId: string,
  view: "info" | "family" | "discussion" | "analytics",
  familyId?: string | null,
  year?: string | null,
) {
  if (view === "info") {
    return `/brand-detail/${encodeURIComponent(entityId)}`;
  }

  if (view === "family") {
    const parts = ["brand-detail", encodeURIComponent(entityId), "family"];
    if (familyId) {
      parts.push(encodeURIComponent(familyId));
    }
    if (year) {
      parts.push(encodeURIComponent(year));
    }
    return `/${parts.join("/")}`;
  }

  const routeView = view === "analytics" ? "analystics" : view;
  return `/brand-detail/${encodeURIComponent(entityId)}/${routeView}`;
}

function renderItemCards(items: LegacyEntity[], emptyMessage: string) {
  if (!items.length) {
    return (
      <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const id = resolveEntityId(item, `item-${index + 1}`);
        const title = resolveEntityTitle(item, `Item ${index + 1}`);
        const image =
          Array.isArray(item.media) && typeof item.media[0] === "string"
            ? item.media[0]
            : null;
        const year =
          "year" in item &&
          (typeof item.year === "number" || typeof item.year === "string")
            ? String(item.year)
            : null;

        return (
          <Link
            key={id}
            href={`/item-detail/${encodeURIComponent(id)}`}
            className="group overflow-hidden border border-slate-200 bg-[linear-gradient(180deg,#ffffff,#fbffff)] transition hover:-translate-y-1 hover:border-[#b1e7e7] hover:shadow-[0_18px_45px_rgba(0,179,179,0.12)]"
          >
            <div className="aspect-[1.15/1] overflow-hidden bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]">
              {image ? (
                <img
                  src={image}
                  alt={title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full items-center justify-center text-sm font-medium uppercase tracking-[0.2em] text-[#007c83]">
                  StingyMouse
                </div>
              )}
            </div>
            <div className="space-y-3 p-5">
              <div>
                <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
                {year ? (
                  <p className="mt-2 text-sm leading-6 text-slate-600">Year {year}</p>
                ) : null}
              </div>
            </div>
          </Link>
        );
      })}
    </div>
  );
}

function renderInfoPanel(
  entityId: string,
  entity: LegacyEntity | null,
  families: LegacyEntity[],
  popularItems: LegacyEntity[],
  latestItems: LegacyEntity[],
) {
  const url = readString(entity, ["url"]);
  const wikiTitle = readString(entity, ["wiki_query_title"]);
  const crunchbaseTitle = readString(entity, ["crunchbase_query_title"]);
  const websiteHref = getHref(url);
  const wikiHref = wikiTitle
    ? `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle)}`
    : null;
  const crunchbaseHref = crunchbaseTitle
    ? `https://www.crunchbase.com/organization/${encodeURIComponent(crunchbaseTitle)}`
    : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-3">
        {websiteHref ? (
          <a
            href={websiteHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-full bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
          >
            Website
          </a>
        ) : null}
        {crunchbaseHref ? (
          <a
            href={crunchbaseHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            Company Status
          </a>
        ) : null}
        {wikiHref ? (
          <a
            href={wikiHref}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            Wikipedia
          </a>
        ) : null}
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-900">Product families</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          Jump straight into a family route the same way the old React app did.
        </p>
        {families.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-3">
            {families.map((family, index) => {
              const familyId = resolveEntityId(family, `family-${index + 1}`);
              const familyTitle = resolveEntityTitle(family, `Family ${index + 1}`);
              return (
                <Link
                  key={familyId}
                  href={buildBrandPath(entityId, "family", familyId)}
                  className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
                >
                  {familyTitle}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
            No product families are available for this brand yet.
          </div>
        )}
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-900">Popular items</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          These come from the restored `brand/popular-items` backend endpoint when data exists.
        </p>
        <div className="mt-5">
          {renderItemCards(popularItems, "No popular brand items are available yet.")}
        </div>
      </div>

      <div>
        <h3 className="text-lg font-semibold text-slate-900">Latest items</h3>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          The latest published items under this brand.
        </p>
        <div className="mt-5">
          {renderItemCards(latestItems, "No latest brand items are available yet.")}
        </div>
      </div>
    </div>
  );
}

function renderFamilyPanel(
  entityId: string,
  families: LegacyEntity[],
  selectedFamilyId: string | null,
  selectedYear: string | null,
  familyItems: LegacyEntity[],
) {
  const activeFamilyId =
    selectedFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null);
  const groupedByYear = familyItems.reduce<Record<string, LegacyEntity[]>>((acc, item) => {
    const year =
      "year" in item &&
      (typeof item.year === "number" || typeof item.year === "string")
        ? String(item.year)
        : "Unknown";
    acc[year] = acc[year] ? [...acc[year], item] : [item];
    return acc;
  }, {});
  const years = Object.keys(groupedByYear).sort((left, right) => right.localeCompare(left));
  const visibleYears = selectedYear ? years.filter((year) => year === selectedYear) : years;

  return (
    <div className="space-y-8">
      <div>
        <h3 className="text-lg font-semibold text-slate-900">Choose a family</h3>
        {families.length > 0 ? (
          <div className="mt-5 flex flex-wrap gap-3">
            {families.map((family, index) => {
              const familyId = resolveEntityId(family, `family-${index + 1}`);
              const familyTitle = resolveEntityTitle(family, `Family ${index + 1}`);
              const active = familyId === activeFamilyId;

              return (
                <Link
                  key={familyId}
                  href={buildBrandPath(entityId, "family", familyId)}
                  className={[
                    "rounded-full border px-4 py-2 text-sm font-medium transition",
                    active
                      ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                      : "border-[#cfeaea] bg-[#f7fcfc] text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                  ].join(" ")}
                >
                  {familyTitle}
                </Link>
              );
            })}
          </div>
        ) : (
          <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
            No families are available for this brand yet.
          </div>
        )}
      </div>

      {activeFamilyId ? (
        <>
          {years.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold text-slate-900">Years</h3>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={buildBrandPath(entityId, "family", activeFamilyId)}
                  className={[
                    "rounded-full border px-4 py-2 text-sm font-medium transition",
                    !selectedYear
                      ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                      : "border-[#cfeaea] bg-[#f7fcfc] text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                  ].join(" ")}
                >
                  All years
                </Link>
                {years.map((year) => (
                  <Link
                    key={year}
                    href={buildBrandPath(entityId, "family", activeFamilyId, year)}
                    className={[
                      "rounded-full border px-4 py-2 text-sm font-medium transition",
                      selectedYear === year
                        ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                        : "border-[#cfeaea] bg-[#f7fcfc] text-slate-700 hover:border-[#9adede] hover:text-slate-900",
                    ].join(" ")}
                  >
                    {year}
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {visibleYears.length > 0 ? (
            <div className="space-y-8">
              {visibleYears.map((year) => (
                <div key={year}>
                  <h3 className="text-lg font-semibold text-slate-900">
                    {year === "Unknown" ? "Items" : `Year ${year}`}
                  </h3>
                  <div className="mt-5">
                    {renderItemCards(
                      groupedByYear[year] ?? [],
                      "No items are available for this family yet.",
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No items are available for the selected family yet.
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function renderDiscussionPanel(entity: LegacyEntity | null, experiences: EntityExperienceBundle | null) {
  const social = readObject(entity, "social");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readNumber(social?.reviewcount) ?? 0;
  const topExperiences = experiences?.all ?? [];
  const selfExperiences = experiences ? experiences.self : null;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {[
          { label: "Watchers", value: watchers.toLocaleString(), hint: "Users following this brand" },
          { label: "Likes", value: likes.toLocaleString(), hint: "Positive reactions" },
          { label: "Comments", value: comments.toLocaleString(), hint: "Discussion entries" },
          { label: "Reviews", value: reviews.toLocaleString(), hint: "Structured rating reviews" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[1.25rem] border border-[#d8eeee] bg-[linear-gradient(180deg,#ffffff,#f9fdfd)] px-4 py-4"
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
              {card.label}
            </p>
            <p className="mt-3 text-3xl font-semibold text-slate-900">{card.value}</p>
            <p className="mt-2 text-sm leading-6 text-slate-600">{card.hint}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Community tags</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            These are the most common experience signals users have attached to this brand.
          </p>

          {topExperiences.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {topExperiences.map((entry, index) => {
                const label =
                  typeof entry.name === "string" ? entry.name : `Experience ${index + 1}`;
                const count = readExperienceCount(entry);

                return (
                  <span
                    key={`${label}-${index}`}
                    className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    {label} {count ? `(${count})` : ""}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              No experience tags have been recorded for this brand yet.
            </div>
          )}
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Your perspective</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The old app let signed-in users attach experience tags, reviews, and comments here.
          </p>

          {selfExperiences === null ? (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              Sign in to bring back your personal interaction state on this brand.
              <div className="mt-4">
                <Link
                  href="/login"
                  className="inline-flex border border-[#00b3b3] bg-[#00b3b3] px-4 py-2 text-sm font-medium text-white transition hover:bg-[#00989b]"
                >
                  Go to Login
                </Link>
              </div>
            </div>
          ) : selfExperiences.length > 0 ? (
            <div className="mt-5 flex flex-wrap gap-3">
              {selfExperiences.map((entry, index) => {
                const label =
                  typeof entry.Experience === "object" &&
                  entry.Experience &&
                  "name" in entry.Experience &&
                  typeof entry.Experience.name === "string"
                    ? entry.Experience.name
                    : `Tag ${index + 1}`;
                return (
                  <span
                    key={`${label}-${index}`}
                    className="rounded-full border border-[#cfeaea] bg-[#f7fcfc] px-4 py-2 text-sm font-medium text-slate-700"
                  >
                    {label}
                  </span>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              You do not have any saved experience tags on this brand yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function BrandDetailPage({
  entityId,
  entity,
  families,
  popularItems,
  latestItems,
  selectedFamilyId,
  selectedYear,
  familyItems,
  experiences,
  countData,
  stats,
  latestRatedItems,
  currentView,
}: BrandDetailPageProps) {
  const title = entity ? resolveEntityTitle(entity, "Brand detail") : "Brand detail";
  const images = resolveEntityImages(entity);
  const url = readString(entity, ["url"]);
  const hostname = getHostnameLabel(url);
  const description = buildDescription(entity);
  const social = readObject(entity, "social");
  const siteRating = readAverageRating(social, "ratings");
  const views = readObject(social, "views");
  const watchers = readNumber(social?.watchings) ?? 0;
  const likes = readNumber(social?.likecount) ?? 0;
  const comments = readNumber(social?.commentcount) ?? 0;
  const reviews = readNumber(social?.reviewcount) ?? 0;
  const viewCount = readNumber(views?.count) ?? 0;
  const heroStats = [
    { label: "watching", value: watchers.toLocaleString(), kind: "watching" },
    {
      label: "rating",
      value: siteRating !== null ? siteRating.toFixed(2) : "N/A",
      kind: "rating",
    },
    { label: "likes", value: likes.toLocaleString(), kind: "likes" },
    { label: "comments", value: comments.toLocaleString(), kind: "comments" },
    { label: "views", value: viewCount.toLocaleString(), kind: "views" },
  ];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="Brand Detail"
        title={title}
        subtitle={<DetailHeroStats stats={heroStats} />}
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[1.15fr_0.85fr]">
        <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <div className="grid gap-0 lg:grid-cols-[0.85fr_1.15fr]">
            <EntityImageCarousel
              images={images}
              alt={title}
              fit="contain"
              className="h-full"
              frameClassName="flex min-h-72 items-center justify-center bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)] p-8"
              imageClassName="max-h-52"
              emptyClassName="min-h-72 bg-[linear-gradient(135deg,#d8f5f5,#f5fbfb)]"
              emptyLabel="Brand"
            />

            <div className="space-y-6 p-8">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#007c83]">
                  Brand Snapshot
                </p>
                <h2 className="text-3xl font-semibold text-slate-900">{title}</h2>
                <p className="text-sm leading-7 text-slate-600">{description}</p>
              </div>

              <div className="flex flex-wrap gap-3">
                {hostname ? (
                  <span className="rounded-full bg-[#eaf9f8] px-4 py-2 text-sm font-medium text-[#007c83]">
                    {hostname}
                  </span>
                ) : null}
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Rating
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {siteRating !== null ? siteRating.toFixed(2) : "N/A"}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Views
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {viewCount.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Families
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {families.length.toLocaleString()}
                  </p>
                </div>
                <div className="rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
                    Community
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {watchers.toLocaleString()} watchers • {likes.toLocaleString()} likes • {comments.toLocaleString()} comments • {reviews.toLocaleString()} reviews
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
          <h2 className="text-xl font-semibold text-slate-900">Tabs</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href={buildBrandPath(entityId, "info")}
              className={[
                "border px-4 py-2 text-sm font-medium transition",
                currentView === "info"
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              Brand Info
            </Link>
            <Link
              href={buildBrandPath(
                entityId,
                "family",
                selectedFamilyId ?? (families[0] ? resolveEntityId(families[0], "family") : null),
                selectedYear,
              )}
              className={[
                "border px-4 py-2 text-sm font-medium transition",
                currentView === "family"
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              Product Family
            </Link>
            <Link
              href={buildBrandPath(entityId, "discussion")}
              className={[
                "border px-4 py-2 text-sm font-medium transition",
                currentView === "discussion"
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              Discussion
            </Link>
            <Link
              href={buildBrandPath(entityId, "analytics")}
              className={[
                "border px-4 py-2 text-sm font-medium transition",
                currentView === "analytics"
                  ? "border-[#00b3b3] bg-[#00b3b3] text-white"
                  : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
              ].join(" ")}
            >
              Analytics
            </Link>
          </div>

          <div className="mt-6 rounded-[1.25rem] border border-[#d8eeee] bg-[#f8fcfc] px-4 py-4 text-sm leading-7 text-slate-600">
            Old route compatibility is preserved here, including
            `/brand-detail/:bid/family/:fid/:year?` and `/brand-detail/:bid/analystics`.
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {currentView === "info"
          ? renderInfoPanel(entityId, entity, families, popularItems, latestItems)
          : currentView === "family"
            ? renderFamilyPanel(entityId, families, selectedFamilyId, selectedYear, familyItems)
            : currentView === "discussion"
              ? renderDiscussionPanel(entity, experiences)
              : (
                <BrandAnalyticsSection
                  title={title}
                  stats={stats}
                  countData={countData}
                  latestRatedItems={latestRatedItems}
                />
              )}
      </div>
    </section>
  );
}
