import { redirect } from 'next/navigation';

export default function EventsIndexPage() {
  // Redirect /events to the main listing at /book
  redirect('/book');
}
