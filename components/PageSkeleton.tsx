export default function PageSkeleton() {
  return (
    <div className="min-h-dvh animate-pulse bg-zinc-950 px-4 pt-24 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="h-12 w-2/3 rounded-2xl bg-white/5 sm:w-1/3" />
        <div className="mt-4 h-5 w-1/2 rounded-lg bg-white/5 sm:w-1/4" />
        <div className="mt-24 grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-3xl border border-white/5 bg-white/[0.03]">
              <div className="aspect-square bg-white/5" />
              <div className="space-y-3 p-4">
                <div className="h-4 w-3/4 rounded bg-white/5" />
                <div className="h-6 w-1/3 rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}