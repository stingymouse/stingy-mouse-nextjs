export function GenericPageSkeleton() {
  return (
    <section
      aria-busy="true"
      aria-label="Loading page"
      role="status"
      className="animate-pulse space-y-6"
    >
      <div className="sm-hero p-6">
        <div className="h-3 w-24 rounded-[var(--sm-radius-xs)] bg-[var(--sm-primary-soft)]" />
        <div className="mt-3 h-8 w-64 max-w-full rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
        <div className="mt-3 h-4 w-96 max-w-full rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)]" />
      </div>

      <div className="sm-card p-6">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="overflow-hidden rounded-[var(--sm-radius-md)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)]"
            >
              <div className="aspect-[1.15/1] bg-[var(--sm-primary-soft)]" />
              <div className="space-y-2 p-4">
                <div className="h-4 w-3/4 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
                <div className="h-3 w-1/2 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface)]" />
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
      <div className="sm-hero p-6 sm:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-3">
            <div className="h-9 w-72 max-w-full rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
            <div className="h-4 w-96 max-w-full rounded-[var(--sm-radius-sm)] bg-[var(--sm-surface-subtle)]" />
            <div className="flex gap-3 pt-2">
              <div className="h-10 w-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-primary-soft)]" />
              <div className="h-10 w-32 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
            </div>
          </div>
          <div className="grid w-full max-w-sm grid-cols-2 gap-3 rounded-[var(--sm-radius-lg)] border border-[var(--sm-border-subtle)] bg-[var(--sm-surface-subtle)] p-4">
            <div className="h-16 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface)]" />
            <div className="h-16 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface)]" />
            <div className="col-span-2 h-16 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface)]" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="sm-card p-5">
            <div className="h-3 w-24 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
            <div className="mt-3 h-7 w-28 rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
            <div className="mt-2 h-3 w-36 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
          </div>
        ))}
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1.15fr)_minmax(21rem,0.85fr)]">
        <div className="space-y-8">
          <div className="sm-card p-6">
            <div className="h-3 w-28 rounded-[var(--sm-radius-xs)] bg-[var(--sm-primary-soft)]" />
            <div className="mt-2 h-6 w-48 rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
            <div className="mt-6 space-y-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <div key={index} className="flex items-center gap-4">
                  <div className="h-14 w-14 shrink-0 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-4/5 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
                    <div className="h-3 w-1/3 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
                  </div>
                  <div className="h-5 w-16 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
                </div>
              ))}
            </div>
          </div>
          <div className="sm-card h-96 p-6" />
        </div>
        <div className="space-y-8">
          <div className="sm-card h-[26rem] p-6" />
          <div className="sm-card h-[22rem] p-6" />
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
      <div className="sm-hero p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="h-3 w-16 rounded-[var(--sm-radius-xs)] bg-[var(--sm-primary-soft)]" />
            <div className="h-7 w-52 rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
          </div>
          <div className="flex gap-3">
            <div className="h-12 w-48 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
            <div className="h-12 w-24 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          </div>
        </div>
      </div>

      <div className="sm-card p-6">
        <div className="divide-y divide-[var(--sm-border-subtle)]">
          {Array.from({ length: 8 }).map((_, index) => (
            <div
              key={index}
              className="grid gap-4 py-4 lg:grid-cols-[7.5rem_1fr_auto]"
            >
              <div className="h-20 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
              <div className="space-y-2">
                <div className="h-5 w-3/4 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
                <div className="h-3 w-1/2 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
              </div>
              <div className="h-6 w-20 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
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
      <div className="sm-hero p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex-1 space-y-3">
            <div className="h-3 w-20 rounded-[var(--sm-radius-xs)] bg-[var(--sm-primary-soft)]" />
            <div className="h-8 w-3/4 rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="h-6 w-20 rounded-[var(--sm-radius-pill)] bg-[var(--sm-surface-subtle)]"
                />
              ))}
            </div>
          </div>
          <div className="space-y-2 lg:text-right">
            <div className="h-10 w-32 rounded-[var(--sm-radius-sm)] bg-[var(--sm-border)]" />
            <div className="h-4 w-24 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.1fr)_24rem]">
        <div className="sm-card space-y-5 p-6">
          <div className="grid gap-3 md:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-20 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]"
              />
            ))}
          </div>
          <div className="space-y-3 pt-2">
            <div className="h-4 w-full rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
            <div className="h-4 w-5/6 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
            <div className="h-4 w-2/3 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
          </div>
        </div>

        <div className="sm-card space-y-4 p-6">
          <div className="grid grid-cols-2 gap-3">
            <div className="h-11 rounded-[var(--sm-radius-md)] bg-[var(--sm-primary-soft)]" />
            <div className="h-11 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          </div>
          <div className="h-72 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          <div className="h-12 w-full rounded-[var(--sm-radius-md)] bg-[var(--sm-primary-soft)]" />
        </div>
      </div>

      <div className="sm-card p-6">
        <div className="flex gap-6 border-b border-[var(--sm-border-subtle)] pb-4">
          <div className="h-5 w-28 rounded-[var(--sm-radius-xs)] bg-[var(--sm-border)]" />
          <div className="h-5 w-24 rounded-[var(--sm-radius-xs)] bg-[var(--sm-surface-subtle)]" />
        </div>
        <div className="mt-6 space-y-4">
          <div className="h-20 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
          <div className="h-20 rounded-[var(--sm-radius-md)] bg-[var(--sm-surface-subtle)]" />
        </div>
      </div>
    </section>
  );
}
