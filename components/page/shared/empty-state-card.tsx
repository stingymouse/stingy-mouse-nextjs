/* eslint-disable @next/next/no-img-element */
import { ReactNode } from "react";

export const SLEEPING_MOUSE_ICON_SRC = "/assets/theme-mouse/404.svg";

type SleepingMouseSize = "sm" | "md" | "lg";

const SLEEPING_MOUSE_DIMENSIONS: Record<SleepingMouseSize, { px: number; className: string }> = {
  sm: { px: 44, className: "h-11 w-11" },
  md: { px: 64, className: "h-16 w-16" },
  lg: { px: 76, className: "h-[76px] w-[76px]" },
};

export function SleepingMouseIllustration({
  size = "lg",
  className,
}: {
  size?: SleepingMouseSize;
  className?: string;
}) {
  const { px, className: sizeClass } = SLEEPING_MOUSE_DIMENSIONS[size];

  return (
    <img
      src={SLEEPING_MOUSE_ICON_SRC}
      alt=""
      aria-hidden="true"
      width={px}
      height={px}
      className={[
        "mx-auto shrink-0 select-none object-contain opacity-75 dark:invert dark:brightness-110 dark:opacity-80",
        sizeClass,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    />
  );
}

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
      <SleepingMouseIllustration size="lg" className="mb-3" />
      <div className="max-w-md">{children}</div>
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
