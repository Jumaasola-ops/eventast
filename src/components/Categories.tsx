"use client";
import { useEffect, useState } from 'react';

export default function Categories() {
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'listCategories' })});
        const json = await res.json();
        if (!res.ok) throw new Error(json?.error || 'Failed to load categories');
        if (active) setCategories((json.categories || []).map((c: { name: string }) => String(c.name)));
      } catch {
        // ignore
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, []);

  const list = categories.length ? categories : loading ? [] : ['General'];

  return (
    <section className="w-full">
      <div className="max-w-6xl mx-auto text-center px-4 sm:px-6 lg:px-8">
        <h2 className="text-xl sm:text-2xl lg:text-3xl font-semibold text-emerald-700 mb-4 sm:mb-6 lg:mb-8">
          Explore by Category
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 lg:gap-8">
          {list.map((c) => (
            <div key={c} className="rounded-2xl bg-emerald-50/80 p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow duration-200 cursor-pointer group">
              <h3 className="text-base sm:text-lg lg:text-xl font-semibold text-emerald-800 group-hover:text-emerald-700 transition-colors duration-200">
                {c}
              </h3>
              <p className="text-sm text-emerald-600 mt-2 group-hover:text-emerald-500 transition-colors duration-200">
                Discover {c.toLowerCase()} events
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
