import { ReactNode } from "react";

type EmptyStateCardProps = {
  children: ReactNode;
  className?: string;
};

export function EmptyStateCard({ children, className }: EmptyStateCardProps) {
  return (
    <div
      className={[
        "rounded-[1.25rem] border border-dashed border-[#b8dddd] bg-[#f6fbfb] px-5 py-10 text-sm leading-7 text-slate-600",
        className ?? "",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
