import type { ReactNode } from "react";

type PageIntroProps = {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  description?: string;
  aside?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function PageIntro({
  eyebrow,
  title,
  subtitle,
  description,
  aside,
  compact = false,
  className,
}: PageIntroProps) {
  return (
    <div
      data-component="PageIntro"
      className={[
        "sm-hero relative overflow-visible",
        className ?? "",
        compact ? "px-5 py-4 sm:px-6" : "px-6 py-7 sm:px-8 sm:py-8",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={
          aside
            ? "flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
            : ""
        }
      >
        <div className="min-w-0">
          {eyebrow ? (
            <p
              className={[
                "font-semibold uppercase tracking-[0.22em] text-[var(--sm-link)]",
                compact ? "text-[0.68rem]" : "text-xs",
              ].join(" ")}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={[
              "max-w-3xl font-semibold tracking-tight text-[var(--sm-text)]",
              compact
                ? "mt-1 text-[1.5rem] leading-tight sm:text-[1.75rem]"
                : "mt-2.5 text-3xl sm:text-4xl",
            ].join(" ")}
          >
            {title}
          </h1>
          {subtitle ? (
            <div className={compact ? "mt-2" : "mt-3"}>{subtitle}</div>
          ) : null}
          {description ? (
            <p
              className={[
                "max-w-3xl text-[var(--sm-text-secondary)]",
                compact
                  ? "mt-2 text-sm leading-6 sm:text-base"
                  : "mt-3 text-base leading-7",
              ].join(" ")}
            >
              {description}
            </p>
          ) : null}
        </div>

        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
    </div>
  );
}
