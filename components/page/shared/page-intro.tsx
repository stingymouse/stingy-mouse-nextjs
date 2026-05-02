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
        "relative overflow-visible border border-[#d7eeee] bg-[radial-gradient(circle_at_top_left,#ebfbfb,transparent_45%),linear-gradient(135deg,#ffffff,#f4fbfb)] shadow-[0_24px_60px_rgba(0,179,179,0.08)]",
        className,
        compact ? "px-5 py-4 sm:px-6" : "px-6 py-8 sm:px-8",
      ].join(" ")}
    >
      <div className={aside ? "flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between" : ""}>
        <div className="min-w-0">
          {eyebrow ? (
            <p
              className={[
                "font-semibold uppercase tracking-[0.28em] text-[#007c83]",
                compact ? "text-[0.65rem]" : "text-xs",
              ].join(" ")}
            >
              {eyebrow}
            </p>
          ) : null}
          <h1
            className={[
              "max-w-3xl font-semibold tracking-tight text-slate-900",
              compact ? "mt-1 text-[1.6rem] leading-tight sm:text-[1.8rem]" : "mt-3 text-3xl sm:text-4xl",
            ].join(" ")}
          >
            {title}
          </h1>
          {subtitle ? <div className={compact ? "mt-2" : "mt-3"}>{subtitle}</div> : null}
          {description ? (
            <p
              className={[
                "max-w-3xl text-slate-600",
                compact ? "mt-2 text-sm leading-6 sm:text-base" : "mt-3 text-base leading-7 sm:text-lg",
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
