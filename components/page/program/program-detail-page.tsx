"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { App, Button, Tag } from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  ExportOutlined,
  SettingOutlined,
} from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { AppEmpty } from "@/components/page/shared/app-empty";
import { CatalogRequestModal } from "@/components/page/request/catalog-request-modal";
import { DetailHeroStats } from "@/components/page/shared/detail-hero-stats";
import { EntitySocialActions } from "@/components/page/shared/entity-social-actions";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { ProgramCardMedia } from "@/components/page/program/program-card-media";
import { ProgramDiscussionPanel } from "@/components/page/program/program-discussion-panel";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocaleOrDefault } from "@/components/providers/locale-provider";
import { formatMessage } from "@/i18n/format";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getEntityDetailMessages } from "@/i18n/get-entity-detail-messages";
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
  formatProgramTypeLabel,
  normalizeProgramRecord,
  type ProgramSummary,
} from "@/lib/program-pricing";
import {
  getEntityExperiences,
  resolveEntityId,
  type EntityExperienceBundle,
  type EntityRecord,
} from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";

type ProgramDetailPageProps = {
  programId: string;
};

type ProgramDetailCopy = ReturnType<typeof getProgramMessages>["detail"];

function describeBenefitImpact(
  program: ProgramSummary,
  detailCopy: ProgramDetailCopy,
): string {
  switch (program.benefit_type) {
    case "tax_exempt":
      return detailCopy.impactTaxExempt;
    case "percent_off":
      return program.benefit_value
        ? formatMessage(detailCopy.impactPercentOffValue, {
            value: program.benefit_value,
          })
        : detailCopy.impactPercentOffGeneric;
    case "dollar_off":
      return program.benefit_value
        ? formatMessage(detailCopy.impactDollarOffValue, {
            value: program.benefit_value,
          })
        : detailCopy.impactDollarOffGeneric;
    default:
      return detailCopy.impactInfo;
  }
}

