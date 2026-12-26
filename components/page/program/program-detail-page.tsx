"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { App, Button, Empty, Tag } from "antd";
import {
  ArrowLeftOutlined,
  CheckCircleFilled,
  ExportOutlined,
  SettingOutlined,
} from "@ant-design/icons";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { MarkdownContent } from "@/components/page/shared/markdown-content";
import { PageIntro } from "@/components/page/shared/page-intro";
import { useAuth } from "@/components/providers/auth-provider";
import { buildLoginHref } from "@/lib/auth-redirect";
import {
  fetchBackendWithAuth,
  unwrapBackendData,
} from "@/lib/auth-backend-client";
import {
  formatCardNetworkLabel,
  formatProgramBenefitBadge,
  formatProgramTypeLabel,
  normalizeProgramRecord,
  type ProgramSummary,
} from "@/lib/program-pricing";
import { resolveEntityId, type EntityRecord } from "@/lib/stingy-mouse-api";
import { toSafeHttpUrl } from "@/lib/utils";

type ProgramDetailPageProps = {
  programId: string;
};

function describeBenefitImpact(program: ProgramSummary): string {
  switch (program.benefit_type) {
    case "tax_exempt":
      return "When associated with your account, StingyMouse estimates $0 sales tax on matching deals and highlights how much estimated tax you save based on your ZIP code.";
    case "percent_off":
      return program.benefit_value
        ? `When associated with your account, StingyMouse automatically previews ${program.benefit_value}% off matching deals and reminds you to use this program at checkout.`
        : "Applies a percentage discount on matching deals when associated with your account.";
    case "dollar_off":
      return program.benefit_value
        ? `When associated with your account, StingyMouse automatically deducts $${program.benefit_value} from matching deal prices and reminds you to use this program at checkout.`
        : "Applies a flat dollar discount on matching deals when associated with your account.";
    default:
      return "Associating this program tags matching deals with a checkout reminder so you never miss your perks.";
  }
}

export function ProgramDetailPage({ programId }: ProgramDetailPageProps) {
  const auth = useAuth();
  const { message } = App.useApp();
  const pathname = usePathname();
  const [program, setProgram] = React.useState<ProgramSummary | null>(null);
  const [joined, setJoined] = React.useState(false);
  const [loading, setLoading] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;

    void (async () => {
      setLoading(true);
      try {
        const [detailResponse, mineResponse] = await Promise.all([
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

  const handleToggleAssociation = React.useCallback(async () => {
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
        joined
          ? "Removed program from your account."
          : "Associated program with your account.",
      );
    } catch (error) {
      console.error(error);
      message.error("We couldn't update your program association.");
    } finally {
      setSaving(false);
    }
  }, [auth.user, joined, message, program]);

  if (loading) {
    return (
      <section className="space-y-4">
        <div className="sm-card py-12 text-center text-sm text-[var(--sm-text-muted)]">
          Loading program details…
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
          Back to all programs
        </Link>
        <div className="sm-card py-12">
          <Empty description="We couldn't find that program." />
        </div>
      </section>
    );
  }

  const benefitBadge = formatProgramBenefitBadge(program);
  const cardNetworkLabel = formatCardNetworkLabel(program.card_network);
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
          Back to all programs
        </Link>
        {auth.user ? (
          <Link
            href="/user-panel#programs"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--sm-text-secondary)] transition hover:text-[var(--sm-link)] hover:underline"
          >
            <SettingOutlined aria-hidden="true" />
            Manage all programs in User Settings
          </Link>
        ) : null}
      </div>

      <PageIntro
        eyebrow={formatProgramTypeLabel(program.type)}
        title={program.name}
        subtitle={
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Tag
              color={program.type === "membership" ? "gold" : "blue"}
              className="!m-0"
            >
              {program.type.replace("_", " ")}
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
            {joined ? (
              <span className="inline-flex items-center gap-1 rounded-[var(--sm-radius-pill)] bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircleFilled aria-hidden="true" />
                Associated with your account
              </span>
            ) : null}
            {offeringHref && program.offering_name ? (
              <span className="text-sm text-[var(--sm-text-secondary)]">
                Offered by{" "}
                <Link
                  href={offeringHref}
                  className="font-semibold text-[var(--sm-link)] hover:underline"
                >
                  {program.offering_name}
                </Link>
              </span>
            ) : null}
          </div>
        }
        aside={
          <div className="flex flex-wrap items-center gap-2.5">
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
                    ? `Sign up at ${program.offering_name}`
                    : "Sign up for program"}
                </span>
                <ExportOutlined aria-hidden="true" className="text-xs" />
              </a>
            ) : null}

            {auth.user ? (
              <Button
                type={joined ? "default" : "primary"}
                loading={saving}
                onClick={() => void handleToggleAssociation()}
              >
                {joined ? "Disassociate program" : "Associate with my account"}
              </Button>
            ) : (
              <AppButtonLink href={buildLoginHref(pathname)}>
                Sign in to associate
              </AppButtonLink>
            )}
          </div>
        }
        compact
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
        <div className="sm-card space-y-5 p-6">
          <div>
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              What this program is
            </p>
            <p className="m-0 mt-2 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {program.description ??
                "Use this store or brand program to unlock extra perks on qualifying purchases."}
            </p>
          </div>

          <div className="rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4">
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
              How StingyMouse calculates your savings
            </p>
            <p className="m-0 mt-1.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
              {describeBenefitImpact(program)}
            </p>
          </div>
        </div>

        <div className="sm-card space-y-4 p-6">
          <p className="m-0 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--sm-text-muted)]">
            How to sign up & use it
          </p>

          {program.signup_steps ? (
            <MarkdownContent
              content={program.signup_steps}
              className="max-w-none text-sm text-[var(--sm-text-secondary)]"
            />
          ) : (
            <ol className="m-0 list-decimal space-y-2 pl-5 text-sm leading-6 text-[var(--sm-text-secondary)]">
              <li>
                Visit{" "}
                {safeSignupUrl ? (
                  <a
                    href={safeSignupUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-[var(--sm-link)] hover:underline"
                  >
                    the official {program.name} sign-up page
                  </a>
                ) : (
                  <span>
                    {program.offering_name ?? "the retailer"}&apos;s official
                    website
                  </span>
                )}{" "}
                and enroll in {program.name}.
              </li>
              <li>
                Click <strong>Associate with my account</strong> on this page or
                select <strong>{program.name}</strong> in{" "}
                <Link
                  href="/user-panel#programs"
                  className="font-semibold text-[var(--sm-link)] hover:underline"
                >
                  User Settings
                </Link>
                .
              </li>
              <li>
                StingyMouse will automatically show your adjusted price and
                checkout reminder on every matching deal.
              </li>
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
                <span>Open official sign-up page</span>
                <ExportOutlined aria-hidden="true" className="text-xs" />
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
