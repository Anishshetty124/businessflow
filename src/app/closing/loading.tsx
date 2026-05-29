export default function Loading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-xl flex-col px-4 pb-32 pt-3 sm:px-6">
      <div className="animate-pulse space-y-4">
        <div className="flex items-center justify-between rounded-3xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="h-4 w-28 rounded-full bg-white/10" />
          <div className="h-8 w-24 rounded-full bg-white/10" />
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
          <div className="h-4 w-36 rounded-full bg-white/10" />
          <div className="mt-4 h-8 w-52 rounded-2xl bg-white/10" />
          <div className="mt-3 h-4 w-4/5 rounded-full bg-white/10" />
        </div>

        <div className="space-y-2 rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
          <div className="h-3 w-24 rounded-full bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
        </div>

        <div className="space-y-2 rounded-[1.5rem] border border-white/10 bg-white/5 p-4">
          <div className="h-3 w-24 rounded-full bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
        </div>

        <div className="rounded-[1.75rem] border border-white/10 bg-white/5 p-4">
          <div className="h-4 w-40 rounded-full bg-white/10" />
          <div className="mt-3 h-56 rounded-[1.5rem] bg-white/10" />
        </div>

        <div className="h-16 rounded-[1.5rem] border border-green-500/20 bg-green-500/15" />
      </div>
    </main>
  );
}