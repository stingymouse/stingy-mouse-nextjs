import Link from "next/link";

export default function NotFound() {
  return (
    <section className="space-y-8">
      <div className="rounded-[2rem] border border-[#d9eeee] bg-[linear-gradient(135deg,#ffffff,#f4fbfb)] px-6 py-10 shadow-[0_20px_50px_rgba(15,23,42,0.07)] sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#007c83]">
          404
        </p>
        <h1 className="mt-3 text-4xl font-semibold tracking-tight text-slate-900">
          That page hasn&apos;t made it over yet.
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-7 text-slate-600">
          The new Next.js frontend is keeping route compatibility with the old
          app as we migrate it. This page either does not exist or has not been
          wired up yet.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/home"
            className="rounded-full bg-[#00b3b3] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#00989b]"
          >
            Go home
          </Link>
          <Link
            href="/news-list"
            className="rounded-full border border-slate-200 px-5 py-3 text-sm font-semibold text-slate-700 transition hover:border-[#9adede] hover:text-slate-900"
          >
            Browse migrated routes
          </Link>
        </div>
      </div>
    </section>
  );
}
