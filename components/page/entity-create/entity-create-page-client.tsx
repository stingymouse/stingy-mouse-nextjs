"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { RightOutlined, SwapOutlined } from "@ant-design/icons";

import { BrandSavePageClient } from "@/components/page/brand/brand-save-page-client";
import { EventCreatePanel } from "@/components/page/event/event-create-panel";
import { ItemSavePageClient } from "@/components/page/item/item-save-page-client";
import { NewsSavePageClient } from "@/components/page/news/news-save-page-client";
import { ProgramManager } from "@/components/page/program/program-manager";
import { TaxonomyManager } from "@/components/page/taxonomy/taxonomy-manager";
import { RequestPageClient } from "@/components/page/request/request-page-client";
import { SiteSavePageClient } from "@/components/page/site/site-save-page-client";
import { PageIntro } from "@/components/page/shared/page-intro";
import {
  getSaveEditorTypeMeta,
  SaveEditorSteps,
  SaveEditorSurface,
  SaveEditorTitleWithType,
  type SaveEditorEntityType,
} from "@/components/page/shared/save-editor-chrome";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getAdminMessages } from "@/i18n/get-admin-messages";
import { getAppMessages } from "@/i18n/get-app-messages";
import { canModerateEntities } from "@/lib/entity-management";
import { startGlobalLoading } from "@/lib/global-loading-events";

type EntityCreatePageClientProps = {
  initialType?: string | null;
  initialTab?: string;
  initialProgramEditId?: string | null;
};

const SUPPORTED_TYPES = new Set<SaveEditorEntityType>([
  "news",
  "item",
  "brand",
  "site",
  "event",
  "program",
  "item-family",
  "item-category",
  "event",
  "request",
]);

function isSupportedEntityType(
  value: string | null | undefined,
): value is SaveEditorEntityType {
  return Boolean(value && SUPPORTED_TYPES.has(value as SaveEditorEntityType));
}

