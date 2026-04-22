/* eslint-disable @next/next/no-img-element */

import Link from "next/link";

import { NewsAnalyticsSection } from "@/components/page/news/news-analytics-section";
import { NewsDiscussionPanel } from "@/components/page/news/news-discussion-panel";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { PageIntro } from "@/components/page/shared/page-intro";
import { StatusChip } from "@/components/page/shared/status-chip";
import { newsDetailEn } from "@/i18n/en/news-detail";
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

function getConditionTone(condition: string) {
  const normalized = condition.trim().toLowerCase();

  if (normalized.includes("new") || normalized.includes("like new")) {
    return "border-[#bfe8d4] bg-[#f1fbf5] text-[#1f7a4d]";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "border-[#cfe3fb] bg-[#f4f9ff] text-[#245f9d]";
  }
  if (normalized.includes("open")) {
    return "border-[#f4dfb3] bg-[#fff9ed] text-[#996515]";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "border-[#d8dbe6] bg-[#f7f8fb] text-[#4b5563]";
  }

  return "border-[#cfeaea] bg-white text-slate-700";
}

function getConditionEmoji(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return "📦";
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return "🆕";
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return "♻️";
  }
  if (normalized.includes("open")) {
    return "📦";
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return "🔁";
  }

  return "🏷️";
}

function getConditionDescription(condition: string | null) {
  const normalized = condition?.trim().toLowerCase() ?? "";

  if (!normalized) {
    return newsDetailEn.conditions.noExplicitLabel;
  }
  if (normalized.includes("new") || normalized.includes("like new")) {
    return newsDetailEn.conditions.factoryNew;
  }
  if (normalized.includes("refurb") || normalized.includes("renewed")) {
    return newsDetailEn.conditions.refurbished;
  }
  if (normalized.includes("open")) {
    return newsDetailEn.conditions.openBox;
  }
  if (normalized.includes("used") || normalized.includes("pre-owned")) {
    return newsDetailEn.conditions.used;
  }

  return newsDetailEn.conditions.labeledAs(condition);
}

function formatRelativeTimeLabel(value: string | null) {
  if (!value) {
    return null;
  }

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return null;
  }

  const diffMs = date.getTime() - Date.now();
  const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
  const absDays = Math.abs(diffDays);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

  if (absDays >= 365) {
    return formatter.format(Math.round(diffDays / 365), "year");
  }
  if (absDays >= 30) {
    return formatter.format(Math.round(diffDays / 30), "month");
  }
  if (absDays >= 7) {
    return formatter.format(Math.round(diffDays / 7), "week");
  }

  return formatter.format(diffDays, "day");
}

function buildNewsPath(
  entityId: string,
  view: "overview" | "discussion" | "analytics",
) {
  return view === "overview"
    ? `/news-detail/${encodeURIComponent(entityId)}`
    : `/news-detail/${encodeURIComponent(entityId)}/${view}`;
}

