"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMagnifyingGlass } from "@fortawesome/free-solid-svg-icons";

import { startGlobalLoading } from "@/lib/global-loading-events";
import { buildLegacySearchPath, buildLegacySearchResultsPath } from "@/lib/legacy-route";

const LEGACY_MOUSE_UPDATE_KEY = "StingyMouse-Get-Mouse-Update";

function readLegacyMouseUpdatePreference() {
  const storedValue = window.localStorage.getItem(LEGACY_MOUSE_UPDATE_KEY);

  if (!storedValue) {
    return false;
  }

  try {
    return JSON.parse(storedValue) === true;
  } catch {
    return false;
  }
}

function writeLegacyMouseUpdatePreference(enabled: boolean) {
  window.localStorage.setItem(LEGACY_MOUSE_UPDATE_KEY, enabled ? "true" : "false");
}

type SearchPreferenceSyncProps = {
  includeCrawled: boolean;
};

export function SearchPreferenceSync({ includeCrawled }: SearchPreferenceSyncProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    const hasExplicitPreference = searchParams.has("includeCrawled");

    if (hasExplicitPreference) {
      writeLegacyMouseUpdatePreference(includeCrawled);
      return;
    }

    const storedPreference = readLegacyMouseUpdatePreference();

    if (storedPreference && !includeCrawled) {
      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.set("includeCrawled", "1");
      const query = nextParams.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
      return;
    }

    writeLegacyMouseUpdatePreference(includeCrawled);
  }, [includeCrawled, pathname, router, searchParams]);

  return null;
}

type SearchUpdateToggleProps = {
  keyword: string;
  currentPage: number;
  sort: "" | "created_at";
  includeCrawled: boolean;
  label: string;
  onLabel: string;
  offLabel: string;
};

export function SearchUpdateToggle({
  keyword,
  currentPage,
  sort,
  includeCrawled,
  label,
  onLabel,
  offLabel,
}: SearchUpdateToggleProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      onClick={() => {
        const nextValue = !includeCrawled;
        writeLegacyMouseUpdatePreference(nextValue);
        router.push(
          buildLegacySearchResultsPath(keyword, "news", {
            page: currentPage,
            sort,
            includeCrawled: nextValue,
          }),
          { scroll: false },
        );
      }}
      className={[
        "border px-4 py-2 text-sm font-medium transition",
        includeCrawled
          ? "border-[#0f3f47] bg-[#0f3f47] text-white"
          : "border-slate-200 text-slate-700 hover:border-[#9adede] hover:text-slate-900",
      ].join(" ")}
      aria-pressed={includeCrawled}
    >
      {label} {includeCrawled ? onLabel : offLabel}
    </button>
  );
}

type SearchHeroFormProps = {
  initialKeyword?: string;
  activeTab?: string;
  placeholder: string;
  submitLabel: string;
  minimumLength: number;
  shortHint: string;
};

export function SearchHeroForm({
  initialKeyword = "",
  activeTab,
  placeholder,
  submitLabel,
  minimumLength,
  shortHint,
}: SearchHeroFormProps) {
  const router = useRouter();
  const [value, setValue] = useState(initialKeyword);
  const [validationMessage, setValidationMessage] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = value.trim();
    if (cleaned.length < minimumLength) {
      setValidationMessage(shortHint);
      return;
    }

    setValidationMessage(null);
    startGlobalLoading();
    router.push(buildLegacySearchPath(cleaned, activeTab));
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="w-full">
      <div className="flex flex-col gap-2.5 sm:flex-row">
        <div className="relative flex-1">
          <FontAwesomeIcon
            icon={faMagnifyingGlass}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm text-[#007c83]/70"
          />
          <input
            type="search"
            value={value}
            onChange={(event) => {
              setValue(event.target.value);
              if (validationMessage) {
                setValidationMessage(null);
              }
            }}
            placeholder={placeholder}
            aria-label={placeholder}
            className="h-12 w-full rounded-xl border border-[#bfe6e6] bg-white pr-4 pl-10 text-base text-slate-900 shadow-xs transition placeholder:text-slate-400 focus:border-[#00b3b3] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-12 shrink-0 cursor-pointer rounded-xl border border-[#00b3b3] bg-[#00b3b3] px-6 text-sm font-semibold text-white transition hover:border-[#00989b] hover:bg-[#00989b]"
        >
          {submitLabel}
        </button>
      </div>
      {validationMessage ? (
        <p role="alert" className="mt-2 text-xs font-medium text-[#b44949]">
          {validationMessage}
        </p>
      ) : null}
    </form>
  );
}