export function EntityCreatePageClient({
  initialType,
  initialTab,
  initialProgramEditId = null,
}: EntityCreatePageClientProps) {
  const router = useRouter();
  const auth = useAuth();
  const { locale } = useLocale();
  const messages = getAppMessages(locale).entityCreate;
  const saveEditorCopy = getAdminMessages(locale).saveEditor;
  const canManageCatalog = canModerateEntities(auth.profile);
  const canOpenCatalogEditors = Boolean(auth.profile);
  const submissionMode = canManageCatalog ? "manage" : "request";

  const availableTypes = React.useMemo<SaveEditorEntityType[]>(() => {
    const next: SaveEditorEntityType[] = ["news"];
    if (canOpenCatalogEditors) {
      next.push("item", "brand", "site", "event");
    }
    if (canManageCatalog) {
      // Catalog-administration editors live in the same wizard so programs
      // and the taxonomies are managed in one streamlined place.
      next.push("program", "item-family", "item-category");
    }
    if (!canManageCatalog) {
      next.push("request");
    }
    return next;
  }, [canManageCatalog, canOpenCatalogEditors]);

  const rawInitial = initialType ?? initialTab ?? null;
  const resolvedType: SaveEditorEntityType | null =
    isSupportedEntityType(rawInitial) && availableTypes.includes(rawInitial)
      ? rawInitial
      : null;

  const navigateToTypeStep = React.useCallback(() => {
    startGlobalLoading();
    router.push("/entity-create");
  }, [router]);

  const navigateToType = React.useCallback(
    (nextType: SaveEditorEntityType) => {
      startGlobalLoading();
      router.push(`/entity-create/${encodeURIComponent(nextType)}`);
    },
    [router],
  );

  // Step 1: Type selection (skipped automatically whenever a specific type route is opened).
  if (!resolvedType) {
    return (
      <section className="space-y-6">
        <PageIntro
          eyebrow={messages.eyebrow}
          title={messages.title}
          description={messages.description}
        />

        <SaveEditorSurface>
          <SaveEditorSteps currentStep={-1} />

          {!canManageCatalog && auth.profile ? (
            <div className="mb-5 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-tint)]/55 px-4 py-3 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {messages.requestModeNotice}
            </div>
          ) : null}

          <div className="mb-4">
            <h2 className="m-0 text-base font-bold tracking-[-0.01em] text-[var(--sm-text)]">
              {messages.chooseTitle}
            </h2>
            <p className="mt-1 text-sm text-[var(--sm-text-secondary)]">
              {messages.chooseDescription}
            </p>
          </div>

          <div
            className={
              availableTypes.length <= 2
                ? "grid gap-3.5 sm:grid-cols-2"
                : "grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3"
            }
            data-testid="entity-create-type-grid"
          >
            {availableTypes.map((typeKey) => {
              const { Icon } = getSaveEditorTypeMeta(typeKey);
              const typeCopy = saveEditorCopy.types[typeKey];
              const tabTitle = messages.tabs[typeKey];
              const isReviewQueue =
                !canManageCatalog && typeKey !== "news" && typeKey !== "request";

              return (
                <button
                  key={typeKey}
                  type="button"
                  data-testid={`create-type-card-${typeKey}`}
                  onClick={() => navigateToType(typeKey)}
                  className="group flex cursor-pointer flex-col justify-between gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)]/65 p-5 text-left transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--sm-brand-500)]"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] text-base text-[var(--sm-link)] transition group-hover:border-[var(--sm-brand-500)]">
                        <Icon aria-hidden />
                      </span>
                      <span className="rounded-[var(--sm-radius-pill)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--sm-text-secondary)]">
                        {isReviewQueue ? messages.reviewQueueBadge : typeCopy.label}
                      </span>
                    </div>

                    <div>
                      <p className="m-0 text-base font-bold text-[var(--sm-text)] group-hover:text-[var(--sm-link)]">
                        {tabTitle}
                      </p>
                      <p className="m-0 mt-1 text-xs leading-5 text-[var(--sm-text-secondary)]">
                        {typeCopy.shortDescription}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--sm-link)]">
                    <span>{messages.continueToDetails}</span>
                    <RightOutlined aria-hidden="true" className="text-[10px]" />
                  </span>
                </button>
              );
            })}
          </div>

          {!auth.profile && !auth.loading ? (
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-4 py-3 text-xs text-[var(--sm-text-secondary)]">
              <span>{messages.signInUnlockNotice}</span>
              <Link
                href="/login?redirect=%2Fentity-create"
                className="inline-flex min-h-10 items-center rounded-[var(--sm-radius-sm)] px-2 font-semibold text-[var(--sm-link)] hover:underline sm:min-h-0"
              >
                {messages.signInCta}
              </Link>
            </div>
          ) : null}
        </SaveEditorSurface>
      </section>
    );
  }

  const activeTypeCopy = saveEditorCopy.types[resolvedType];
  const activeTitle = messages.tabs[resolvedType];

  return (
    <section className="space-y-6">
      <PageIntro
        eyebrow={messages.eyebrow}
        title={
          <SaveEditorTitleWithType
            title={activeTitle}
            entityType={resolvedType}
            typeLabel={activeTypeCopy.label}
          />
        }
        description={activeTypeCopy.shortDescription}
        aside={
          <button
            type="button"
            onClick={navigateToTypeStep}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] transition hover:border-[var(--sm-brand-500)] hover:bg-[var(--sm-surface-tint)]"
          >
            <SwapOutlined aria-hidden="true" className="text-[11px]" />
            <span>{messages.changeType}</span>
          </button>
        }
        compact
      />

      {resolvedType === "news" ? (
        <NewsSavePageClient
          initialType="news"
          showIntro={false}
          onSelectTypeStep={navigateToTypeStep}
        />
      ) : resolvedType === "item" ? (
        <ItemSavePageClient
          initialType="item"
          showIntro={false}
          submissionMode={submissionMode}
          onSelectTypeStep={navigateToTypeStep}
        />
      ) : resolvedType === "brand" ? (
        <BrandSavePageClient
          showIntro={false}
          submissionMode={submissionMode}
          onSelectTypeStep={navigateToTypeStep}
        />
      ) : resolvedType === "site" ? (
        <SiteSavePageClient
          showIntro={false}
          submissionMode={submissionMode}
          onSelectTypeStep={navigateToTypeStep}
        />
      ) : resolvedType === "event" ? (
        <EventCreatePanel
          embedded
          showIntro={false}
          submissionMode={submissionMode}
          onSelectTypeStep={navigateToTypeStep}
        />
      ) : resolvedType === "program" ? (
        <ProgramManager initialEditId={initialProgramEditId} />
      ) : resolvedType === "item-family" ? (
        <TaxonomyManager kind="family" embedded />
      ) : resolvedType === "item-category" ? (
        <TaxonomyManager kind="category" embedded />
      ) : (
        <RequestPageClient
          initialType="others"
          showIntro={false}
          showHistory={false}
          onSelectTypeStep={navigateToTypeStep}
        />
      )}
    </section>
  );
}