export function ProgramDetailPage({ programId }: ProgramDetailPageProps) {
  const auth = useAuth();
  const locale = useLocaleOrDefault();
  const programCopy = getProgramMessages(locale);
  const requestCopy = getAppMessages(locale).request;
  const shellCopy = getEntityDetailMessages(locale).shell;
  const detailCopy = programCopy.detail;
  const { message } = App.useApp();
  const pathname = usePathname();
  const [program, setProgram] = React.useState<ProgramSummary | null>(null);
  const [experiences, setExperiences] =
    React.useState<EntityExperienceBundle | null>(null);
  const [joined, setJoined] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);
  const [publishing, setPublishing] = React.useState(false);
  const [requestOpen, setRequestOpen] = React.useState(false);
  const canModerate = canModerateEntities(auth.profile);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const [detailResponse, mineResponse, experienceBundle] =
          await Promise.all([
            fetchBackendWithAuth<{ data?: Record<string, unknown> }>(
              `/program/${encodeURIComponent(programId)}`,
            ),
            auth.user
              ? fetchBackendWithAuth<{ data?: Record<string, unknown>[] }>(
                  "/program/mine",
                  {
                    method: "POST",
                    body: JSON.stringify({ offset: 0, num: 100 }),
                  },
                )
              : Promise.resolve(null),
            getEntityExperiences(programId).catch(() => null),
          ]);

        if (cancelled) {
          return;
        }

        const rawDetail = unwrapBackendData(detailResponse);
        setProgram(
          rawDetail && typeof rawDetail === "object"
            ? normalizeProgramRecord(rawDetail)
            : null,
        );
        setExperiences(experienceBundle);

        const rawMine = unwrapBackendData(mineResponse);
        if (Array.isArray(rawMine)) {
          const isJoined = rawMine.some(
            (entry) =>
              resolveEntityId(entry as EntityRecord, "") === programId,
          );
          setJoined(isJoined);
        } else {
          setJoined(false);
        }
      } catch (error) {
        console.error(error);
        if (!cancelled) {
          setProgram(null);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [auth.user, programId]);

  async function handleToggleAssociation() {
    if (!program || !auth.user) {
      return;
    }

    setSaving(true);
    try {
      await fetchBackendWithAuth(
        joined ? "/program/leave" : "/program/join",
        {
          method: "POST",
          body: JSON.stringify({ program_id: program.pkey }),
        },
      );
      setJoined(!joined);
      message.success(
        joined ? detailCopy.removedSuccess : detailCopy.associatedSuccess,
      );
    } catch (error) {
      console.error(error);
      message.error(detailCopy.associationError);
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePublished() {
    if (!program || !canModerate) {
      return;
    }

    const nextPublished = !program.active;
    setPublishing(true);
    try {
      await fetchBackendWithAuth(
        `/program/published/${encodeURIComponent(program.pkey)}`,
        {
          method: "PUT",
          body: JSON.stringify({ published: nextPublished }),
        },
      );
      setProgram((current) =>
        current ? { ...current, active: nextPublished } : current,
      );
      message.success(
        nextPublished
          ? detailCopy.publishedSuccess
          : detailCopy.unpublishedSuccess,
      );
    } catch (error) {
      console.error(error);
      message.error(detailCopy.publishError);
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="sm-card py-12 text-center text-sm text-[var(--sm-text-muted)]">
          {detailCopy.loading}
        </div>
      </section>
    );
  }

  if (!program) {
    return (
      <section className="space-y-4">
        <Link
          href="/programs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sm-link)] hover:underline"
        >
          <ArrowLeftOutlined aria-hidden="true" className="text-xs" />
          {detailCopy.backToAll}
        </Link>
        <div className="sm-card py-12">
          <AppEmpty description={detailCopy.notFound} />
        </div>
      </section>
    );
  }

  const benefitBadge = formatProgramBenefitBadge(program, programCopy.benefits);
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
  const offeringHref =
    program.entity_id && program.offering_name
      ? `${program.entity_type === "b" ? "/brand-detail" : "/site-detail"}/${encodeURIComponent(program.entity_id)}`
      : null;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/programs"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sm-link)] hover:underline"
        >
          <ArrowLeftOutlined aria-hidden="true" className="text-xs" />
          {detailCopy.backToAll}
        </Link>
        {auth.user ? (
          <Link
            href="/user-panel#programs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sm-text-secondary)] transition hover:text-[var(--sm-link)] hover:underline"
          >
            <SettingOutlined aria-hidden="true" />
            {detailCopy.manageAllInSettings}
          </Link>
        ) : null}
      </div>

      <PageIntro
        eyebrow={formatProgramTypeLabel(program.type, programCopy.types)}
        title={program.name}
        media={<ProgramCardMedia program={program} size="lg" priority />}
        subtitle={
          <div className="mt-2 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <Tag
                color={program.type === "membership" ? "gold" : "blue"}
                className="!m-0"
              >
                {typeTagLabel}
              </Tag>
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
              {!program.active ? (
                <Tag color="orange" className="!m-0">
                  {detailCopy.unpublishedTag}
                </Tag>
              ) : null}
              {joined ? (
                <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircleFilled aria-hidden="true" />
                  {detailCopy.associatedWithAccount}
                </span>
              ) : null}
              {offeringHref && program.offering_name ? (
                <span className="text-sm text-[var(--sm-text-secondary)]">
                  {detailCopy.offeredBy}{" "}
                  <Link
                    href={offeringHref}
                    className="font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    {program.offering_name}
                  </Link>
                </span>
              ) : null}
            </div>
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
              badgeClassName="px-2! shadow-none!"
            />
          </div>
        }
        aside={
          <div className="flex flex-wrap items-center gap-2.5">
            <EntitySocialActions
              entityId={program.pkey}
              entityType="program"
              inline
            />
            {safeSignupUrl ? (
              <a
                href={safeSignupUrl}
                target="_blank"
                rel="noreferrer"
                data-button-link="true"
                className="sm-btn-primary inline-flex items-center gap-2 rounded-[var(--sm-radius-md)] px-4 py-2 text-sm font-semibold no-underline shadow-xs transition"
              >
                <span>
                  {program.offering_name
                    ? formatMessage(detailCopy.signUpAt, {
                        offering: program.offering_name,
                      })
                    : detailCopy.signUpForProgram}
                </span>
                <ExportOutlined aria-hidden="true" className="text-xs" />
              </a>
            ) : null}

            {program.active ? (
              auth.user ? (
                <Button
                  type={joined ? "default" : "primary"}
                  loading={saving}
                  onClick={() => void handleToggleAssociation()}
                >
                  {joined ? detailCopy.disassociate : detailCopy.associate}
                </Button>
              ) : (
                <AppButtonLink href={buildLoginHref(pathname)}>
                  {detailCopy.signInToAssociate}
                </AppButtonLink>
              )
            ) : null}
            {canModerate ? (
              <>
                <Button
                  loading={publishing}
                  onClick={() => void handleTogglePublished()}
                >
                  {program.active ? detailCopy.unpublish : detailCopy.publish}
                </Button>
                <AppButtonLink
                  href={`/entity-create/program?edit=${encodeURIComponent(program.pkey)}`}
                  type="default"
                >
                  {detailCopy.editProgram}
                </AppButtonLink>
              </>
            ) : null}
            {auth.user ? (
              <Button onClick={() => setRequestOpen(true)}>
                {requestCopy.requestChange}
              </Button>
            ) : null}
          </div>
        }
        compact
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
        <div className="sm-card space-y-5 p-6">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {detailCopy.whatItIsEyebrow}
            </p>
            <p className="m-0 mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {program.description ?? detailCopy.defaultDescription}
            </p>
          </div>

          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4">
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              {detailCopy.howCalculatedEyebrow}
            </p>
            <p className="m-0 mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {describeBenefitImpact(program, detailCopy)}
            </p>
          </div>
        </div>

        <div className="sm-card space-y-4 p-6">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            {detailCopy.howToSignUpEyebrow}
          </p>

          {program.signup_steps ? (
            <MarkdownContent
              content={program.signup_steps}
              className="max-w-none text-sm text-[var(--sm-text-secondary)]"
            />
          ) : (
            <ol className="m-0 list-decimal space-y-2 pl-5 text-sm leading-6 text-[var(--sm-text-secondary)]">
              <li>
                {detailCopy.step1VisitPrefix}{" "}
                {safeSignupUrl ? (
                  <a
                    href={safeSignupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    {formatMessage(detailCopy.step1OfficialPage, {
                      name: program.name,
                    })}
                  </a>
                ) : (
                  <span>
                    {formatMessage(detailCopy.step1OfficialWebsite, {
                      offering:
                        program.offering_name ??
                        detailCopy.step1RetailerFallback,
                    })}
                  </span>
                )}{" "}
                {formatMessage(detailCopy.step1EnrollSuffix, {
                  name: program.name,
                })}
              </li>
              <li>
                {detailCopy.step2Prefix}{" "}
                <strong>{detailCopy.associate}</strong>{" "}
                {detailCopy.step2Middle} <strong>{program.name}</strong>{" "}
                {detailCopy.step2In}{" "}
                <Link
                  href="/user-panel#programs"
                  className="font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {detailCopy.step2UserSettings}
                </Link>
                .
              </li>
              <li>{detailCopy.step3}</li>
            </ol>
          )}

          {safeSignupUrl ? (
            <div className="pt-2">
              <a
                href={safeSignupUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sm-link)] hover:underline"
              >
                <span>{detailCopy.openOfficialPage}</span>
                <ExportOutlined aria-hidden="true" className="text-xs" />
              </a>
            </div>
          ) : null}
        </div>
      </div>

      <section
        id="discussion"
        aria-label={shellCopy.discussionAria}
        className="sm-card min-w-0 scroll-mt-24 p-4 sm:p-6"
      >
        <ProgramDiscussionPanel
          entityId={program.pkey}
          initialExperiences={experiences}
          initialDiscussionCount={program.comment_count ?? 0}
        />
      </section>

      {requestOpen ? (
        <CatalogRequestModal
          open={requestOpen}
          onClose={() => setRequestOpen(false)}
          initialType="program"
          mode="change"
          targetName={program.name}
          targetContext={
            program.offering_name
              ? `${program.name} (${program.offering_name})`
              : program.name
          }
        />
      ) : null}
    </section>
  );
}
