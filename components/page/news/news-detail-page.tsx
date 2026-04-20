/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { NewsAnalyticsSection } from "@/components/page/news/news-analytics-section";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  EntityExperienceBundle,
  LegacyEntity,
  NewsAnalyticsBundle,
  formatDateLabel,
  resolveEntityId,
  resolveEntityImages,
  resolveEntityTitle,
} from "@/lib/stingy-mouse-api";

type NewsDetailPageProps = {
  entityId: string;
  entity: LegacyEntity | null;
  analytics: NewsAnalyticsBundle;
  experiences: EntityExperienceBundle | null;
  currentView: "overview" | "discussion" | "analytics";
};

function currency(value: unknown) {
  if (typeof value !== "number") {
    return null;
  }

  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

function readNestedName(value: unknown) {
  return typeof value === "object" &&
    value &&
    "name" in value &&
    typeof value.name === "string"
    ? value.name
    : null;
}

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

function readObject(value: unknown) {
  return typeof value === "object" && value ? (value as LegacyEntity) : null;
}

function readBuyingConditions(entity: LegacyEntity | null) {
  if (!entity || !Array.isArray(entity.buying_condition)) {
    return [];
  }

  return entity.buying_condition.filter(
    (entry): entry is string => typeof entry === "string" && entry.trim().length > 0,
  );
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

function buildNewsPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics",
) {
  return view === "overview"
    ? `/news-detail/${encodeURIComponent(entityId)}`
    : `/news-detail/${encodeURIComponent(entityId)}/${view}`;
}

function renderDiscussionPanel(
  entity: LegacyEntity | null,
  experiences: EntityExperienceBundle | null,
) {
  const social = readObject(entity?.social);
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
          { label: "Watchers", value: watchers.toLocaleString(), hint: "Users following this deal" },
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
            These are the most common experience signals users have attached to this deal.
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
              No experience tags have been recorded for this deal yet.
            </div>
          )}
        </div>

        <div className="rounded-[1.5rem] border border-[#d9eeee] bg-white p-6 shadow-[0_16px_40px_rgba(15,23,42,0.06)]">
          <h3 className="text-lg font-semibold text-slate-900">Your perspective</h3>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            The old app let signed-in users leave comments, tags, and ratings here.
          </p>

          {selfExperiences === null ? (
            <div className="mt-5 rounded-[1.25rem] border border-dashed border-[#cfeaea] bg-[#f7fcfc] px-5 py-8 text-sm leading-7 text-slate-600">
              Sign in to bring back your personal discussion state on this deal.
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
              You do not have any saved experience tags on this deal yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function NewsDetailPage({
  entityId,
  entity,
  analytics,
  experiences,
  currentView,
}: NewsDetailPageProps) {
  const title =
    entity && typeof entity.title === "string" ? entity.title : "News detail";
  const images = resolveEntityImages(entity);
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : "<p>No description is available for this news item yet.</p>";
  const itemName = entity ? readNestedName(entity.Item) : null;
  const siteName = entity ? readNestedName(entity.Site) : null;
  const conditionName = entity ? readNestedName(entity.Condition) : null;
  const brandName =
    entity &&
    typeof entity.Item === "object" &&
    entity.Item &&
    "Brand" in entity.Item
      ? readNestedName(entity.Item.Brand)
      : null;
  const authorName = entity ? readNestedName(entity.User) : null;
  const created =
    entity && typeof entity.created_at === "string"
      ? formatDateLabel(entity.created_at)
      : null;
  const price = entity ? currency(entity.price) : null;
  const shipping = entity ? currency(entity.shipping) : null;
  const formalPrice = entity ? currency(entity.formal_price) : null;
  const link =
    entity && typeof entity.link === "string" ? entity.link : null;
  const social =
    entity &&
    typeof entity.social === "object" &&
    entity.social
      ? entity.social
      : null;
  const views =
    social &&
    "views" in social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views &&
    typeof social.views.count === "string"
      ? social.views.count
      : null;
  const commentCount =
    social && "commentcount" in social && typeof social.commentcount === "number"
      ? social.commentcount
      : 0;
  const watchings =
    social && "watchings" in social ? String(social.watchings) : "0";
  const avgRating =
    social &&
    "ratings" in social &&
    typeof social.ratings === "object" &&
    social.ratings &&
    "_avg" in social.ratings &&
    typeof social.ratings._avg === "object" &&
    social.ratings._avg &&
    "rating" in social.ratings._avg &&
    typeof social.ratings._avg.rating === "number"
      ? social.ratings._avg.rating / 2
      : null;
  const updated =
    entity && typeof entity.updated_at === "string"
      ? formatDateLabel(entity.updated_at)
      : null;
  const eventName = entity ? readNestedName(entity.Event) : null;
  const itemId =
    entity && typeof entity.Item === "object" && entity.Item
      ? resolveEntityId(entity.Item as LegacyEntity, "")
      : "";
  const siteId =
    entity && typeof entity.Site === "object" && entity.Site
      ? resolveEntityId(entity.Site as LegacyEntity, "")
      : "";
  const brandId =
    entity &&
    typeof entity.Item === "object" &&
    entity.Item &&
    "Brand" in entity.Item &&
    typeof entity.Item.Brand === "object" &&
    entity.Item.Brand
      ? resolveEntityId(entity.Item.Brand as LegacyEntity, "")
      : "";
  const buyingConditions = readBuyingConditions(entity);
  const expired = entity && "expired" in entity ? Boolean(entity.expired) : false;
  const ymmv = entity && "YMMV" in entity ? Boolean(entity.YMMV) : false;
  const savings =
    entity && typeof entity.formal_price === "number" && typeof entity.price === "number"
      ? currency(entity.formal_price - entity.price)
      : null;
  const authorId =
    entity && typeof entity.User === "object" && entity.User
      ? resolveEntityId(entity.User as LegacyEntity, "")
      : "";
  const activeTab = currentView === "analytics" ? "analytics" : "discussion";
  const heroStats = [
    { label: "watching", value: watchings },
    { label: "rating", value: avgRating !== null ? avgRating.toFixed(2) : "N/A" },
    { label: "comments", value: String(commentCount) },
    { label: "views", value: views ?? "0" },
  ];

  return (
    <section className="space-y-8">
      <PageIntro
        eyebrow="News Detail"
        title={title}
        subtitle={<DetailHeroStats stats={heroStats} />}
        aside={
          <div className="text-left lg:min-w-[15rem] lg:text-right">
            {formalPrice ? (
              <p className="text-base text-slate-400 line-through">{formalPrice}</p>
            ) : null}
            <p className="text-4xl font-semibold tracking-[-0.04em] text-slate-900 sm:text-[2.7rem]">
              {price ?? "N/A"}
            </p>
            <p className="mt-1 text-base text-slate-600">
              {shipping ? `+ ${shipping} shipping` : "Free shipping"}
            </p>
            {savings ? (
              <p className="mt-2 text-sm font-medium text-[#007c83]">
                Save {savings}
              </p>
            ) : null}
          </div>
        }
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_22rem]">
        <div className="space-y-6">
          <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <div className="space-y-6 p-6">
              <div className="grid gap-px overflow-hidden rounded-[1.5rem] border border-[#d9eeee] bg-[#d9eeee] md:grid-cols-3">
                <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Brand
                  </p>
                  {brandName && brandId ? (
                    <Link
                      href={`/brand-detail/${brandId}`}
                      className="mt-2 inline-block font-medium text-[#196a75] transition hover:text-[#0b7f86]"
                    >
                      {brandName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-medium text-[#196a75]">Unknown</p>
                  )}
                </div>
                <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Item
                  </p>
                  {itemName && itemId ? (
                    <Link
                      href={`/item-detail/${itemId}`}
                      className="mt-2 inline-block font-medium text-[#196a75] transition hover:text-[#0b7f86]"
                    >
                      {itemName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-medium text-[#196a75]">Unknown</p>
                  )}
                </div>
                <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Sold By
                  </p>
                  {siteName && siteId ? (
                    <Link
                      href={`/site-detail/${siteId}`}
                      className="mt-2 inline-block font-medium text-[#196a75] transition hover:text-[#0b7f86]"
                    >
                      {siteName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-medium text-[#196a75]">Unknown</p>
                  )}
                </div>
                <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Condition
                  </p>
                  <p className="mt-2">
                    {conditionName ?? "Unknown"}
                    {ymmv ? " • YMMV" : ""}
                    {expired ? " • Expired" : ""}
                  </p>
                </div>
                <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700 md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                    Last Updated
                  </p>
                  <p className="mt-2">
                    {updated ?? "Unknown"}
                    {created && updated !== created ? ` • posted ${created}` : ""}
                  </p>
                </div>
                {buyingConditions.length > 0 ? (
                  <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700 md:col-span-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Buying Conditions
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {buyingConditions.map((entry) => (
                        <span
                          key={entry}
                          className="rounded-full border border-[#d8eeee] bg-white px-3 py-1 text-sm font-medium text-slate-700"
                        >
                          {entry}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {eventName ? (
                  <div className="bg-[#eef8f8] px-5 py-4 text-sm leading-7 text-slate-700">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-400">
                      Event
                    </p>
                    <p className="mt-2">{eventName}</p>
                  </div>
                ) : null}
              </div>

              <div
                className="policy-prose max-w-none"
                dangerouslySetInnerHTML={{ __html: description }}
              />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="overflow-hidden rounded-[2rem] border border-[#d9eeee] bg-white shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <EntityImageCarousel
              images={images}
              alt={title}
              fit="contain"
              className="h-full"
              frameClassName="flex min-h-[22rem] items-center justify-center bg-white p-5"
              imageClassName="max-h-[20rem]"
              emptyClassName="min-h-[22rem] bg-slate-50"
              emptyLabel="No image"
            />
          </div>

          <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 text-center shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
            <div className="space-y-4">
              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  className="block border border-[#00b3b3] bg-[#00b3b3] px-4 py-3 text-base font-medium text-white transition hover:bg-[#00989b]"
                >
                  Go To Deal
                </a>
              ) : null}

              {authorName ? (
                <p className="text-sm leading-7 text-slate-600">
                  Thanks to{" "}
                  {authorId ? (
                    <Link
                      href={`/user/${authorId}`}
                      className="font-medium text-[#00a1a6] transition hover:text-[#007c83]"
                    >
                      {authorName}
                    </Link>
                  ) : (
                    <span className="font-medium text-[#00a1a6]">{authorName}</span>
                  )}{" "}
                  posting this news.
                </p>
              ) : null}

            </div>
          </div>
        </div>
      </div>

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        <div className="flex flex-wrap gap-6 border-b border-[#d8eeee] pb-4">
          {[
            { label: "Discussion", view: "discussion" as const },
            { label: "Analytics", view: "analytics" as const },
          ].map((tab) => (
            <Link
              key={tab.view}
              href={tab.view === "discussion" ? buildNewsPath(entityId, "overview") : buildNewsPath(entityId, tab.view)}
              className={[
                "relative pb-2 text-base font-medium transition",
                activeTab === tab.view
                  ? "text-[#00a1a6]"
                  : "text-slate-600 hover:text-slate-900",
              ].join(" ")}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={[
                  "absolute bottom-0 left-0 h-[1.5px] w-full bg-[#00a1a6] transition-transform duration-300 ease-out",
                  activeTab === tab.view ? "origin-left scale-x-100" : "origin-right scale-x-0",
                ].join(" ")}
              />
            </Link>
          ))}
        </div>
      </div>

      <div className="rounded-[2rem] border border-[#d9eeee] bg-white p-6 shadow-[0_20px_50px_rgba(15,23,42,0.07)]">
        {activeTab === "discussion" ? (
          renderDiscussionPanel(entity, experiences)
        ) : (
          <NewsAnalyticsSection entity={entity} analytics={analytics} />
        )}
      </div>
    </section>
  );
}
