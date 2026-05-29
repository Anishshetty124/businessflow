export default function DashboardLoading() {
  return (
    <main className="mx-auto min-h-screen w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
      <div className="animate-pulse space-y-4">
        <div className="flex items-center justify-between rounded-[1.75rem] border border-white/10 bg-white/5 px-4 py-3">
          <div className="h-4 w-40 rounded-full bg-white/10" />
          <div className="h-8 w-24 rounded-full bg-white/10" />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="h-20 rounded-[1.5rem] bg-white/10" />
          <div className="h-20 rounded-[1.5rem] bg-white/10" />
        </div>

        <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-white/5 p-5">
          <div className="h-5 w-48 rounded-full bg-white/10" />
          <div className="h-16 rounded-[1.5rem] bg-white/10" />
          <div className="h-40 rounded-[1.5rem] bg-white/10" />
          <div className="h-40 rounded-[1.5rem] bg-white/10" />
        </div>
      </div>
    </main>
  );
}