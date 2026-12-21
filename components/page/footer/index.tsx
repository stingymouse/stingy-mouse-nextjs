"use client";

import Image from "next/image";
import Link from "next/link";

import { AppVersionIndicator } from "@/components/page/footer/app-version-indicator";
import { useLocale } from "@/components/providers/locale-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getFooterSections } from "@/lib/navigation";

export default function GlobalFooter() {
  const { locale } = useLocale();
  const messages = getCommonMessages(locale);
  const homeMessages = getAppMessages(locale).home;
  const footerSections = getFooterSections(locale);

  return (
    <footer
      style={{
        background: "var(--sm-footer-bg)",
        borderTopColor: "var(--sm-footer-border)",
        color: "var(--sm-footer-text)",
      }}
      className="relative mt-16 border-t"
    >
      <div
        aria-hidden="true"
        style={{ background: "var(--sm-header-shimmer)" }}
        className="h-[3px] w-full opacity-95"
      />
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))]">
          <div className="space-y-4">
            <Link
              href="/home"
              data-nav-link="true"
              className="inline-flex items-center gap-2.5 text-[var(--sm-footer-text)] no-underline"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/55 bg-white/95 shadow-xs">
                <Image
                  src="/assets/theme-mouse/logo.svg"
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className="h-6 w-6 object-contain"
                />
              </span>
              <span className="text-base font-extrabold tracking-tight text-[var(--sm-footer-text)]">
                Stingy
                <span className="text-[var(--sm-footer-accent)]">Mouse</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-[var(--sm-footer-text-muted)]">
              {homeMessages.subtitle}
            </p>
          </div>

          {footerSections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--sm-footer-heading)]">
                {section.title}
              </h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="inline-block text-[var(--sm-footer-text-muted)] transition-colors hover:text-[var(--sm-footer-text)] hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div
          style={{ borderTopColor: "var(--sm-footer-border)" }}
          className="mt-10 flex flex-col gap-5 border-t pt-7 lg:flex-row lg:items-center lg:justify-between"
        >
          <AppVersionIndicator />
          <p className="text-xs text-[var(--sm-footer-text-muted)]">
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
