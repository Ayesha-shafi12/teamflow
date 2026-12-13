export default function Loading() {
  return (
    <div className="animate-pulse space-y-6" aria-busy="true" aria-label="Loading">
      <div className="space-y-2">
        <div className="h-7 w-48 rounded-md bg-muted" />
        <div className="h-4 w-72 rounded-md bg-muted" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="h-24 rounded-xl bg-muted" />
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="h-64 rounded-xl bg-muted lg:col-span-2" />
        <div className="h-64 rounded-xl bg-muted" />
      </div>
    </div>
  );
}
