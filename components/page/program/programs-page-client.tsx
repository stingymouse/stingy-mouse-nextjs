"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { App, Button, Tag } from "antd";
import {
  CheckCircleFilled,
  ExportOutlined,
  SearchOutlined,
} from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { ProgramCardMedia } from "@/components/page/program/program-card-media";
import { CatalogRequestModal } from "@/components/page/request/catalog-request-modal";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getProgramMessages } from "@/i18n/get-program-messages";
import { buildLoginHref } from "@/lib/auth-redirect";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import { canModerateEntities } from "@/lib/entity-management";
import {
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  normalizeProgramRecord,
  type ProgramSummary,
} from "@/lib/program-pricing";
import { resolveEntityId, type EntityRecord } from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";

type ProgramTypeFilter = "all" | "credit_card" | "membership" | "other";

function stripInlineMarkdownLinks(input: string): string {
  // Linear-time scan to turn "[Label](https://...)" into "Label" for compact plain-text previews.
  let out = "";
  let cursor = 0;
  while (cursor < input.length) {
    const openBracket = input.indexOf("[", cursor);
    if (openBracket === -1) {
      out += input.slice(cursor);
      break;
    }
    const closeBracket = input.indexOf("](", openBracket + 1);
    if (closeBracket === -1) {
      out += input.slice(cursor);
      break;
    }
    const closeParen = input.indexOf(")", closeBracket + 2);
    if (closeParen === -1) {
      out += input.slice(cursor);
      break;
    }
    out += input.slice(cursor, openBracket);
    out += input.slice(openBracket + 1, closeBracket);
    cursor = closeParen + 1;
  }
  return out;
}

