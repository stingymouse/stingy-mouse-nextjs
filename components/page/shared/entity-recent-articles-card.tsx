"use client";

import { useState } from "react";
import { ExportOutlined } from "@ant-design/icons";
import Link from "next/link";

import { formatRelativeDate } from "@/components/page/shared/entity-detail-format";
import { SectionCard } from "@/components/page/shared/section-card";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import { EntityRecord, formatDateLabel, resolveEntityId } from "@/lib/stingy-mouse-api";

type EntityRecentArticlesCardProps = {
  articles: EntityRecord[];
  emptyMessage: string;
  eyebrow?: string;
  title?: string;
  initialVisibleCount?: number;
};

function readArticleSource(article: EntityRecord, articleUrl: string | null) {
  if ("source" in article) {
    const source = article.source;
    if (typeof source === "string" && source.trim()) {
      return source.trim();
    }
    if (
      typeof source === "object" &&
      source &&
      "name" in source &&
      typeof (source as { name?: unknown }).name === "string" &&
      (source as { name: string }).name.trim()
    ) {
      return (source as { name: string }).name.trim();
    }
  }

  if (articleUrl) {
    try {
      return new URL(articleUrl).hostname.replace(/^www\./i, "");
    } catch {
      return null;
    }
  }

  return null;
}

function readArticleDate(article: EntityRecord) {
  const candidates = ["publishedAt", "published_at", "published_date", "date", "created_at"];
  for (const key of candidates) {
    const value = article[key];
    if (typeof value === "string" && value.trim()) {
      return formatRelativeDate(value) ?? formatDateLabel(value);
    }
  }

  return null;
}

export function EntityRecentArticlesCard({
  articles,
  emptyMessage,
  eyebrow,
  title,
  initialVisibleCount = 5,
}: EntityRecentArticlesCardProps) {
  const locale = useLocaleOrDefault();
  const articlesCopy = getEntityDetailMessages(locale).recentArticles;
  const resolvedEyebrow = eyebrow ?? articlesCopy.eyebrow;
  const resolvedTitle = title ?? articlesCopy.title;
  const [expanded, setExpanded] = useState(false);
  const canToggle = articles.length > initialVisibleCount;
  const visibleArticles = expanded ? articles : articles.slice(0, initialVisibleCount);

  return (
    <SectionCard className="flex h-full flex-col bg-[var(--sm-surface)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-link)]">
            {resolvedEyebrow}
          </p>
          <h3 className="mt-1 text-base font-semibold text-[var(--sm-text)]">{resolvedTitle}</h3>
        </div>
        {articles.length > 0 ? (
          <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--sm-text-secondary)]">
            {formatMessage(
              articles.length === 1
                ? articlesCopy.articleSingular
                : articlesCopy.articlePlural,
              { count: articles.length },
            )}
          </span>
        ) : null}
      </div>

      <div className="mt-4 flex-1">
        {visibleArticles.length > 0 ? (
          <ul className="divide-y divide-[var(--sm-border-subtle)]">
            {visibleArticles.map((article, index) => {
              const articleTitle =
                "title" in article && typeof article.title === "string"
                  ? article.title
                  : formatMessage(articlesCopy.articleFallback, {
                      index: index + 1,
                    });
              const articleUrl =
                "url" in article && typeof article.url === "string" ? article.url : null;
              const isExternal = Boolean(articleUrl && /^https?:\/\//i.test(articleUrl));
              const articleId = resolveEntityId(article, "");
              const articleHref = articleId
                ? `/news-detail/${encodeURIComponent(articleId)}`
                : null;
              const sourceLabel = readArticleSource(article, isExternal ? articleUrl : null);
              const publishedLabel = readArticleDate(article);

              return (
                <li
                  key={articleUrl || articleId || `${articleTitle}-${index}`}
                  className="py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sm-brand-500)]"
                    />
                    <div className="min-w-0 flex-1">
                      {isExternal && articleUrl ? (
                        <a
                          href={articleUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="group inline-flex items-start gap-1.5 text-sm leading-5 font-medium wrap-anywhere text-[var(--sm-text)] transition hover:text-[var(--sm-link)]"
                        >
                          <span className="group-hover:underline">{articleTitle}</span>
                          <ExportOutlined
                            aria-hidden="true"
                            className="mt-1 shrink-0 text-[11px] text-[var(--sm-text-muted)] group-hover:text-[var(--sm-link)]"
                          />
                        </a>
                      ) : articleHref ? (
                        <Link
                          href={articleHref}
                          className="text-sm leading-5 font-medium wrap-anywhere text-[var(--sm-text)] transition hover:text-[var(--sm-link)] hover:underline"
                        >
                          {articleTitle}
                        </Link>
                      ) : (
                        <span className="text-sm leading-5 font-medium wrap-anywhere text-[var(--sm-text)]">
                          {articleTitle}
                        </span>
                      )}

                      {sourceLabel || publishedLabel ? (
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[var(--sm-text-muted)]">
                          {sourceLabel ? (
                            <span className="font-medium text-[var(--sm-text-secondary)]">
                              {sourceLabel}
                            </span>
                          ) : null}
                          {sourceLabel && publishedLabel ? <span aria-hidden="true">·</span> : null}
                          {publishedLabel ? <span>{publishedLabel}</span> : null}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex min-h-36 items-center justify-center rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 text-center text-sm leading-6 text-[var(--sm-text-muted)]">
            {emptyMessage}
          </div>
        )}
      </div>

      {canToggle ? (
        <div className="mt-3 border-t border-[var(--sm-border-subtle)] pt-3">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="cursor-pointer text-xs font-semibold text-[var(--sm-link)] hover:underline"
          >
            {expanded
              ? articlesCopy.showFewer
              : formatMessage(articlesCopy.showAll, { count: articles.length })}
          </button>
        </div>
      ) : null}
    </SectionCard>
  );
}
