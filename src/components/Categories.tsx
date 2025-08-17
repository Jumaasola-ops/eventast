"use client";

const categories = [
  "Music",
  "Business",
  "Technology",
  "Sports",
  "Religious",
  "Online",
];

export default function Categories() {
  return (
    <section className="w-full">
      <div className="max-w-6xl mx-auto text-center px-6">
        <h2 className="text-2xl font-semibold text-emerald-700 mb-6">Explore by Category</h2>

        <div className="flex gap-6 overflow-x-auto pb-4 px-6">
          {categories.map((c) => (
            <div key={c} className="min-w-[240px] flex-shrink-0 rounded-2xl bg-emerald-50/80 p-6 shadow-sm">
              <h3 className="text-lg font-semibold text-emerald-800">{c}</h3>
              <p className="text-sm text-emerald-600 mt-2">Discover {c.toLowerCase()} events</p>
            </div>
          ))}
          {/* spacer to ensure last card can scroll fully into view */}
          <div className="w-6 flex-shrink-0" aria-hidden />
        </div>
      </div>
    </section>
  );
}
