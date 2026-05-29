export default function SignupLoading() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-6xl items-center px-5 py-8 sm:px-8 lg:px-10">
      <div className="grid w-full gap-6 rounded-[2rem] border border-white/10 bg-white/5 p-4 shadow-2xl shadow-black/20 backdrop-blur-xl lg:grid-cols-[0.95fr_1.05fr] sm:p-6">
        <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-white/5 p-6">
          <div className="h-4 w-32 animate-pulse rounded-full bg-white/10" />
          <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-white/10" />
          <div className="h-4 w-full animate-pulse rounded-full bg-white/10" />
          <div className="h-4 w-5/6 animate-pulse rounded-full bg-white/10" />
        </div>
        <div className="space-y-4 rounded-[1.75rem] border border-white/10 bg-panel/80 p-6">
          <div className="h-10 w-40 animate-pulse rounded-full bg-white/10" />
          <div className="space-y-3">
            <div className="h-14 w-full animate-pulse rounded-2xl bg-white/10" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-white/10" />
            <div className="h-14 w-full animate-pulse rounded-2xl bg-white/10" />
          </div>
        </div>
      </div>
    </main>
  );
}