import Link from "next/link";

export const metadata = {
  title: "Book Tickets - EventAst",
  description: "Start the booking flow for events on EventAst.",
};

export default function BookPage() {
  return (
    <main className="min-h-screen bg-emerald-50 text-emerald-900 p-6 sm:p-12">
      <div className="max-w-4xl mx-auto">
        <section className="bg-white/90 rounded-xl shadow-md p-8">
          <h1 className="text-3xl font-extrabold">Book Tickets</h1>
          <p className="mt-3 text-emerald-700">This area will host the booking flow for events.</p>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="p-4 border rounded">
              <h2 className="font-semibold">Browse events</h2>
              <p className="text-sm mt-2">Search and select an event to continue to checkout.</p>
              <Link href="/" className="inline-block mt-3 px-4 py-2 rounded bg-emerald-600 text-white">Browse Events</Link>
            </div>

            <div className="p-4 border rounded">
              <h2 className="font-semibold">Create an event</h2>
              <p className="text-sm mt-2">If you want to publish an event to receive bookings, create it here.</p>
              <Link href="/events/create" className="inline-block mt-3 px-4 py-2 rounded bg-emerald-600 text-white">Create an Event</Link>
            </div>
          </div>

          <div className="mt-6 text-sm text-emerald-600">
            <p>No booking backend is connected yet — this page is a placeholder to prevent 404s and guide users to the booking or create flows.</p>
          </div>
        </section>
      </div>
    </main>
  );
}