export function ProgramsPageClient() {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const requestCopy = getAppMessages(locale).request;
  const { message } = App.useApp();
  const pathname = usePathname();
  const [programs, setPrograms] = React.useState<ProgramSummary[]>([]);
  const [joinedIds, setJoinedIds] = React.useState<Set<string>>(new Set());
  const [loading, setLoading] = React.useState(true);
  const [myOnly, setMyOnly] = React.useState(false);
  const [showUnpublished, setShowUnpublished] = React.useState(false);
  const [typeFilter, setTypeFilter] = React.useState<ProgramTypeFilter>("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [savingId, setSavingId] = React.useState<string | null>(null);
  const [publishingId, setPublishingId] = React.useState<string | null>(null);
  const [requestOpen, setRequestOpen] = React.useState(false);
  const canModerate = canModerateEntities(auth.profile);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const response = await fetchBackendWithAuth<{
          data?: Record<string, unknown>[];
        }>("/program/list", {
          method: "POST",
          body: JSON.stringify({
            offset: 0,
            num: 100,
            active_only: !(canModerate && showUnpublished),
          }),
        });
        const data = unwrapBackendData(response);
        if (!cancelled && Array.isArray(data)) {
          setPrograms(
            data
              .map((item) => normalizeProgramRecord(item))
              .filter((item): item is ProgramSummary => item !== null),
          );
        }

        if (auth.user) {
          const mineResponse = await fetchBackendWithAuth<{
            data?: Record<string, unknown>[];
          }>("/program/mine", {
            method: "POST",
            body: JSON.stringify({ offset: 0, num: 100 }),
          });
          const mineData = unwrapBackendData(mineResponse);
          if (!cancelled && Array.isArray(mineData)) {
            setJoinedIds(
              new Set(
                mineData
                  .map((program) =>
                    resolveEntityId(program as EntityRecord, ""),
                  )
                  .filter(Boolean),
              ),
            );
          }
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [auth.user, canModerate, showUnpublished]);

  const togglePublish = React.useCallback(
    async (program: ProgramSummary) => {
      if (!canModerate) {
        return;
      }
      const nextPublished = !program.active;
      setPublishingId(program.pkey);
      try {
        await fetchBackendWithAuth(
          `/program/published/${encodeURIComponent(program.pkey)}`,
          {
            method: "PUT",
            body: JSON.stringify({ published: nextPublished }),
          },
        );
        setPrograms((current) =>
          !nextPublished && !showUnpublished
            ? current.filter((entry) => entry.pkey !== program.pkey)
            : current.map((entry) =>
                entry.pkey === program.pkey
                  ? { ...entry, active: nextPublished }
                  : entry,
              ),
        );
        message.success(
          nextPublished
            ? programCopy.browse.publishedSuccess
            : programCopy.browse.unpublishedSuccess,
        );
      } catch (error) {
        console.error(error);
        message.error(programCopy.browse.publishError);
      } finally {
        setPublishingId(null);
      }
    },
    [canModerate, message, programCopy.browse, showUnpublished],
  );

  const toggleJoin = React.useCallback(
    async (program: ProgramSummary) => {
      const id = program.pkey;
      if (!id || !auth.user) {
        return;
      }

      const joined = joinedIds.has(id);
      setSavingId(id);
      try {
        await fetchBackendWithAuth(
          joined ? "/program/leave" : "/program/join",
          {
            method: "POST",
            body: JSON.stringify({ program_id: id }),
          },
        );
        setJoinedIds((current) => {
          const next = new Set(current);
          if (joined) {
            next.delete(id);
          } else {
            next.add(id);
          }
          return next;
        });
        message.success(
          joined
            ? programCopy.browse.leftSuccess
            : programCopy.browse.joinedSuccess,
        );
      } catch (error) {
        console.error(error);
        message.error(programCopy.browse.updateError);
      } finally {
        setSavingId(null);
      }
    },
    [auth.user, joinedIds, message, programCopy.browse],
  );

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visiblePrograms = programs.filter((program) => {
    if (myOnly && !joinedIds.has(program.pkey)) {
      return false;
    }
    if (typeFilter !== "all" && program.type !== typeFilter) {
      return false;
    }
    if (normalizedQuery) {
      const haystack = [
        program.name,
        program.offering_name ?? "",
        formatCardNetworkLabel(program.card_network, programCopy.cardNetworks) ?? "",
        program.description ?? "",
        program.signup_steps ?? "",
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }
    return true;
  });

  return (
    <section className="min-w-0 space-y-6">
      <PageIntro
        eyebrow={programCopy.browse.eyebrow}
        title={programCopy.browse.title}
        description={programCopy.browse.description}
        aside={
          auth.user ? (
            <div className="flex flex-wrap items-center gap-2">
              {canModerate ? (
                <AppButtonLink href="/entity-create/program" type="primary">
                  {programCopy.browse.managePrograms}
                </AppButtonLink>
              ) : null}
              <Button onClick={() => setRequestOpen(true)}>
                {requestCopy.requestProgram}
              </Button>
              <AppButtonLink href="/user-panel#programs" type="default">
                {programCopy.browse.manageInSettings}
              </AppButtonLink>
            </div>
          ) : null
        }
        compact
      />

      <div className="sm-card flex flex-col gap-3 p-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type={myOnly ? "default" : "primary"}
            onClick={() => setMyOnly(false)}
          >
            {programCopy.browse.allPrograms}
          </Button>
          {auth.user ? (
            <Button
              type={myOnly ? "primary" : "default"}
              onClick={() => setMyOnly(true)}
            >
              {joinedIds.size > 0
                ? formatMessage(programCopy.browse.myProgramsCount, {
                    count: joinedIds.size,
                  })
                : programCopy.browse.myPrograms}
            </Button>
          ) : null}
          {canModerate ? (
            <Button
              type={showUnpublished ? "primary" : "default"}
              onClick={() => setShowUnpublished((current) => !current)}
            >
              {programCopy.browse.showUnpublished}
            </Button>
          ) : null}

          <div
            className="ml-0 flex flex-wrap items-center gap-1.5 sm:ml-2 sm:border-l sm:border-[var(--sm-border-subtle)] sm:pl-3"
            role="group"
            aria-label={programCopy.browse.filterTypeAriaLabel}
          >
            {(
              [
                ["all", programCopy.types.all],
                ["credit_card", programCopy.types.credit_card],
                ["membership", programCopy.types.membership],
                ["other", programCopy.types.other],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={typeFilter === key}
                onClick={() => setTypeFilter(key)}
                className={[
                  "min-h-9 cursor-pointer rounded-[var(--sm-radius-pill)] border px-3 py-1.5 text-xs font-semibold transition sm:min-h-0 sm:py-1",
                  typeFilter === key
                    ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
                    : "border-[var(--sm-border)] bg-[var(--sm-surface)] text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)]",
                ].join(" ")}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <label className="relative flex items-center sm:w-64">
          <SearchOutlined
            aria-hidden="true"
            className="pointer-events-none absolute left-3 text-xs text-[var(--sm-text-muted)]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={programCopy.browse.searchPlaceholder}
            aria-label={programCopy.browse.searchAriaLabel}
            className="h-10 w-full rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface)] py-1.5 pr-3 pl-8 text-sm text-[var(--sm-text)] placeholder:text-[var(--sm-text-muted)] focus:border-[var(--sm-brand-500)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sm-brand-500)]/40 sm:h-9"
          />
        </label>
      </div>

      {loading ? (
        <div
          aria-busy="true"
          aria-label={programCopy.browse.loading}
          className="grid gap-4 md:grid-cols-2"
        >
          {[0, 1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="sm-card space-y-4 p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row">
                <div className="aspect-[16/10] w-full shrink-0 animate-pulse rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)] sm:w-44" />
                <div className="flex-1 space-y-2.5">
                  <div className="h-5 w-3/4 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
                  <div className="h-4 w-1/2 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
                  <div className="h-3.5 w-full animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
                  <div className="h-3.5 w-5/6 animate-pulse rounded bg-[var(--sm-surface-subtle)]" />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : visiblePrograms.length === 0 ? (
        <div className="sm-card py-12">
          <AppEmpty
            description={
              myOnly && auth.user
                ? programCopy.browse.emptyJoined
                : programCopy.browse.emptyAll
            }
          />
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {visiblePrograms.map((program) => {
            const joined = joinedIds.has(program.pkey);
            const benefitBadge = formatProgramBenefitBadge(
              program,
              programCopy.benefits,
            );
            const cardNetworkLabel = formatCardNetworkLabel(
              program.card_network,
              programCopy.cardNetworks,
            );
            const typeTagLabel =
              program.type === "credit_card"
                ? programCopy.types.credit_card
                : program.type === "membership"
                  ? programCopy.types.membership
                  : programCopy.types.other;
            const safeSignupUrl = toSafeHttpUrl(program.signup_url);

            return (
              <article
                key={program.pkey}
                className="sm-card group flex min-w-0 flex-col justify-between gap-4 overflow-hidden p-4 transition hover:border-[var(--sm-border-strong)] hover:shadow-[var(--sm-shadow-hover)] sm:p-5"
              >
                <div className="min-w-0 space-y-3.5">
                  <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-start">
                    <Link
                      href={`/programs/${encodeURIComponent(program.pkey)}`}
                      aria-label={program.name}
                      className="block w-full min-w-0 shrink-0 sm:w-auto"
                    >
                      <ProgramCardMedia
                        program={program}
                        size="md"
                        className="group-hover:border-[var(--sm-border-strong)]"
                      />
                    </Link>

                    <div className="min-w-0 flex-1 space-y-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <h2 className="m-0 min-w-0 text-base font-bold leading-snug wrap-anywhere text-[var(--sm-text)]">
                          <Link
                            href={`/programs/${encodeURIComponent(program.pkey)}`}
                            className="text-inherit no-underline transition hover:text-[var(--sm-link)] hover:underline"
                          >
                            {program.name}
                          </Link>
                        </h2>
                        {!program.active ? (
                          <Tag color="orange" className="!m-0">
                            {programCopy.browse.unpublishedTag}
                          </Tag>
                        ) : null}
                        {joined ? (
                          <span className="inline-flex shrink-0 items-center gap-1 rounded-[var(--sm-radius-pill)] bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                            <CheckCircleFilled aria-hidden="true" />
                            {programCopy.browse.associated}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {program.type ? (
                          <Tag
                            color={
                              program.type === "membership" ? "gold" : "blue"
                            }
                            className="!m-0"
                          >
                            {typeTagLabel}
                          </Tag>
                        ) : null}
                        {cardNetworkLabel ? (
                          <Tag color="cyan" className="!m-0">
                            {cardNetworkLabel}
                          </Tag>
                        ) : null}
                        {benefitBadge ? (
                          <Tag color="green" className="!m-0">
                            {benefitBadge}
                          </Tag>
                        ) : null}
                      </div>

                      {program.description ? (
                        <p className="m-0 line-clamp-3 text-sm leading-6 text-[var(--sm-text-secondary)]">
                          {program.description}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {program.signup_steps ? (
                    <div className="min-w-0 rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] px-3.5 py-2.5">
                      <p className="m-0 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--sm-text-muted)]">
                        {programCopy.browse.howToSignUp}
                      </p>
                      <p className="m-0 mt-1 line-clamp-2 whitespace-pre-line break-words text-xs leading-5 text-[var(--sm-text-secondary)]">
                        {stripInlineMarkdownLinks(program.signup_steps)}
                      </p>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--sm-border-subtle)] pt-3">
                  <div className="flex flex-wrap items-center gap-3 text-sm">
                    {program.offering_name && program.entity_id ? (
                      <Link
                        href={`${program.entity_type === "b" ? "/brand-detail" : "/site-detail"}/${encodeURIComponent(program.entity_id)}`}
                        className="font-semibold text-[var(--sm-link)] hover:underline"
                      >
                        {program.offering_name}
                      </Link>
                    ) : (
                      <span className="text-[var(--sm-text-muted)]">
                        {programCopy.browse.offeringUnavailable}
                      </span>
                    )}
                    <DetailHeroStats
                      stats={[
                        {
                          label: "likes",
                          value: (program.like_count ?? 0).toLocaleString(),
                          kind: "likes",
                        },
                        {
                          label: "comments",
                          value: (program.comment_count ?? 0).toLocaleString(),
                          kind: "comments",
                        },
                      ]}
                      entityId={program.pkey}
                      entityType="program"
                      className="gap-1.5!"
                      badgeClassName="px-2! py-0.5! shadow-none!"
                    />
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canModerate ? (
                      <>
                        <Button
                          size="small"
                          loading={publishingId === program.pkey}
                          onClick={() => void togglePublish(program)}
                        >
                          {program.active
                            ? programCopy.browse.unpublish
                            : programCopy.browse.publish}
                        </Button>
                        <AppButtonLink
                          href={`/entity-create/program?edit=${encodeURIComponent(program.pkey)}`}
                          size="small"
                          type="default"
                        >
                          {programCopy.browse.edit}
                        </AppButtonLink>
                      </>
                    ) : null}
                    {safeSignupUrl ? (
                      <a
                        href={safeSignupUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex min-h-9 items-center gap-1 rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--sm-link)] no-underline transition hover:border-[var(--sm-brand-500)] sm:min-h-0 sm:px-2.5 sm:py-1"
                      >
                        <span>{programCopy.browse.signUp}</span>
                        <ExportOutlined aria-hidden="true" className="text-[11px]" />
                      </a>
                    ) : null}
                    {program.active ? (
                      auth.user ? (
                        <Button
                          size="small"
                          type={joined ? "default" : "primary"}
                          loading={savingId === program.pkey}
                          onClick={() => void toggleJoin(program)}
                        >
                          {joined
                            ? programCopy.browse.leave
                            : programCopy.browse.join}
                        </Button>
                      ) : (
                        <AppButtonLink
                          href={buildLoginHref(pathname)}
                          size="small"
                        >
                          {programCopy.browse.join}
                        </AppButtonLink>
                      )
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {requestOpen ? (
        <CatalogRequestModal
          open={requestOpen}
          onClose={() => setRequestOpen(false)}
          initialType="program"
          mode="add"
        />
      ) : null}
    </section>
  );
}
