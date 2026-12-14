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
      <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#7adcd8]">
        {eyebrow}
      </p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl">
        {title}
      </h2>
      <p className="mt-3 max-w-3xl text-sm leading-7 text-[#cde7e8]">{body}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href={primaryHref}
          style={{ color: "#052326" }}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] bg-[#5cd9d4] px-5 text-sm font-bold transition hover:bg-[#7ae5e0]"
        >
          {primaryLabel}
        </Link>
        <Link
          href={secondaryHref}
          style={{ color: "#ffffff" }}
          className="inline-flex h-11 items-center justify-center rounded-[var(--sm-radius-md)] border border-white/25 bg-white/8 px-5 text-sm font-semibold transition hover:border-white/40 hover:bg-white/14"
        >
          {secondaryLabel}
        </Link>
      </div>
    </div>
  );
}
