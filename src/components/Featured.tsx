"use client";

export default function Featured() {
  return (
    <section className="w-full max-w-6xl">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Featured / Trending</h2>
        <span className="text-sm text-neutral-500">No feed connected</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-5">
        <div className="p-6 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm bg-white/60 dark:bg-neutral-900/50">
          <div className="h-36 bg-gray-100 dark:bg-neutral-800 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-lg">&nbsp;</h3>
        </div>

        <div className="p-6 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm bg-white/60 dark:bg-neutral-900/50">
          <div className="h-36 bg-gray-100 dark:bg-neutral-800 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-lg">&nbsp;</h3>
        </div>

        <div className="p-6 rounded-xl border border-gray-100 dark:border-neutral-800 shadow-sm bg-white/60 dark:bg-neutral-900/50">
          <div className="h-36 bg-gray-100 dark:bg-neutral-800 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-lg">&nbsp;</h3>
        </div>
      </div>
    </section>
  );
}
