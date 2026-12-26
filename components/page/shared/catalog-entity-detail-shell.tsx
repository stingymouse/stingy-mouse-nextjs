import type { ComponentProps, ReactNode } from "react";
import { ExportOutlined } from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntityGoogleTrendCard } from "@/components/page/shared/entity-google-trend-card";
import { EntityImageCarousel } from "@/components/page/shared/entity-image-carousel";
import { EntityManagementPanel } from "@/components/page/shared/entity-management-panel";
import { EntityProgramsSection } from "@/components/page/shared/entity-programs-section";
import { EntityRecentArticlesCard } from "@/components/page/shared/entity-recent-articles-card";
import { EntityShareButton } from "@/components/page/shared/entity-share-button";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { UnpublishedEntityOverlay } from "@/components/page/shared/unpublished-entity-overlay";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
import type { SupportedLocale } from "@/i18n/locale";
import type { EntityRecord } from "@/lib/stingy-mouse-api";

type CatalogEntityDetailShellProps = {
  kind: "brand" | "site";
  entityId: string;
  entity: EntityRecord | null;
  title: string;
  images: string[];
  badgeLabel: string;
  countPill?: string | null;
  isPublished: boolean;
  unpublishedMessage: string;
  href?: string | null;
  wikiHref?: string | null;
  crunchbaseHref?: string | null;
  sharePath: string;
  heroStats: ComponentProps<typeof DetailHeroStats>["stats"];
  extraEditorContent: ReactNode;
  trendOption: ComponentProps<typeof EntityGoogleTrendCard>["option"];
  trendData: EntityRecord | null;
  recentArticles: EntityRecord[];
  marketPulseLabel: string;
  emptyTrendMessage: string;
  emptyArticlesMessage: string;
  showInteractivePanels: boolean;
  tabsContent: ReactNode;
  discussionContent: ReactNode;
  locale?: SupportedLocale;
};

export function CatalogEntityDetailShell({
  kind,
  entityId,
  entity,
  title,
  images,
  badgeLabel,
  countPill = null,
  isPublished,
  unpublishedMessage,
  href = null,
  wikiHref = null,
  crunchbaseHref = null,
  sharePath,
  heroStats,
  extraEditorContent,
  trendOption,
  trendData,
  recentArticles,
  marketPulseLabel,
  emptyTrendMessage,
  emptyArticlesMessage,
  showInteractivePanels,
  tabsContent,
  discussionContent,
  locale = "en",
}: CatalogEntityDetailShellProps) {
  const shellCopy = getEntityDetailMessages(locale).shell;
  const dimTargetId = `${kind}-detail-content-${entityId}`;
  const hostname = href ? new URL(href).hostname.replace(/^www\./i, "") : null;
  const hasExternalLinks = Boolean(href || wikiHref || crunchbaseHref);

  return (
    <section className="relative space-y-6 pt-4 sm:pt-6">
      {!isPublished ? (
        <UnpublishedEntityOverlay message={unpublishedMessage} />
      ) : null}

      <header className="sm-card @container min-w-0 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <div
            className="flex min-w-0 flex-1 items-center gap-3 sm:gap-5"
            data-edit-dim={dimTargetId}
          >
            {images.length > 0 ? (
              <EntityImageCarousel
                images={images}
                alt={title}
                fit="contain"
                priority
                className={
                  images.length > 1
                    ? "w-32 shrink-0 sm:w-36"
                    : "w-16 shrink-0 sm:w-24"
                }
                frameClassName="flex aspect-square items-center justify-center rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-white p-2.5 sm:p-3"
              />
            ) : null}
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-tint)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-link)]">
                  {badgeLabel}
                </span>
                {countPill ? (
                  <span className="sm-numeral inline-flex items-center rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--sm-text-secondary)]">
                    {countPill}
                  </span>
                ) : null}
              </div>
              <h1 className="mt-1 text-2xl leading-tight font-semibold tracking-tight wrap-anywhere text-[var(--sm-text)] sm:text-3xl lg:text-4xl">
                {title}
              </h1>
              {hostname ? (
                <p className="mt-1 text-sm wrap-anywhere text-[var(--sm-text-muted)]">
                  {hostname}
                </p>
              ) : null}
            </div>
          </div>

          {hasExternalLinks || showInteractivePanels ? (
            <div
              data-edit-dim={dimTargetId}
              className="flex w-full flex-wrap items-center gap-2 sm:w-auto"
            >
              {href ? (
                <AppButtonLink
                  href={href}
                  target="_blank"
                  type="primary"
                  icon={<ExportOutlined aria-hidden="true" />}
                  className="px-3 sm:px-4"
                >
                  {shellCopy.visitWebsite}
                </AppButtonLink>
              ) : null}
              {wikiHref ? (
                <AppButtonLink
                  href={wikiHref}
                  target="_blank"
                  className="px-3 sm:px-4"
                >
                  {shellCopy.wikipedia}
                </AppButtonLink>
              ) : null}
              {crunchbaseHref ? (
                <AppButtonLink
                  href={crunchbaseHref}
                  target="_blank"
                  className="px-3 sm:px-4"
                >
                  {shellCopy.crunchbase}
                </AppButtonLink>
              ) : null}
              {showInteractivePanels ? (
                <EntityShareButton title={title} path={sharePath} />
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-4 sm:mt-5">
          <div data-edit-dim={dimTargetId}>
            <DetailHeroStats
              stats={heroStats}
              entityId={entityId}
              entityType={kind}
              className="gap-1.5!"
              badgeClassName="px-2! shadow-none!"
            />
          </div>
          {showInteractivePanels ? (
            <div className="flex flex-wrap items-center gap-2">
              <div data-edit-dim={dimTargetId}>
                <EntitySocialActions
                  entityId={entityId}
                  entityType={kind}
                  className="border-0! bg-none! p-0! shadow-none!"
                />
              </div>
              <EntityManagementPanel
                kind={kind}
                entityId={entityId}
                entityTitle={title}
                entity={entity}
                variant="inline"
                editorMode="modal"
                editorClassName="basis-full"
                dimTargetId={dimTargetId}
                extraEditorContent={extraEditorContent}
              />
            </div>
          ) : null}
        </div>

        <EntityProgramsSection entityId={entityId} entityType={kind} />
      </header>

      <section
        aria-label={marketPulseLabel}
        data-edit-dim={dimTargetId}
        className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]"
      >
        <EntityGoogleTrendCard
          option={trendOption}
          trendData={trendData}
          entityTitle={title}
          emptyMessage={emptyTrendMessage}
        />
        <EntityRecentArticlesCard
          articles={recentArticles}
          emptyMessage={emptyArticlesMessage}
        />
      </section>

      <div data-edit-dim={dimTargetId} className="sm-card min-w-0 p-4 sm:p-6">
        {tabsContent}
      </div>

      {showInteractivePanels ? (
        <section
          id="discussion"
          aria-label={shellCopy.discussionAria}
          data-edit-dim={dimTargetId}
          className="sm-card min-w-0 scroll-mt-24 p-4 sm:p-6"
        >
          {discussionContent}
        </section>
      ) : null}
    </section>
  );
}
