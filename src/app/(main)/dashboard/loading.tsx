// Aparece na hora em que um link do painel é clicado, enquanto o servidor monta a página.
export default function DashboardLoading() {
  return (
    <div aria-busy="true" aria-live="polite" className="flex flex-col gap-6">
      <span className="sxp-loadbar" aria-hidden="true" />
      <span className="sr-only">Carregando…</span>
      <div className="flex items-end justify-between gap-4">
        <div className="space-y-3">
          <div className="sxp-skel h-3 w-24" />
          <div className="sxp-skel h-7 w-64" />
        </div>
        <div className="sxp-skel h-9 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-[22px] bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
            <div className="sxp-skel h-3 w-20" />
            <div className="sxp-skel mt-4 h-7 w-28" />
            <div className="sxp-skel mt-6 h-2 w-full" />
          </div>
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="h-72 rounded-[22px] bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
          <div className="sxp-skel h-3 w-32" />
          <div className="mt-8 flex h-44 items-end gap-2">
            {[40, 65, 30, 80, 55, 90, 45, 70, 60, 85, 50, 75].map((h, i) => (
              <div key={i} className="sxp-skel flex-1 rounded-md" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>
        <div className="h-72 space-y-3 rounded-[22px] bg-card p-5 shadow-[inset_0_0_0_1px_var(--border)]">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="sxp-skel h-4 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
