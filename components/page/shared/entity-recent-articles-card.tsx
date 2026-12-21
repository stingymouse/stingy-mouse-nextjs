import Link from "next/link";

import { SectionCard } from "@/components/page/shared/section-card";
import { EntityRecord, resolveEntityId } from "@/lib/stingy-mouse-api";

type EntityRecentArticlesCardProps = {
  articles: EntityRecord[];
  emptyMessage: string;
};

export function EntityRecentArticlesCard({
  articles,
  emptyMessage,
}: EntityRecentArticlesCardProps) {
  return (
    <SectionCard>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#5f99a0]">
        Recent News
      </p>
      <div className="mt-4">
        {articles.length > 0 ? (
          <ul className="space-y-4">
            {articles.map((article, index) => {
              const articleTitle =
                "title" in article && typeof article.title === "string"
                  ? article.title
                  : `Article ${index + 1}`;
              const articleUrl =
                "url" in article && typeof article.url === "string" ? article.url : null;
              const isExternal = articleUrl && /^https?:\/\//i.test(articleUrl);
              const articleId = resolveEntityId(article);
              const articleHref = articleId
                ? `/news-detail/${encodeURIComponent(articleId)}`
                : null;

              return (
                <li key={index} className="flex gap-3">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--sm-brand-500)]" />
                  <div className="min-w-0">
                    {isExternal ? (
                      <a
                        href={articleUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-sm font-medium text-slate-900 transition hover:text-[var(--sm-link)]"
                      >
                        {articleTitle}
                      </a>
                    ) : articleHref ? (
                      <Link
                        href={articleHref}
                        className="text-sm font-medium text-slate-900 transition hover:text-[var(--sm-link)]"
                      >
                        {articleTitle}
                      </Link>
                    ) : (
                      <span className="text-sm font-medium text-slate-900">
                        {articleTitle}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex min-h-28 items-center justify-center border border-dashed border-[#cde8e6] bg-[#f7fcfc] px-6 text-center text-sm leading-6 text-slate-500">
            {emptyMessage}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
