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
        borderTopColor: "rgba(152, 228, 202, 0.24)",
      }}
      className="relative mt-16 border-t text-[#f2fcf8]"
    >
      <div
        aria-hidden="true"
        style={{ background: "var(--sm-header-shimmer)" }}
        className="h-[3px] w-full opacity-90"
      />
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))]">
          <div className="space-y-4">
            <Link
              href="/home"
              data-nav-link="true"
              className="inline-flex items-center gap-2.5 text-white no-underline"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/25 bg-white/95 shadow-xs">
                <Image
                  src="/assets/theme-mouse/logo.svg"
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className="h-6 w-6 object-contain"
                />
              </span>
              <span className="text-base font-extrabold tracking-tight text-white">
                Stingy<span className="text-[var(--sm-brand-150)]">Mouse</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-[#d4f7ea]">
              {homeMessages.subtitle}
            </p>
          </div>

          {footerSections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#dcf7ec]">
                {section.title}
              </h2>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="inline-block text-[#e6faf3] transition-colors hover:text-white hover:underline"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-5 border-t border-white/15 pt-7 lg:flex-row lg:items-center lg:justify-between">
          <AppVersionIndicator />
          <p className="text-xs text-[#d4f7ea]">
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
