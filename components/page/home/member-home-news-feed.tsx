"use client";

import {
  ExportOutlined,
  ReloadOutlined,
  ShopOutlined,
  ShoppingOutlined,
  TagOutlined,
} from "@ant-design/icons";
import { Button, Input, Skeleton } from "antd";
import React from "react";

import type {
  NewsTopicChip,
  NewsTopicKind,
} from "@/components/page/home/member-home-helpers";
import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { formatRelativeDate } from "@/components/page/shared/entity-detail-format";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import type { SupportedLocale } from "@/i18n/locale";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { formatDateLabel } from "@/lib/stingy-mouse-api";
import { cn } from "@/lib/utils";

type ExternalNewsArticle = {
  title: string;
  description: string | null;
  url: string | null;
  sourceName: string | null;
  publishedAt: string | null;
};

type NewsFetchResult = {
  keyword: string;
  version: number;
  articles: ExternalNewsArticle[];
  unavailable: boolean;
};

type MemberHomeNewsFeedProps = {
  topics: NewsTopicChip[];
  dashboardLoading?: boolean;
  locale: SupportedLocale;
  eyebrow?: string;
  title?: string;
  description?: string;
  emptyNoTopics?: string;
  sectionId?: string;
};

const INITIAL_VISIBLE_ARTICLES = 6;

function normalizeArticles(payload: unknown): ExternalNewsArticle[] {
  const unwrapped = unwrapBackendData<unknown>(payload);
  const root =
    unwrapped && typeof unwrapped === "object"
      ? (unwrapped as Record<string, unknown>)
      : null;
  const rawArticles = Array.isArray(root?.articles) ? root.articles : [];

  const result: ExternalNewsArticle[] = [];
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

    const rawUrl = typeof rec.url === "string" ? rec.url.trim() : "";
    const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : null;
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

    result.push({
      title,
      description,
      url,
      sourceName,
      publishedAt,
    });
  }

  return result;
}

function TopicKindIcon({ kind }: { kind: NewsTopicKind }) {
  if (kind === "brand") {
    return <TagOutlined aria-hidden="true" className="text-[11px]" />;
  }
  if (kind === "site") {
    return <ShopOutlined aria-hidden="true" className="text-[11px]" />;
  }
  return <ShoppingOutlined aria-hidden="true" className="text-[11px]" />;
}

