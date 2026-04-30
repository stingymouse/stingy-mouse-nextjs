"use client";

import * as React from "react";
import { Input, Tooltip } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faPlus,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { AppButtonLink } from "@/components/page/shared/app-button-link";
import { useAuth } from "@/components/providers/auth-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { getCommonMessages } from "@/i18n/get-common-messages";
import { startGlobalLoading } from "@/lib/global-loading-events";
import { buildLegacySearchPath } from "@/lib/legacy-route";
import { getPrimaryNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export default function GlobalHeader() {
  const pathname = usePathname() ?? "";
  const router = useRouter();
  const auth = useAuth();
  const { locale } = useLocale();
  const messages = getCommonMessages(locale);
  const primaryNav = getPrimaryNav(locale);
  const [query, setQuery] = React.useState("");

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleaned = query.trim();
    if (!cleaned) {
      return;
    }

    startGlobalLoading();
    router.push(buildLegacySearchPath(cleaned));
  };

  return (
    <header
      id="app-global-header"
      className="sticky top-0 z-50 border-b border-white/10 bg-[#00b3b3]/95 text-white shadow-[0_14px_40px_rgba(0,96,107,0.2)] backdrop-blur"
    >
      <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        <div className="flex min-w-0 flex-1 items-center gap-4 lg:gap-6">
          <Link href="/home" className="shrink-0">
            <Image
              src="/assets/theme-mouse/logo.svg"
              alt="StingyMouse"
              width={88}
              height={64}
              className="h-14 w-auto"
              priority
            />
          </Link>

          <nav className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
            {primaryNav.map((item) => {
              const active = item.matchers.some((matcher) => pathname.startsWith(matcher));

              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className="group shrink-0 px-2 py-2"
                >
                  <span
                    className={cn(
                      "relative inline-block pb-1 text-sm font-semibold uppercase tracking-[0.18em] transition-colors duration-300",
                      active ? "text-white" : "text-white group-hover:text-white/85",
                    )}
                  >
                    {item.name}
                    <span
                      aria-hidden="true"
                      style={{ height: "3px" }}
                      className={cn(
                        "absolute bottom-0 left-0 w-full bg-[#b9efec]/60 transition-transform duration-300 ease-out",
                        active ? "origin-left scale-x-100" : "origin-right scale-x-0 group-hover:origin-left group-hover:scale-x-100",
                      )}
                    />
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <form onSubmit={onSubmit} className="sm:w-64">
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={messages.header.searchPlaceholder}
              size="large"
              prefix={
                <FontAwesomeIcon
                  icon={faMagnifyingGlass}
                  className="text-[13px] text-[#00606b]/70"
                />
              }
              className="w-full"
              styles={{
                input: {
                  background: "transparent",
                },
              }}
            />
          </form>
          <div className="flex items-center gap-2">
            <Tooltip title={messages.header.create}>
              <AppButtonLink
                href="/entity-create"
                type="primary"
                size="large"
                aria-label={messages.header.create}
                icon={<FontAwesomeIcon icon={faPlus} className="text-[13px]" />}
                style={{
                  background: "#cff1f1",
                  borderColor: "#cff1f1",
                  color: "#00606b",
                  boxShadow: "none",
                }}
                className="!flex !h-10 !w-10 !items-center !justify-center !px-0"
              />
            </Tooltip>
            <AppButtonLink
              href={auth.profile ? "/settings" : "/login"}
              size="large"
              icon={<FontAwesomeIcon icon={faUser} className="text-[13px]" />}
              style={{
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#fff",
                boxShadow: "none",
              }}
              aria-label={
                auth.profile
                  ? messages.header.openUserSettings
                  : messages.header.openLogin
              }
            >
              {auth.loading ? "..." : auth.profile ? null : messages.header.login}
            </AppButtonLink>
          </div>
        </div>
      </div>
    </header>
  );
}
