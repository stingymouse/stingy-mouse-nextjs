import Link from "next/link";

type StaticCtaBannerProps = {
  eyebrow: string;
  title: string;
  body: string;
  primaryHref: string;
  primaryLabel: string;
  secondaryHref: string;
  secondaryLabel: string;
};

export function StaticCtaBanner({
  eyebrow,
  title,
  body,
  primaryHref,
  primaryLabel,
  secondaryHref,
  secondaryLabel,
}: StaticCtaBannerProps) {
  return (
    <div className="sm-cta-banner px-6 py-8 sm:px-9">
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[var(--sm-cta-text-muted)]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-[var(--sm-cta-text)] sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[var(--sm-cta-text-muted)]">
        {body}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={primaryHref}
          style={{ color: "#062923" }}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/60 bg-white/95 px-5 text-sm font-bold shadow-xs transition hover:bg-white"
        >
          {primaryLabel}
        </Link>
        <Link
          href={secondaryHref}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-cta-border)] bg-white/25 px-5 text-sm font-semibold text-[var(--sm-cta-text)] transition hover:bg-white/40"
        >
          {secondaryLabel}
        </Link>
      </div>
    </div>
  );
}