export function NewsDetailPage({
  entityId,
  entity,
  analytics,
  experiences,
  currentView,
}: NewsDetailPageProps) {
  const title =
    entity && typeof entity.title === "string" ? entity.title : newsDetailEn.page.titleFallback;
  const images = resolveEntityImages(entity);
  const description =
    entity && typeof entity.description === "string"
      ? entity.description
      : newsDetailEn.page.descriptionFallbackHtml;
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
  const viewCount =
    social &&
    "views" in social &&
    typeof social.views === "object" &&
    social.views &&
    "count" in social.views
      ? readNumber((social.views as { count?: unknown }).count)
      : null;
  const commentCount =
    social && "commentcount" in social && typeof social.commentcount === "number"
      ? social.commentcount
      : 0;
  const likeCount =
    social && "likecount" in social ? readNumber(social.likecount) ?? 0 : 0;
  const watchings =
    social && "watchings" in social ? readNumber(social.watchings) ?? 0 : 0;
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
  const updatedRelative =
    entity && typeof entity.updated_at === "string"
      ? formatRelativeTimeLabel(entity.updated_at)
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
    { label: "watching", value: watchings.toLocaleString(), kind: "watching" },
    {
      label: "rating",
      value: avgRating !== null ? avgRating.toFixed(2) : newsDetailEn.page.noMetricValue,
      kind: "rating",
    },
    { label: "likes", value: likeCount.toLocaleString(), kind: "likes" },
    { label: "comments", value: commentCount.toLocaleString(), kind: "comments" },
    { label: "views", value: (viewCount ?? 0).toLocaleString(), kind: "views" },
  ];

  return (
    <section className="relative space-y-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[-2.5rem] -z-10 h-[44rem] bg-[radial-gradient(circle_at_top_left,rgba(0,179,179,0.18),transparent_34%),radial-gradient(circle_at_top_right,rgba(0,179,179,0.10),transparent_28%),linear-gradient(180deg,#f7ffff_0%,#eefcfc_42%,#f8fefe_100%)]"
      />
      <PageIntro
        eyebrow={newsDetailEn.page.eyebrow}
        title={title}
        subtitle={<DetailHeroStats stats={heroStats} />}
        aside={
          <div className="text-left lg:min-w-[15rem] lg:text-right">
            {formalPrice ? (
              <p className="text-base text-[#6da7ab] line-through">{formalPrice}</p>
            ) : null}
            <p className="text-4xl font-semibold tracking-[-0.04em] text-[#06363d] sm:text-[2.7rem]">
              {price ?? newsDetailEn.page.noPrice}
            </p>
            <p className="mt-1 text-base text-[#2f6f74]">
              {shipping
                ? newsDetailEn.page.shippingLabel(shipping)
                : newsDetailEn.page.freeShipping}
            </p>
            {savings ? (
              <p className="mt-2 text-sm font-semibold text-[#00a3a8]">
                {newsDetailEn.page.saveLabel(savings)}
              </p>
            ) : null}
          </div>
        }
        compact
      />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_24rem] xl:items-stretch">
        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <div className="flex flex-1 flex-col gap-6 p-6">
              <div className="grid gap-px overflow-hidden border border-[#cceff0] bg-[#cceff0] md:grid-cols-4">
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.brand}
                  </p>
                  {brandName && brandId ? (
                    <Link
                      href={`/brand-detail/${brandId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {brandName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.item}
                  </p>
                  {itemName && itemId ? (
                    <Link
                      href={`/item-detail/${itemId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {itemName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.soldBy}
                  </p>
                  {siteName && siteId ? (
                    <Link
                      href={`/site-detail/${siteId}`}
                      className="mt-2 inline-block font-semibold text-[#007f88] transition hover:text-[#00a3a8]"
                    >
                      {siteName}
                    </Link>
                  ) : (
                    <p className="mt-2 font-semibold text-[#007f88]">{newsDetailEn.page.meta.unknown}</p>
                  )}
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.condition}
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <StatusChip
                      label={conditionName ?? newsDetailEn.page.meta.unknown}
                      emoji={getConditionEmoji(conditionName)}
                      description={getConditionDescription(conditionName)}
                      className={getConditionTone(conditionName ?? newsDetailEn.page.meta.unknown)}
                    />
                    {ymmv ? (
                      <StatusChip
                        label={newsDetailEn.conditions.ymmv.label}
                        emoji="⚠️"
                        description={newsDetailEn.conditions.ymmv.description}
                        className="border-[#d8eeee] bg-white text-[#007c83]"
                      />
                    ) : null}
                    {expired ? (
                      <StatusChip
                        label={newsDetailEn.conditions.expired.label}
                        emoji="⏰"
                        description={newsDetailEn.conditions.expired.description}
                        className="border-[#f3c9c9] bg-[#fff4f4] text-[#b44949]"
                      />
                    ) : null}
                  </div>
                </div>
                <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                    {newsDetailEn.page.meta.lastUpdated}
                  </p>
                  <p className="mt-2">
                    {updated ?? newsDetailEn.page.meta.unknown}
                    {updatedRelative ? ` (${updatedRelative})` : ""}
                    {created && updated !== created ? newsDetailEn.page.meta.postedSince(created) : ""}
                  </p>
                </div>
                {buyingConditions.length > 0 ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.buyingConditions}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {buyingConditions.map((entry) => (
                        <span
                          key={entry}
                          className="rounded-full border border-[#cbeff0] bg-[#fbffff] px-3 py-1 text-sm font-medium text-[#2a5960]"
                        >
                          {entry}
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
                {eventName ? (
                  <div className="bg-[linear-gradient(180deg,#f8ffff,#eefbfb)] px-5 py-4 text-sm leading-7 text-[#2a5960] md:col-span-1">
                    <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.event}
                    </p>
                    <p className="mt-2">{eventName}</p>
                  </div>
                ) : null}
              </div>

              <div className="flex-1 border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-6">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
                  {newsDetailEn.page.meta.description}
                </p>
                <div
                  className="policy-prose mt-4 max-w-none text-[#24484e]"
                  dangerouslySetInnerHTML={{ __html: description }}
                />
              </div>
            </div>
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex h-full flex-col overflow-hidden border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
            <EntitySocialActions
              entityId={entityId}
              entityType="news"
            />
            <div>
              <EntityImageCarousel
                images={images}
                alt={title}
                fit="contain"
                className="h-full"
                frameClassName="flex min-h-[20rem] items-center justify-center bg-white p-5"
                imageClassName="max-h-[18rem]"
                emptyClassName="min-h-[20rem] bg-slate-50"
                emptyLabel={newsDetailEn.page.noImage}
              />
            </div>

            <div className="flex flex-1 flex-col gap-5 p-6">
              {link ? (
                <a
                  href={link}
                  target="_blank"
                  rel="noreferrer"
                  data-button-link="true"
                  style={{
                    backgroundColor: "rgba(0, 179, 179, 0.95)",
                    borderColor: "rgba(0, 179, 179, 0.95)",
                    color: "#ffffff",
                  }}
                  className="inline-flex items-center justify-center border border-[#00b3b3] bg-[#00b3b3]/95 px-4 py-3 text-base font-semibold !text-white transition hover:border-[#00989b] hover:bg-[#00989b]"
                >
                  {newsDetailEn.page.cta.goToDeal}
                </a>
              ) : (
                <div className="rounded-[1.25rem] border border-dashed border-[#cbeff0] bg-[#f4fcfc] px-4 py-4 text-sm leading-6 text-[#3d7177]">
                  {newsDetailEn.page.cta.noOutboundLink}
                </div>
              )}

              <div className="border border-[#d4f1f1] bg-[linear-gradient(180deg,#fbffff,#f1fbfb)] p-5">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#5f99a0]">
                  {newsDetailEn.page.meta.postedBy}
                </p>
                <div className="mt-3 text-sm leading-7 text-[#3d7177]">
                  {authorName ? (
                    <p className="m-0">
                      {authorId ? (
                        <Link
                          href={`/user/${authorId}`}
                          className="font-semibold text-[#00a3a8] transition hover:text-[#008f95]"
                        >
                          {authorName}
                        </Link>
                      ) : (
                        <span className="font-semibold text-[#00a3a8]">{authorName}</span>
                      )}
                    </p>
                  ) : (
                    <p className="m-0">{newsDetailEn.page.meta.unknown}</p>
                  )}
                  {created ? (
                    <p className="mt-2 text-xs uppercase tracking-[0.16em] text-[#5f99a0]">
                      {newsDetailEn.page.meta.postedOn(created)}
                    </p>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border border-[#bfecec] bg-[linear-gradient(180deg,#ffffff,#f6fdfd)] p-6 shadow-[0_24px_60px_rgba(0,179,179,0.10)]">
        <div className="flex flex-wrap gap-6 border-b border-[#d8f2f2] pb-4">
          {[
            { label: newsDetailEn.page.tabs.discussion, view: "discussion" as const },
            { label: newsDetailEn.page.tabs.analytics, view: "analytics" as const },
          ].map((tab) => (
            <Link
              key={tab.view}
              href={tab.view === "discussion" ? buildNewsPath(entityId, "overview") : buildNewsPath(entityId, tab.view)}
              data-nav-link="true"
              className={[
                "relative pb-2 text-base font-medium transition",
                activeTab === tab.view
                  ? "text-[#00a3a8]"
                  : "text-[#4a6d73] hover:text-[#06363d]",
              ].join(" ")}
            >
              {tab.label}
              <span
                aria-hidden="true"
                className={[
                  "absolute bottom-0 left-0 h-[1.5px] w-full bg-[#00a3a8] transition-transform duration-300 ease-out",
                  activeTab === tab.view ? "origin-left scale-x-100" : "origin-right scale-x-0",
                ].join(" ")}
              />
            </Link>
          ))}
        </div>

        <div className="mt-6">
          {activeTab === "discussion" ? (
            <NewsDiscussionPanel
              entityId={entityId}
              entity={entity}
              initialExperiences={experiences}
            />
          ) : (
            <NewsAnalyticsSection entity={entity} analytics={analytics} />
          )}
        </div>
      </div>
    </section>
  );
}
