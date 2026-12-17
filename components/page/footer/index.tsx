"use client";

import { DownOutlined, GlobalOutlined, MoonOutlined, SunOutlined } from "@ant-design/icons";
import { Dropdown } from "antd";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { AppVersionIndicator } from "@/components/page/footer/app-version-indicator";
import { useLocale } from "@/components/providers/locale-provider";
import { useTheme } from "@/components/providers/theme-provider";
import { getAppMessages } from "@/i18n/get-app-messages";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { SUPPORTED_LOCALES, type SupportedLocale } from "@/i18n/locale";
import { getFooterSections } from "@/lib/navigation";
import type { ThemePreference } from "@/lib/theme-tokens";

export default function GlobalFooter() {
  const router = useRouter();
  const { locale, setLocale } = useLocale();
  const { preference: themePreference, isDark, setTheme } = useTheme();
  const messages = getCommonMessages(locale);
  const homeMessages = getAppMessages(locale).home;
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

  const currentLocaleMeta =
    SUPPORTED_LOCALES.find((entry) => entry.value === locale) ?? SUPPORTED_LOCALES[0];

  const localeMenuItems = SUPPORTED_LOCALES.map((entry) => ({
    key: entry.value,
    label: entry.label,
    onClick: () => handleLocaleChange(entry.value),
  }));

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
              <span className="flex h-9 w-9 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/15 bg-white/95">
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
              <ul className="mt-4 flex flex-col gap-2.5 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="inline-block text-[#d8f1f0] transition-colors hover:text-white hover:underline"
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
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9ec7c9]">
                <GlobalOutlined aria-hidden="true" className="text-xs text-[#5cd9d4]" />
                {messages.header.language}
              </span>
              <Dropdown
                menu={{ items: localeMenuItems, selectedKeys: [locale] }}
                trigger={["click"]}
                placement="topRight"
              >
                <button
                  type="button"
                  aria-label={messages.header.switchLanguage}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-[var(--sm-radius-md)] border border-white/15 bg-white/8 px-2.5 py-1 text-xs font-semibold text-[#dff5f4] transition hover:border-white/25 hover:bg-white/12"
                >
                  <span>{currentLocaleMeta.label}</span>
                  <DownOutlined aria-hidden="true" className="text-[9px] opacity-65" />
                </button>
              </Dropdown>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9ec7c9]">
                {isDark ? (
                  <MoonOutlined aria-hidden="true" className="text-xs text-[#5cd9d4]" />
                ) : (
                  <SunOutlined aria-hidden="true" className="text-xs text-[#5cd9d4]" />
                )}
                {messages.theme.label}
              </span>
              <div className="inline-flex gap-0.5 rounded-[var(--sm-radius-md)] border border-white/15 bg-white/8 p-0.5 text-xs font-semibold">
                {themeOptions.map((option) => {
                  const active = themePreference === option.key;
                  return (
                    <button
                      key={option.key}
                      type="button"
                      onClick={() => setTheme(option.key)}
                      aria-pressed={active}
                      style={{
                        backgroundColor: active ? "#ffffff" : "transparent",
                        color: active ? "#052326" : "#dff5f4",
                      }}
                      className="cursor-pointer rounded-[var(--sm-radius-sm)] px-2.5 py-1 transition hover:bg-white/12"
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <AppVersionIndicator />
          <p className="text-xs text-[#9ec7c9]">
            {messages.footer.copyright}
          </p>
        </div>
      </div>
    </footer>
  );
}
