import type { ReactNode } from "react";

type PageIntroProps = {
  eyebrow?: string;
  title: ReactNode;
  subtitle?: ReactNode;
  description?: string;
  actions?: ReactNode;
  media?: ReactNode;
  aside?: ReactNode;
  compact?: boolean;
  className?: string;
};

export function PageIntro({
  eyebrow,
  title,
  subtitle,
  description,
  actions,
  media,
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
        compact ? "px-5 py-5 sm:px-6" : "px-6 py-7 sm:px-8 sm:py-9",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        className={
          aside || media
            ? "flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between"
            : ""
        }
      >
        <div
          className={
            media
              ? "flex min-w-0 flex-1 flex-col gap-4 sm:flex-row sm:items-center sm:gap-5"
              : "min-w-0 flex-1"
          }
        >
          {media ? <div className="shrink-0">{media}</div> : null}
          <div className="min-w-0 flex-1">
            {eyebrow ? <p className="sm-eyebrow-pill">{eyebrow}</p> : null}
            <h1
              className={[
                "max-w-3xl font-bold tracking-[-0.025em] text-[var(--sm-text)]",
                compact
                  ? "mt-2.5 text-2xl leading-tight sm:text-[1.75rem]"
                  : "mt-3 text-3xl leading-[1.15] sm:text-4xl",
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
                  "max-w-2xl text-[var(--sm-text-secondary)]",
                  compact
                    ? "mt-2 text-sm leading-6"
                    : "mt-3 text-[0.98rem] leading-7",
                ].join(" ")}
              >
                {description}
              </p>
            ) : null}
            {actions ? (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {actions}
              </div>
            ) : null}
          </div>
        </div>

        {aside ? <div className="shrink-0">{aside}</div> : null}
      </div>
    </div>
  );
}
