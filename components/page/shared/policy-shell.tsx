"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";

type PolicyShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  updatedAt: string;
  children: React.ReactNode;
};

export function PolicyShell({
  eyebrow,
  title,
  description,
  updatedAt,
  children,
}: PolicyShellProps) {
  const pathname = usePathname() ?? "";
  const { locale } = useLocale();
  const messages = getAppMessages(locale).policyShell;
  const policyLinks = [
    { label: messages.links.privacy, href: "/privacy" },
    { label: messages.links.terms, href: "/terms" },
    { label: messages.links.cookies, href: "/cookies" },
  ];

  return (
    <section data-component="PolicyShell" className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="sm-hero px-6 py-7 sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-[var(--sm-link)]">
            {eyebrow}
          </p>
          <h1 className="mt-2.5 max-w-3xl text-3xl font-semibold tracking-tight text-[var(--sm-text)] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3.5 max-w-3xl text-base leading-7 text-[var(--sm-text-secondary)]">
            {description}
          </p>
        </div>

        <aside className="sm-card px-6 py-7">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--sm-text-muted)]">
            {messages.centerTitle}
          </p>
          <p className="mt-2.5 text-sm leading-6 text-[var(--sm-text-secondary)]">
            {messages.lastUpdated} {updatedAt}
          </p>
          <nav aria-label={messages.centerTitle} className="mt-5 flex flex-col gap-2.5">
            {policyLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? "page" : undefined}
                  className={[
                    "flex min-h-11 items-center rounded-[var(--sm-radius-md)] border px-4 py-2.5 text-sm transition",
                    active
                      ? "border-[var(--sm-brand-500)] bg-[var(--sm-surface-tint)] font-semibold text-[var(--sm-link)]"
                      : "border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] font-medium text-[var(--sm-text-secondary)] hover:border-[var(--sm-border-strong)] hover:text-[var(--sm-text)]",
                  ].join(" ")}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </aside>
      </div>

      <article className="sm-card px-6 py-7 sm:px-8">
        <div className="policy-prose max-w-none">{children}</div>
      </article>
    </section>
  );
}
