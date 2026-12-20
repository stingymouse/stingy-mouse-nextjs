/* eslint-disable @next/next/no-img-element */

type MouseRatingDisplayProps = {
  value?: number | null;
  count?: number | null;
  simple?: boolean;
  className?: string;
};

export function getMouseIconPath(value: number, index: number) {
  const slot = index + 1;

  if (value <= index + 0.2) {
    return `/assets/theme-mouse/score/a${slot}.svg`;
  }

  if (value <= index + 0.8) {
    return `/assets/theme-mouse/score/b${slot}.svg`;
  }

  return `/assets/theme-mouse/score/c${slot}.svg`;
}

function getSimpleMouseIconPath(value: number, allowHalf = true) {
  if (allowHalf) {
    if (value === 0) return "/assets/theme-mouse/score/a1.svg";
    if (value <= 0.8) return "/assets/theme-mouse/score/b1.svg";
    if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
    if (value <= 1.8) return "/assets/theme-mouse/score/b2.svg";
    if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
    if (value <= 2.8) return "/assets/theme-mouse/score/b3.svg";
    if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
    if (value <= 3.8) return "/assets/theme-mouse/score/b4.svg";
    if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
    if (value <= 4.8) return "/assets/theme-mouse/score/b5.svg";
    return "/assets/theme-mouse/score/c5.svg";
  }

  if (value === 0) return "/assets/theme-mouse/score/a1.svg";
  if (value <= 1.2) return "/assets/theme-mouse/score/c1.svg";
  if (value <= 2.2) return "/assets/theme-mouse/score/c2.svg";
  if (value <= 3.2) return "/assets/theme-mouse/score/c3.svg";
  if (value <= 4.2) return "/assets/theme-mouse/score/c4.svg";
  return "/assets/theme-mouse/score/c5.svg";
}

export function MouseRatingDisplay({
  value = 0,
  count = 0,
  simple = false,
  className,
}: MouseRatingDisplayProps) {
  const normalizedValue = typeof value === "number" && Number.isFinite(value) ? value : 0;
  const normalizedCount = typeof count === "number" && Number.isFinite(count) ? count : 0;

  if (simple) {
    return (
      <div
        data-component="MouseRatingDisplay"
        className={["inline-flex items-center gap-2 text-sm text-slate-700", className].filter(Boolean).join(" ")}
      >
        <img
          src={getSimpleMouseIconPath(normalizedValue)}
          alt=""
          className="h-5 w-auto"
          aria-hidden="true"
        />
        <span>
          {normalizedCount > 0 ? `${normalizedValue.toFixed(2)} (${normalizedCount})` : "0"}
        </span>
      </div>
    );
  }

  return (
    <div
      data-component="MouseRatingDisplay"
      className={["inline-flex items-center gap-2", className].filter(Boolean).join(" ")}
    >
      <div
        role="img"
        className="flex items-center gap-0.5"
        aria-label={`${normalizedValue.toFixed(2)} out of 5`}
      >
        {Array.from({ length: 5 }).map((_, index) => (
          <img
            key={index}
            src={getMouseIconPath(normalizedValue, index)}
            alt=""
            className="h-4 w-auto"
            aria-hidden="true"
          />
        ))}
      </div>
      {normalizedCount > 0 ? (
        <span className="text-xs text-slate-500">({normalizedCount})</span>
      ) : null}
    </div>
  );
}
