"use client";

export default function UpcomingCarousel() {
  return (
    <section className="w-full">
      <div className="bg-emerald-50 py-12">
        <div className="max-w-6xl mx-auto text-center px-6">
          <h2 className="text-2xl font-semibold text-emerald-700 mb-6">Upcoming Events</h2>

          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-emerald-600 border-solid mb-4" role="status" aria-label="loading" />
            <div className="text-sm text-emerald-600">Loading amazing events...</div>
          </div>
        </div>
      </div>
    </section>
  );
}
