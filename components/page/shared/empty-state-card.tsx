import { ReactNode } from "react";

type EmptyStateCardProps = {
  children: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function EmptyStateCard({ children, action, className }: EmptyStateCardProps) {
  return (
    <div
      className={[
        "flex flex-col items-center justify-center rounded-[var(--sm-radius-md)] border border-[var(--sm-border)] bg-[var(--sm-surface-subtle)] px-6 py-10 text-center text-sm leading-6 text-[var(--sm-text-secondary)]",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div
        aria-hidden="true"
        className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-[var(--sm-border-strong)] bg-[var(--sm-surface-tint)] text-[var(--sm-link)]"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" strokeLinecap="round" />
        </svg>
      </div>
      <div className="max-w-md">{children}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
