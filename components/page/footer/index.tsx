"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faGlobe } from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { getFooterSections } from "@/lib/navigation";

export default function GlobalFooter() {
  const router = useRouter();
  const { locale, setLocale } = useLocale();
  const messages = getCommonMessages(locale);
  const footerSections = getFooterSections(locale);
  const isZh = locale === "zh-Hant";

  function handleLocaleChange(nextLocale: "en" | "zh-Hant") {
    if (nextLocale === locale) {
      return;
    }

    setLocale(nextLocale);
    router.refresh();
  }

  return (
    <footer className="relative overflow-hidden border-t border-[#d8eeee] bg-[linear-gradient(90deg,#00b3b3_45%,#16c4c4_100%)] text-white">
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
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
          {footerSections.map((section) => (
            <section
              key={section.title}
              className="rounded-xl border border-white/15 bg-white/5 px-5 py-5"
              style={{ color: "#ffffff" }}
            >
              <h3
                className="text-sm font-semibold uppercase tracking-[0.2em]"
                style={{ color: "#ffffff" }}
              >
                {section.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-3 text-sm">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      data-nav-link="true"
                      className="group inline-block"
                      style={{ color: "#ffffff", opacity: 1 }}
                    >
                      <span className="relative inline-block pb-1 transition-colors duration-300 group-hover:text-white/85">
                        {link.label}
                        <span
                          aria-hidden="true"
                          style={{ height: "2px" }}
                          className="absolute bottom-0 left-0 w-full origin-right scale-x-0 bg-[#d8fbf8]/80 transition-transform duration-300 ease-out group-hover:origin-left group-hover:scale-x-100"
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        <div className="flex flex-col gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-white/85">
              <FontAwesomeIcon icon={faGlobe} className="text-sm" />
              {isZh ? "語言" : "Language"}
            </span>
            <div className="inline-flex rounded-lg border border-white/25 bg-white/10 p-0.5 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleLocaleChange("en")}
                aria-pressed={locale === "en"}
                className={[
                  "cursor-pointer rounded-md px-3 py-1.5 transition",
                  locale === "en"
                    ? "bg-white text-[#00606b]"
                    : "text-white/90 hover:bg-white/10",
                ].join(" ")}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => handleLocaleChange("zh-Hant")}
                aria-pressed={locale === "zh-Hant"}
                className={[
                  "cursor-pointer rounded-md px-3 py-1.5 transition",
                  locale === "zh-Hant"
                    ? "bg-white text-[#00606b]"
                    : "text-white/90 hover:bg-white/10",
                ].join(" ")}
              >
                繁體中文
              </button>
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
