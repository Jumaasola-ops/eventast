"use client";

export default function Featured() {
  return (
    <section className="w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 sm:mb-6">
        <h2 className="text-lg sm:text-xl lg:text-2xl font-semibold mb-2 sm:mb-0">Featured / Trending</h2>
        <span className="text-sm text-neutral-500">No feed connected</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
        <div className="p-4 sm:p-6 rounded-xl border border-gray-100 shadow-sm bg-white/60 hover:shadow-md transition-shadow duration-200">
          <div className="h-28 sm:h-36 bg-gray-100 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400 text-sm sm:text-base p-4 text-center">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-base sm:text-lg">&nbsp;</h3>
        </div>

        <div className="p-4 sm:p-6 rounded-xl border border-gray-100 shadow-sm bg-white/60 hover:shadow-md transition-shadow duration-200">
          <div className="h-28 sm:h-36 bg-gray-100 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400 text-sm sm:text-base p-4 text-center">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-base sm:text-lg">&nbsp;</h3>
        </div>

        <div className="p-4 sm:p-6 rounded-xl border border-gray-100 shadow-sm bg-white/60 hover:shadow-md transition-shadow duration-200">
          <div className="h-28 sm:h-36 bg-gray-100 rounded-md mb-3 border border-dashed border-gray-200 flex items-center justify-center text-neutral-400 text-sm sm:text-base p-4 text-center">
            Featured events will appear here when connected.
          </div>
          <h3 className="font-semibold text-base sm:text-lg">&nbsp;</h3>
        </div>
      </div>
    </section>
  );
}
