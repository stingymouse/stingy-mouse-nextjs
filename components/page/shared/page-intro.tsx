type PageIntroProps = {
  eyebrow?: string;
  title: string;
  description: string;
};

export function PageIntro({ eyebrow, title, description }: PageIntroProps) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] border border-[#d7eeee] bg-[radial-gradient(circle_at_top_left,#ebfbfb,transparent_45%),linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-8 shadow-[0_24px_60px_rgba(0,179,179,0.08)] sm:px-8">
      {eyebrow ? (
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
          {eyebrow}
        </p>
      ) : null}
      <h1 className="mt-3 max-w-3xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
        {title}
      </h1>
      <p className="mt-3 max-w-3xl text-base leading-7 text-slate-600 sm:text-lg">
        {description}
      </p>
    </div>
  );
}
