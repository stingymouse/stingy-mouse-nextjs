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
        borderTopColor: "rgba(92, 217, 212, 0.16)",
      }}
      className="relative mt-16 border-t text-[#eefaf9]"
    >
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1.35fr_repeat(4,minmax(0,1fr))]">
          <div className="space-y-4">
            <Link
              href="/home"
              data-nav-link="true"
              className="inline-flex items-center gap-2.5 text-white no-underline"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border border-[#32575a] bg-[#133133]">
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
                Stingy<span className="text-[#5cd9d4]">Mouse</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-6 text-[#b2d4d6]">
              {homeMessages.subtitle}
            </p>
          </div>

          {footerSections.map((section) => (
            <section key={section.title}>
              <h2 className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#7adcd8]">
                {section.title}
              </h2>
              <ul className="mt-4 flex flex-col gap-1 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="inline-flex min-h-9 items-center py-1 text-[#d8f1f0] transition-colors hover:text-white hover:underline lg:min-h-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="mt-10 flex flex-col gap-5 border-t border-white/12 pt-7 lg:flex-row lg:items-center lg:justify-between">
          <AppVersionIndicator />
          <p className="text-xs text-[#9ec7c9]">
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
