"use client";

import {
  EnvironmentOutlined,
  ExportOutlined,
  ReadOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { Button, Skeleton } from "antd";
import React from "react";

import { AppEmpty } from "@/components/page/shared/app-empty";
import { formatRelativeDate } from "@/components/page/shared/entity-detail-format";
import { EntityImage } from "@/components/page/shared/entity-image";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { formatDateLabel } from "@/lib/stingy-mouse-api";

type ExternalNewsArticle = {
  uuid: string | null;
  title: string;
  description: string | null;
  url: string | null;
  image: string | null;
  sourceName: string | null;
  publishedAt: string | null;
  scope: "local" | "breaking";
  localLabel: string | null;
};

type NewsFetchResult = {
  requestKey: string;
  version: number;
  articles: ExternalNewsArticle[];
  updatedAt: string | null;
  localLocation: string | null;
  unavailable: boolean;
};

type MemberHomeNewsFeedProps = {
  locale: SupportedLocale;
  zipcode?: string | null;
  eyebrow?: string;
  title?: string;
  description?: string;
  sectionId?: string;
};

const INITIAL_VISIBLE_ARTICLES = 6;

function readSafeHttpUrl(value: unknown): string | null {
  const raw = typeof value === "string" ? value.trim() : "";
  return /^https?:\/\//i.test(raw) ? raw : null;
}

function normalizeBreakingNewsPayload(payload: unknown): {
  articles: ExternalNewsArticle[];
  updatedAt: string | null;
  localLocation: string | null;
} {
  const unwrapped = unwrapBackendData<unknown>(payload);
  const root =
    unwrapped && typeof unwrapped === "object"
      ? (unwrapped as Record<string, unknown>)
      : null;
  const rawArticles = Array.isArray(root?.articles) ? root.articles : [];
  const updatedAt =
    typeof root?.updatedAt === "string" && root.updatedAt.trim()
      ? root.updatedAt.trim()
      : null;
  const localLocation =
    typeof root?.localLocation === "string" && root.localLocation.trim()
      ? root.localLocation.trim()
      : null;

  const articles: ExternalNewsArticle[] = [];
  for (const entry of rawArticles) {
    if (!entry || typeof entry !== "object") continue;
    const rec = entry as Record<string, unknown>;
    const title = typeof rec.title === "string" ? rec.title.trim() : "";
    if (!title) continue;

    let sourceName: string | null = null;
    if (typeof rec.source === "string" && rec.source.trim()) {
      sourceName = rec.source.trim();
    } else if (rec.source && typeof rec.source === "object") {
      const name = (rec.source as { name?: unknown }).name;
      if (typeof name === "string" && name.trim()) {
        sourceName = name.trim();
      }
    }

    const description =
      typeof rec.description === "string" && rec.description.trim()
        ? rec.description.trim()
        : null;
    const publishedAt =
      typeof rec.publishedAt === "string" && rec.publishedAt.trim()
        ? rec.publishedAt.trim()
        : typeof rec.published_at === "string" && rec.published_at.trim()
          ? rec.published_at.trim()
          : null;

    articles.push({
      uuid: typeof rec.uuid === "string" && rec.uuid.trim() ? rec.uuid.trim() : null,
      title,
      description,
      url: readSafeHttpUrl(rec.url ?? rec.original_url),
      image: readSafeHttpUrl(rec.image ?? rec.thumbnail),
      sourceName,
      publishedAt,
      scope: rec.scope === "local" ? "local" : "breaking",
      localLabel:
        typeof rec.localLabel === "string" && rec.localLabel.trim()
          ? rec.localLabel.trim()
          : null,
    });
  }

  return { articles, updatedAt, localLocation };
}

function ArticleThumbnail({ article }: { article: ExternalNewsArticle }) {
  const thumbFrame = (
    <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-[var(--sm-radius-sm)] border border-[var(--sm-border)] bg-[var(--sm-surface)] sm:h-22 sm:w-32">
      <EntityImage
        src={article.image}
        alt={article.title}
        className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
        fallback={
          <div className="flex h-full w-full items-center justify-center bg-[var(--sm-surface-tint)] text-[var(--sm-text-muted)]">
            <ReadOutlined aria-hidden="true" className="text-lg opacity-60" />
          </div>
        }
      />
    </div>
  );

  if (!article.url) {
    return thumbFrame;
  }

  return (
    <a
      href={article.url}
      target="_blank"
      rel="noreferrer"
      tabIndex={-1}
      aria-hidden="true"
      className="block shrink-0"
    >
      {thumbFrame}
    </a>
  );
}

export function MemberHomeNewsFeed({
  locale,
  zipcode = null,
  eyebrow,
  title,
  description,
  sectionId = "news-feed",
}: MemberHomeNewsFeedProps) {
  const copy = getAppMessages(locale).home.member.newsFeed;
  const resolvedEyebrow = eyebrow ?? copy.eyebrow;
  const resolvedTitle = title ?? copy.title;
  const resolvedDescription = description ?? copy.description;
  const [refreshVersion, setRefreshVersion] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [result, setResult] = React.useState<NewsFetchResult | null>(null);

  const normalizedZip =
    typeof zipcode === "string" && /^\d{5}$/.test(zipcode.trim())
      ? zipcode.trim()
      : null;
  const requestPath = normalizedZip
    ? `/news/breaking?zipcode=${encodeURIComponent(normalizedZip)}`
    : "/news/breaking";

  React.useEffect(() => {
    let cancelled = false;
    fetchBackendWithAuth<Record<string, unknown>>(requestPath)
      .then((payload) => {
        if (cancelled) return;
        const normalized = normalizeBreakingNewsPayload(payload);
        setResult({
          requestKey: requestPath,
          version: refreshVersion,
          articles: normalized.articles,
          updatedAt: normalized.updatedAt,
          localLocation: normalized.localLocation,
          unavailable: false,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setResult({
          requestKey: requestPath,
          version: refreshVersion,
          articles: [],
          updatedAt: null,
          localLocation: null,
          unavailable: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [refreshVersion, requestPath]);

  const isCurrentResult =
    result?.requestKey === requestPath && result?.version === refreshVersion;
  const fetching = !isCurrentResult;
  const articles = isCurrentResult ? result.articles : [];
  const updatedAt = isCurrentResult ? result.updatedAt : null;
  const localLocation = isCurrentResult ? result.localLocation : null;
  const unavailable = isCurrentResult ? result.unavailable : false;
  const visibleArticles = expanded
    ? articles
    : articles.slice(0, INITIAL_VISIBLE_ARTICLES);
  const canToggleExpand = articles.length > INITIAL_VISIBLE_ARTICLES;
  const updatedLabel = updatedAt
    ? formatRelativeDate(updatedAt) ?? formatDateLabel(updatedAt)
    : null;

  return (
    <section
      id={sectionId}
      className="scroll-mt-24 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface)] p-5 shadow-[var(--sm-shadow-card)] sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--sm-border-subtle)] pb-4">
        <div>
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--sm-link)]">
            {resolvedEyebrow}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <h2 className="m-0 text-xl font-bold tracking-tight text-[var(--sm-text)]">
              {resolvedTitle}
            </h2>
            {!fetching && articles.length > 0 ? (
              <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
                {formatMessage(
                  articles.length === 1
                    ? copy.articleSingular
                    : copy.articlePlural,
                  { count: articles.length },
                )}
              </span>
            ) : null}
            {!fetching && localLocation ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <EnvironmentOutlined aria-hidden="true" className="text-[11px]" />
                {localLocation}
              </span>
            ) : null}
            {!fetching && updatedLabel ? (
              <span className="text-xs font-medium text-[var(--sm-text-muted)]">
                {formatMessage(copy.updatedLabel, { time: updatedLabel })}
              </span>
            ) : null}
          </div>
          <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
            {resolvedDescription}
          </p>
        </div>

        <Button
          size="small"
          icon={<ReloadOutlined aria-hidden="true" />}
          loading={fetching}
          onClick={() => setRefreshVersion((prev) => prev + 1)}
        >
          {copy.refresh}
        </Button>
      </div>

      <div className="mt-5">
        {fetching ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : unavailable ? (
          <div className="flex min-h-[150px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 py-5 text-center text-sm text-[var(--sm-text-muted)]">
            {copy.unavailable}
          </div>
        ) : visibleArticles.length === 0 ? (
          <div className="flex min-h-[150px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
            <AppEmpty description={copy.empty} />
          </div>
        ) : (
          <>
            <ul className="m-0 grid list-none gap-3.5 p-0 md:grid-cols-2">
              {visibleArticles.map((article, index) => {
                const publishedLabel = article.publishedAt
                  ? formatRelativeDate(article.publishedAt) ??
                    formatDateLabel(article.publishedAt)
                  : null;
                return (
                  <li
                    key={article.uuid ?? article.url ?? `${article.title}-${index}`}
                    className="group flex items-start gap-3.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-3.5 transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)]"
                  >
                    <ArticleThumbnail article={article} />

                    <div className="flex min-w-0 flex-1 flex-col justify-between self-stretch">
                      <div>
                        {article.url ? (
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-start gap-1.5 text-sm font-semibold leading-5 text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
                          >
                            <span className="line-clamp-2 group-hover:underline">
                              {article.title}
                            </span>
                            <ExportOutlined
                              aria-hidden="true"
                              className="mt-1 shrink-0 text-[11px] text-[var(--sm-text-muted)] group-hover:text-[var(--sm-link)]"
                            />
                          </a>
                        ) : (
                          <p className="m-0 line-clamp-2 text-sm font-semibold leading-5 text-[var(--sm-text)]">
                            {article.title}
                          </p>
                        )}
                        {article.description ? (
                          <p className="mt-1 mb-0 line-clamp-2 text-xs leading-5 text-[var(--sm-text-secondary)]">
                            {article.description}
                          </p>
                        ) : null}
                      </div>

                      {article.scope === "local" ||
                      article.sourceName ||
                      publishedLabel ? (
                        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--sm-text-muted)]">
                          {article.scope === "local" ? (
                            <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] border border-emerald-500/35 bg-emerald-500/12 px-2 py-0.5 text-[11px] font-bold uppercase tracking-[0.06em] text-emerald-700 dark:text-emerald-300">
                              <EnvironmentOutlined
                                aria-hidden="true"
                                className="text-[10px]"
                              />
                              {copy.localTag}
                            </span>
                          ) : null}
                          {article.sourceName ? (
                            <span className="truncate font-medium text-[var(--sm-text-secondary)]">
                              {article.sourceName}
                            </span>
                          ) : null}
                          {article.sourceName && publishedLabel ? (
                            <span aria-hidden="true">·</span>
                          ) : null}
                          {publishedLabel ? (
                            <span className="sm-numeral shrink-0">
                              {publishedLabel}
                            </span>
                          ) : null}
                        </div>
                      ) : null}
                    </div>
                  </li>
                );
              })}
            </ul>

            {canToggleExpand ? (
              <div className="mt-3.5 border-t border-[var(--sm-border-subtle)] pt-3">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {expanded
                    ? copy.showFewer
                    : formatMessage(copy.showAll, { count: articles.length })}
                </button>
              </div>
            ) : null}
          </>
        )}
      </div>
    </section>
  );
}
