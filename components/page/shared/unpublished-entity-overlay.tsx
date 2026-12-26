import { cn } from "@/lib/utils";

type UnpublishedEntityOverlayProps = {
  message: string;
  className?: string;
};

export function UnpublishedEntityOverlay({
  message,
  className,
}: UnpublishedEntityOverlayProps) {
  return (
    <div
      className={cn(
        "pointer-events-none absolute inset-0 z-20 overflow-hidden",
        className,
      )}
    >
      <div className="absolute inset-0 bg-[repeating-linear-gradient(135deg,rgba(185,28,28,0.08)_0,rgba(185,28,28,0.08)_18px,transparent_18px,transparent_36px)]" />
      <div className="sticky top-6 mx-auto flex w-fit max-w-[calc(100%-2rem)] items-center gap-3 rounded-[var(--sm-radius-md)] border border-[var(--sm-accent-coral)]/40 bg-[var(--sm-surface)]/95 px-5 py-2.5 text-xs font-bold uppercase tracking-[0.18em] text-[var(--sm-accent-coral)] shadow-md backdrop-blur">
        <span>{message}</span>
      </div>
    </div>
  );
}
