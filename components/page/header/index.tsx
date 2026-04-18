"use client";

import * as React from "react";
import { Button, Input } from "antd";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMagnifyingGlass,
  faPlus,
  faUser,
} from "@fortawesome/free-solid-svg-icons";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { buildLegacySearchPath } from "@/lib/legacy-route";
import { cn } from "@/lib/utils";
import { primaryNav } from "@/lib/navigation";

export default function GlobalHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const cleaned = query.trim();
    if (!cleaned) {
      return;
    }

    router.push(buildLegacySearchPath(cleaned));
  };

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-[#00b3b3]/95 text-white shadow-[0_14px_40px_rgba(0,96,107,0.2)] backdrop-blur">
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
                  className="group relative shrink-0 px-2 py-1"
                >
                  <span
                    className={cn(
                      "relative text-sm font-semibold uppercase tracking-[0.18em] transition",
                      active ? "text-white" : "text-white group-hover:text-white/85",
                    )}
                  >
                    {item.name}
                  </span>
                  <span
                    className={cn(
                      "absolute left-0 right-0 -bottom-2 h-[2px] origin-right bg-white/80 transition-transform duration-300",
                      active ? "scale-x-100" : "scale-x-0 group-hover:origin-left group-hover:scale-x-100",
                    )}
                  />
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
              placeholder="Search StingyMouse"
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
            <Button
              href="/request"
              type="primary"
              size="large"
              icon={<FontAwesomeIcon icon={faPlus} className="text-[13px]" />}
              style={{
                background: "#cff1f1",
                borderColor: "#cff1f1",
                color: "#00606b",
                boxShadow: "none",
              }}
            >
              Create
            </Button>
            <Button
              href="/login"
              size="large"
              icon={<FontAwesomeIcon icon={faUser} className="text-[13px]" />}
              style={{
                background: "rgba(255,255,255,0.1)",
                borderColor: "rgba(255,255,255,0.2)",
                color: "#fff",
                boxShadow: "none",
              }}
            >
              Login
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
