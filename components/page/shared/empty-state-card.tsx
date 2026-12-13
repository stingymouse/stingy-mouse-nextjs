import { ReactNode } from "react";

type EmptyStateCardProps = {
  children: ReactNode;
  className?: string;
};

export function EmptyStateCard({ children, className }: EmptyStateCardProps) {
  return (
    <div
      className={[
        "rounded-[var(--sm-radius-md)] border border-dashed border-[var(--sm-border-strong)] bg-[var(--sm-surface-subtle)] px-5 py-10 text-sm leading-7 text-[var(--sm-text-secondary)]",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {children}
    </div>
  );
}
