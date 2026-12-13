export function GenericPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading page"
      role="status"
      className="animate-pulse space-y-6"
    >
      <div className="rounded-2xl border border-[#d7eeee] bg-white/90 p-6 shadow-sm">
        <div className="h-3 w-24 rounded bg-[#d5eeee]" />
        <div className="mt-3 h-8 w-64 max-w-full rounded bg-slate-200" />
        <div className="mt-3 h-4 w-96 max-w-full rounded bg-slate-100" />
      </div>

      <div className="rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-xl border border-slate-100 bg-slate-50/70"
            >
              <div className="aspect-[1.15/1] bg-[#e6f6f6]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function HomeDashboardSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading dashboard"
      role="status"
      className="animate-pulse space-y-8"
    >
      <div className="rounded-2xl border border-[#cfe9df] bg-white/90 p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="h-9 w-72 max-w-full rounded bg-slate-200" />
            <div className="h-4 w-96 max-w-full rounded bg-slate-100" />
            <div className="flex gap-3 pt-2">
              <div className="h-10 w-32 rounded-lg bg-[#cceeee]" />
              <div className="h-10 w-32 rounded-lg bg-slate-100" />
            </div>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3 rounded-2xl border border-[#d7eeee] bg-[#f4fbfb] p-4">
            <div className="h-16 rounded-xl bg-white" />
            <div className="h-16 rounded-xl bg-white" />
            <div className="col-span-2 h-16 rounded-xl bg-white" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div
            key={index}
            className="rounded-2xl border border-[#d9eeee] bg-white p-5 shadow-sm"
          >
            <div className="h-3 w-24 rounded bg-slate-200" />
            <div className="mt-3 h-7 w-28 rounded bg-slate-200" />
            <div className="mt-2 h-3 w-36 rounded bg-slate-100" />
          </div>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)]">
        <div className="space-y-8">
          <div className="rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm">
            <div className="h-3 w-28 rounded bg-[#cceeee]" />
            <div className="mt-2 h-6 w-48 rounded bg-slate-200" />
            <div className="mt-6 space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="h-14 w-14 shrink-0 rounded-xl bg-slate-100" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-4/5 rounded bg-slate-200" />
                    <div className="h-3 w-1/3 rounded bg-slate-100" />
                  </div>
                  <div className="h-5 w-16 rounded bg-slate-200" />
                </div>
              ))}
            </div>
          </div>
          <div className="h-96 rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm" />
        </div>
        <div className="space-y-8">
          <div className="h-[26rem] rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm" />
          <div className="h-[22rem] rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm" />
        </div>
      </div>
    </section>
  );
}

export function NewsListSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading deals"
      role="status"
      className="animate-pulse space-y-8"
    >
      <div className="rounded-2xl border border-[#d7eeee] bg-white/90 p-5 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="h-3 w-16 rounded bg-[#cceeee]" />
            <div className="h-7 w-52 rounded bg-slate-200" />
          </div>
          <div className="flex gap-3">
            <div className="h-12 w-48 rounded-lg bg-slate-100" />
            <div className="h-12 w-24 rounded-lg bg-slate-100" />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#d9eeee] bg-white p-6 shadow-sm">
        <div className="divide-y divide-slate-100">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="grid gap-4 py-4 lg:grid-cols-[7.5rem_1fr_auto]"
            >
              <div className="h-20 rounded-lg bg-slate-100" />
              <div className="space-y-2">
                <div className="h-5 w-3/4 rounded bg-slate-200" />
                <div className="h-3 w-1/2 rounded bg-slate-100" />
              </div>
              <div className="h-6 w-20 rounded bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function EntityDetailSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading details"
      role="status"
      className="animate-pulse space-y-6"
    >
      <div className="rounded-2xl border border-[#d7eeee] bg-white/95 p-6 shadow-sm">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-3 w-20 rounded bg-[#cceeee]" />
            <div className="h-8 w-3/4 rounded bg-slate-200" />
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="h-6 w-20 rounded-full bg-slate-100" />
              ))}
            </div>
          </div>
          <div className="space-y-2 lg:text-right">
            <div className="h-10 w-32 rounded bg-slate-200" />
            <div className="h-4 w-24 rounded bg-slate-100" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_24rem]">
        <div className="space-y-5 rounded-2xl border border-[#bfecec] bg-white p-6 shadow-sm">
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="h-20 rounded-xl bg-[#f4fbfb]" />
            ))}
          </div>
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full rounded bg-slate-100" />
            <div className="h-4 w-5/6 rounded bg-slate-100" />
            <div className="h-4 w-2/3 rounded bg-slate-100" />
          </div>
        </div>

        <div className="space-y-4 rounded-2xl border border-[#bfecec] bg-white p-6 shadow-sm">
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-lg bg-[#e8f9f9]" />
            <div className="h-11 rounded-lg bg-slate-100" />
          </div>
          <div className="h-72 rounded-xl bg-slate-100" />
          <div className="h-12 w-full rounded-lg bg-[#cceeee]" />
        </div>
      </div>

      <div className="rounded-2xl border border-[#bfecec] bg-white p-6 shadow-sm">
        <div className="flex gap-6 border-b border-[#d8f2f2] pb-4">
          <div className="h-5 w-28 rounded bg-slate-200" />
          <div className="h-5 w-24 rounded bg-slate-100" />
        </div>
        <div className="mt-6 space-y-4">
          <div className="h-20 rounded-xl bg-slate-50" />
          <div className="h-20 rounded-xl bg-slate-50" />
        </div>
      </div>
    </section>
  );
}
