"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGlobe, faMoon, faSun } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/i18n/locale";
import { getFooterSections } from "@/lib/navigation";
import type { ThemePreference } from "@/lib/theme-tokens";

export default function GlobalFooter() {
  const router = useRouter();
  const { locale, setLocale } = useLocale();
  const { preference: themePreference, isDark, setTheme } = useTheme();
  const messages = getCommonMessages(locale);
  const footerSections = getFooterSections(locale);

  function handleLocaleChange(nextLocale: SupportedLocale) {
    if (nextLocale === locale) {
      return;
    }

    setLocale(nextLocale);
    router.refresh();
  }

  const themeOptions: Array<{ key: ThemePreference; label: string }> = [
    { key: "light", label: messages.theme.light },
    { key: "dark", label: messages.theme.dark },
    { key: "system", label: messages.theme.system },
  ];

  return (
    <footer
      style={{
        background: "var(--sm-footer-bg)",
        borderTopColor: "var(--sm-border)",
      }}
      className="relative overflow-hidden border-t text-white"
    >
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <Image
          src="/assets/theme-mouse/logo.svg"
          alt=""
          width={512}
          height={512}
          className="absolute -top-24 right-24 w-80 opacity-10"
        />
      </div>
      <div className="relative mx-auto flex max-w-7xl flex-col gap-10 px-5 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
          {footerSections.map((section) => (
            <section
              key={section.title}
              className="rounded-[var(--sm-radius-lg)] border border-white/15 bg-white/6 px-5 py-5 backdrop-blur-xs"
              style={{ color: "#ffffff" }}
            >
              <h3
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: "#ffffff" }}
              >
                {section.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-2.5 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="group inline-block"
                      style={{ color: "#ffffff", opacity: 1 }}
                    >
                      <span className="relative inline-block pb-0.5 transition-colors duration-200 group-hover:text-white/85">
                        {link.label}
                        <span
                          aria-hidden="true"
                          style={{ height: "2px" }}
                          className="absolute bottom-0 left-0 w-full origin-right scale-x-0 bg-[#d4f6f5]/80 transition-transform duration-200 ease-out group-hover:origin-left group-hover:scale-x-100"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <div className="flex flex-col gap-5 border-t border-white/15 pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
                <FontAwesomeIcon icon={faGlobe} className="text-xs" />
                {messages.header.language}
              </span>
              <div className="inline-flex flex-wrap rounded-[var(--sm-radius-md)] border border-white/25 bg-white/10 p-0.5 text-xs font-semibold">
                {SUPPORTED_LOCALES.map((entry) => (
                  <button
                    key={entry.value}
                    type="button"
                    onClick={() => handleLocaleChange(entry.value)}
                    aria-pressed={locale === entry.value}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 transition",
                      locale === entry.value
                        ? "bg-white text-[#05282c]"
                        : "text-white/90 hover:bg-white/15",
                    ].join(" ")}
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white/85">
                <FontAwesomeIcon
                  icon={isDark ? faMoon : faSun}
                  className="text-xs"
                />
                {messages.theme.label}
              </span>
              <div className="inline-flex rounded-[var(--sm-radius-md)] border border-white/25 bg-white/10 p-0.5 text-xs font-semibold">
                {themeOptions.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    onClick={() => setTheme(option.key)}
                    aria-pressed={themePreference === option.key}
                    className={[
                      "cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 transition",
                      themePreference === option.key
                        ? "bg-white text-[#05282c]"
                        : "text-white/90 hover:bg-white/15",
                    ].join(" ")}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="text-sm" style={{ color: "rgba(255,255,255,0.9)" }}>
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
