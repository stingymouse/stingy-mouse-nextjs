import { ReactNode } from "react";

type SectionCardProps = {
  children: ReactNode;
  className?: string;
};

export function SectionCard({ children, className }: SectionCardProps) {
  return (
    <div
      className={[
        "border border-[#d4f1f1] bg-[linear-gradient(180deg,#fdffff,#f2fbfb)] p-5",
        className ?? "",
      ].join(" ")}
    >
      {children}
    </div>
  );
}
