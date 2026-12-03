export default function WorkspaceLoading() {
  return (
    <div aria-busy="true" aria-label="Memuat halaman" className="space-y-7 animate-pulse">
      <div className="border-b border-[var(--border-hairline)] pb-6 space-y-2.5">
        <div className="h-3 w-40 rounded-[2px] bg-[var(--bg-muted)]" />
        <div className="h-8 w-72 rounded-[2px] bg-[var(--bg-muted)]" />
        <div className="h-4 w-96 max-w-full rounded-[2px] bg-[var(--bg-subtle)]" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((idx) => (
          <div
            key={idx}
            className="h-24 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] p-4"
          />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="h-72 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] lg:col-span-8" />
        <div className="h-72 rounded-[2px] border border-[var(--border-hairline)] bg-[var(--bg-paper)] lg:col-span-4" />
      </div>
    </div>
  );
}
