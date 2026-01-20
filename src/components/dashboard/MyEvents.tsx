'use client';

import { useState, useEffect, useCallback } from 'react';
import Image from 'next/image';
import { useAuth } from '@/hooks/useAuth';
import { DeleteRounded, EditRounded, AnalyticsRounded, EventRounded } from '@mui/icons-material';
import { useRouter } from 'next/navigation';

interface Event {
  id: string;
  title: string;
  date: string;
  time?: string;
  venue: string;
  category?: string;
  description?: string;
  organizer?: string;
  banner_url?: string;
  tickets?: Array<{ name: string; price: number }>;
}

export default function MyEvents() {
  const { user } = useAuth();
  const router = useRouter();
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/events');
      const data = await response.json();
      
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch events');
      }

      // Show all events from database
      setEvents(data.events || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch events');
      setEvents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const handleDelete = async (eventId: string) => {
    try {
      setDeleting(eventId);
      const response = await fetch(`/api/events/${eventId}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to delete event');
      }

      // Remove from local state
      setEvents(events.filter(e => e.id !== eventId));
      setShowDeleteConfirm(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600"></div>
      </div>
    );
  }

  if (events.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
        <EventRounded className="mx-auto mb-4 text-gray-400" sx={{ fontSize: 48 }} />
        <h3 className="text-lg font-semibold text-gray-900 mb-2">No Events Created Yet</h3>
        <p className="text-gray-600 mb-6">Start by creating your first event to manage and track bookings</p>
        <button
          onClick={() => router.push('/events/create')}
          className="inline-flex items-center px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
        >
          <span className="mr-2">+</span>
          Create Event
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          {error}
        </div>
      )}

      <div className="grid gap-4">
        {events.map((event) => (
          <div
            key={event.id}
            className="bg-white rounded-lg border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
          >
            <div className="flex flex-col sm:flex-row">
              {/* Banner */}
              {event.banner_url && (
                <div className="sm:w-48 h-48 sm:h-auto flex-shrink-0 bg-gray-200 relative">
                  <Image
                    src={event.banner_url}
                    alt={event.title}
                    fill
                    className="object-cover"
                  />
                </div>
              )}

              {/* Content */}
              <div className="flex-1 p-4 sm:p-6 flex flex-col justify-between">
                <div>
                  <h3 className="text-xl font-semibold text-gray-900 mb-2">{event.title}</h3>
                  {event.description && (
                    <p className="text-gray-600 text-sm mb-3 line-clamp-2">{event.description}</p>
                  )}

                  <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                    {event.date && (
                      <div className="flex items-center">
                        <span className="font-medium mr-1">📅</span>
                        {event.date}
                        {event.time && ` at ${event.time}`}
                      </div>
                    )}
                    {event.venue && (
                      <div className="flex items-center">
                        <span className="font-medium mr-1">📍</span>
                        {event.venue}
                      </div>
                    )}
                    {event.category && (
                      <div className="inline-block px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-medium">
                        {event.category}
                      </div>
                    )}
                  </div>

                  {event.tickets && event.tickets.length > 0 && (
                    <div className="text-sm text-gray-600">
                      <span className="font-medium">Tickets:</span> {event.tickets.map(t => `${t.name} (Ksh${t.price})`).join(', ')}
                    </div>
                  )}
                </div>

                {/* Actions */}
                <div className="flex gap-2 mt-4">
                  <button
                    onClick={() => router.push(`/api/events/${encodeURIComponent(event.id)}/analytics?eventId=${event.id}`)}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors"
                    title="View analytics"
                  >
                    <AnalyticsRounded sx={{ fontSize: 16 }} />
                    <span className="hidden sm:inline">Analytics</span>
                  </button>

                  <button
                    onClick={() => router.push(`/events/${event.id}/edit`)}
                    className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
                    title="Edit event"
                  >
                    <EditRounded sx={{ fontSize: 16 }} />
                    <span className="hidden sm:inline">Edit</span>
                  </button>

                  {showDeleteConfirm === event.id ? (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleDelete(event.id)}
                        disabled={deleting === event.id}
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors disabled:opacity-50"
                      >
                        {deleting === event.id ? '...' : 'Confirm'}
                      </button>
                      <button
                        onClick={() => setShowDeleteConfirm(null)}
                        disabled={deleting === event.id}
                        className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      onClick={() => setShowDeleteConfirm(event.id)}
                      className="inline-flex items-center gap-2 px-3 py-2 text-sm bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors"
                      title="Delete event"
                    >
                      <DeleteRounded sx={{ fontSize: 16 }} />
                      <span className="hidden sm:inline">Delete</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
