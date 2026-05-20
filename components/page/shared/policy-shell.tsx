"use client";

import Link from "next/link";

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
  const { locale } = useLocale();
  const messages = getAppMessages(locale).policyShell;
  const policyLinks = [
    { label: messages.links.privacy, href: "/privacy" },
    { label: messages.links.terms, href: "/terms" },
    { label: messages.links.cookies, href: "/cookies" },
  ];

  return (
    <section data-component="PolicyShell" className="space-y-8">
      <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="border border-[#cfe8e8] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.06)] sm:px-8">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
            {eyebrow}
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-slate-900">
            {title}
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">
            {description}
          </p>
        </div>

        <aside className="border border-[#cfe8e8] bg-white px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.06)]">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-400">
            {messages.centerTitle}
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            {messages.lastUpdated} {updatedAt}
          </p>
          <div className="mt-6 flex flex-col gap-3">
            {policyLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border border-slate-200 px-4 py-3 text-sm font-medium text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
              >
                {link.label}
              </Link>
            ))}
          </div>
        </aside>
      </div>

      <article className="border border-[#cfe8e8] bg-white px-6 py-8 shadow-[0_20px_50px_rgba(15,23,42,0.06)] sm:px-8">
        <div className="policy-prose max-w-none">{children}</div>
      </article>
    </section>
  );
}
