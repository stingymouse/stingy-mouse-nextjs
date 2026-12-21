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
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#dcf7ec]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#d4f7ea]">{body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={primaryHref}
          style={{ color: "#06211c" }}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] bg-gradient-to-r from-[#98e4ca] via-[#6cd6b6] to-[#5ebcba] px-5 text-sm font-bold shadow-xs transition hover:brightness-105"
        >
          {primaryLabel}
        </Link>
        <Link
          href={secondaryHref}
          style={{ color: "#ffffff" }}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/30 bg-white/10 px-5 text-sm font-semibold transition hover:border-white/50 hover:bg-white/18"
        >
          {secondaryLabel}
        </Link>
      </div>
    </div>
  );
}