export function MemberHomeNewsFeed({
  topics,
  dashboardLoading = false,
  locale,
  eyebrow,
  title,
  description,
  emptyNoTopics,
  sectionId = "news-feed",
}: MemberHomeNewsFeedProps) {
  const copy = getAppMessages(locale).home.member.newsFeed;
  const resolvedEyebrow = eyebrow ?? copy.eyebrow;
  const resolvedTitle = title ?? copy.title;
  const resolvedDescription = description ?? copy.description;
  const resolvedEmptyNoTopics = emptyNoTopics ?? copy.emptyNoTopics;
  const [selectedKeyword, setSelectedKeyword] = React.useState<string | null>(
    null,
  );
  const [searchInput, setSearchInput] = React.useState("");
  const [refreshVersion, setRefreshVersion] = React.useState(0);
  const [expanded, setExpanded] = React.useState(false);
  const [result, setResult] = React.useState<NewsFetchResult | null>(null);
  const [cache, setCache] = React.useState<Record<string, ExternalNewsArticle[]>>({});

  const activeKeyword = React.useMemo(() => {
    if (selectedKeyword && selectedKeyword.trim()) {
      return selectedKeyword.trim();
    }
    return topics[0]?.keyword ?? null;
  }, [selectedKeyword, topics]);

  const cacheKey = activeKeyword ? activeKeyword.toLowerCase() : null;
  const cachedArticles =
    refreshVersion === 0 && cacheKey && cacheKey in cache
      ? cache[cacheKey]
      : undefined;

  React.useEffect(() => {
    if (dashboardLoading || !activeKeyword || cachedArticles !== undefined) {
      return;
    }

    const targetKey = activeKeyword.toLowerCase();
    let cancelled = false;
    fetchBackendWithAuth<Record<string, unknown>>(
      `/news?keyword=${encodeURIComponent(activeKeyword)}`,
    )
      .then((payload) => {
        if (cancelled) return;
        const nextArticles = normalizeArticles(payload);
        setCache((prev) => ({ ...prev, [targetKey]: nextArticles }));
        setResult({
          keyword: activeKeyword,
          version: refreshVersion,
          articles: nextArticles,
          unavailable: false,
        });
      })
      .catch(() => {
        if (cancelled) return;
        setResult({
          keyword: activeKeyword,
          version: refreshVersion,
          articles: [],
          unavailable: true,
        });
      });

    return () => {
      cancelled = true;
    };
  }, [activeKeyword, cachedArticles, dashboardLoading, refreshVersion]);

  const isCurrentResult =
    Boolean(activeKeyword) &&
    result?.keyword === activeKeyword &&
    result?.version === refreshVersion;
  const hasData = cachedArticles !== undefined || isCurrentResult;
  const fetching = !dashboardLoading && Boolean(activeKeyword) && !hasData;
  const articles = cachedArticles ?? (isCurrentResult ? result.articles : []);
  const unavailable =
    cachedArticles === undefined && isCurrentResult ? result.unavailable : false;
  const visibleArticles = expanded
    ? articles
    : articles.slice(0, INITIAL_VISIBLE_ARTICLES);
  const canToggleExpand = articles.length > INITIAL_VISIBLE_ARTICLES;

  function selectTopic(keyword: string) {
    setSelectedKeyword(keyword);
    setRefreshVersion(0);
    setExpanded(false);
  }

  function handleSearch(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) {
      setSelectedKeyword(null);
      setRefreshVersion(0);
      setExpanded(false);
      return;
    }
    selectTopic(trimmed);
  }

  function handleRefresh() {
    if (!activeKeyword) return;
    const targetKey = activeKeyword.toLowerCase();
    setCache((prev) => {
      if (!(targetKey in prev)) return prev;
      const next = { ...prev };
      delete next[targetKey];
      return next;
    });
    setRefreshVersion((prev) => prev + 1);
  }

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
          </div>
          <p className="mt-1 mb-0 text-sm text-[var(--sm-text-secondary)]">
            {resolvedDescription}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Input.Search
            allowClear
            size="small"
            value={searchInput}
            placeholder={copy.searchPlaceholder}
            aria-label={copy.searchPlaceholder}
            onChange={(event) => {
              const next = event.target.value;
              setSearchInput(next);
              if (!next.trim() && selectedKeyword) {
                setSelectedKeyword(null);
                setRefreshVersion(0);
              }
            }}
            onSearch={handleSearch}
            className="w-48 sm:w-56"
          />
          {activeKeyword ? (
            <Button
              size="small"
              icon={<ReloadOutlined aria-hidden="true" />}
              loading={fetching}
              onClick={handleRefresh}
            >
              {copy.refresh}
            </Button>
          ) : null}
        </div>
      </div>

      {topics.length > 0 ? (
        <div
          role="group"
          aria-label={resolvedTitle}
          className="mt-4 flex flex-wrap items-center gap-1.5"
        >
          {topics.map((topic) => {
            const active =
              activeKeyword?.toLowerCase() === topic.keyword.toLowerCase();
            return (
              <button
                key={topic.key}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  setSearchInput("");
                  selectTopic(topic.keyword);
                }}
                className={cn(
                  "inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-pill)] border px-3 py-1 text-xs font-semibold transition",
                  active
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                )}
              >
                <TopicKindIcon kind={topic.kind} />
                <span className="max-w-[12rem] truncate">{topic.keyword}</span>
              </button>
            );
          })}
        </div>
      ) : null}

      <div className="mt-5">
        {dashboardLoading || fetching ? (
          <Skeleton active paragraph={{ rows: 4 }} />
        ) : !activeKeyword ? (
          <div className="flex min-h-[170px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-6">
            <AppEmpty description={resolvedEmptyNoTopics}>
              <AppButtonLink href="/brand-list" size="small">
                {copy.browseBrandsCta}
              </AppButtonLink>
            </AppEmpty>
          </div>
        ) : unavailable ? (
          <div className="flex min-h-[150px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 py-5 text-center text-sm text-[var(--sm-text-muted)]">
            {copy.unavailable}
          </div>
        ) : visibleArticles.length === 0 ? (
          <div className="flex min-h-[150px] items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-5">
            <AppEmpty
              description={formatMessage(copy.emptyForTopic, {
                topic: activeKeyword,
              })}
            />
          </div>
        ) : (
          <>
            <ul className="m-0 grid list-none gap-3 p-0 md:grid-cols-2">
              {visibleArticles.map((article, index) => {
                const publishedLabel = article.publishedAt
                  ? formatRelativeDate(article.publishedAt) ??
                    formatDateLabel(article.publishedAt)
                  : null;
                return (
                  <li
                    key={article.url ?? `${article.title}-${index}`}
                    className="flex flex-col justify-between rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] p-4 transition hover:border-[var(--sm-border-strong)] hover:bg-[var(--sm-surface)]"
                  >
                    <div>
                      {article.url ? (
                        <a
                          href={article.url}
                          target="_blank"
                          rel="noreferrer"
                          className="group inline-flex items-start gap-1.5 text-sm font-semibold leading-5 text-[var(--sm-text)] no-underline transition hover:text-[var(--sm-link)]"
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
                        <p className="mt-1.5 mb-0 line-clamp-2 text-xs leading-5 text-[var(--sm-text-secondary)]">
                          {article.description}
                        </p>
                      ) : null}
                    </div>

                    {article.sourceName || publishedLabel ? (
                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--sm-text-muted)]">
                        {article.sourceName ? (
                          <span className="font-medium text-[var(--sm-text-secondary)]">
                            {article.sourceName}
                          </span>
                        ) : null}
                        {article.sourceName && publishedLabel ? (
                          <span aria-hidden="true">·</span>
                        ) : null}
                        {publishedLabel ? (
                          <span className="sm-numeral">{publishedLabel}</span>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            {canToggleExpand ? (
              <div className="mt-3 border-t border-[var(--sm-border-subtle)] pt-3">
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
