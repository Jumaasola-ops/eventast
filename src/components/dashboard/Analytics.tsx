'use client';

import { useEffect, useState, useMemo } from 'react';
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { TrendingUpRounded, TrendingDownRounded, PeopleRounded, LocalFireDepartmentRounded } from '@mui/icons-material';

type AnalyticsData = {
  event: {
    id: string;
    title: string;
    date: string;
    capacity: number;
    ticketsRemaining: number;
    occupancyRate: number;
  };
  salesOverTime: Array<{ date: string; tickets: number; revenue: number }>;
  bookingsByDay: Array<{ day: string; count: number }>;
  byTier: Array<{ tier: string; tickets: number; revenue: number }>;
  stats: {
    totalRevenue: number;
    totalTickets: number;
    uniqueCustomers: number;
    averageTicketPrice: number;
    conversionRate: number;
    cancellationRate: number;
    occupancyRate: number;
  };
  peakBookingTime: string;
  peakBookingCount: number;
};

interface AnalyticsProps {
  eventId?: string;
}

export default function Analytics({ eventId }: AnalyticsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [selectedMetric, setSelectedMetric] = useState<'revenue' | 'tickets'>('revenue');

  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    async function loadAnalytics() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/analytics`);
        if (!res.ok) throw new Error('Failed to load analytics');
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load analytics');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadAnalytics();
    return () => { cancelled = true; };
  }, [eventId]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="bg-gray-200 animate-pulse h-40 rounded-lg" />
        <div className="grid grid-cols-2 gap-4">
          <div className="bg-gray-200 animate-pulse h-32 rounded-lg" />
          <div className="bg-gray-200 animate-pulse h-32 rounded-lg" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
        {error || 'No analytics available'}
      </div>
    );
  }

  const COLORS = ['#059669', '#10b981', '#34d399', '#6ee7b7', '#a7f3d0'];

  return (
    <div className="space-y-6">
      {/* Event Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-lg font-semibold text-gray-900">{data.event.title}</h3>
        <p className="text-sm text-gray-600 mt-1">
          Event Date: {new Date(data.event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </p>
      </div>

      {/* Key Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Revenue */}
        <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-emerald-600">Total Revenue</p>
              <p className="text-2xl font-bold text-emerald-900 mt-2">
                KES {data.stats.totalRevenue.toLocaleString()}
              </p>
              <p className="text-xs text-emerald-700 mt-1">
                Avg per ticket: KES {data.stats.averageTicketPrice.toLocaleString()}
              </p>
            </div>
            <div className="p-3 bg-emerald-200 rounded-lg">
              <TrendingUpRounded className="text-emerald-700" />
            </div>
          </div>
        </div>

        {/* Total Tickets */}
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-blue-600">Tickets Sold</p>
              <p className="text-2xl font-bold text-blue-900 mt-2">{data.stats.totalTickets}</p>
              <p className="text-xs text-blue-700 mt-1">
                of {data.event.capacity} capacity
              </p>
            </div>
            <div className="p-3 bg-blue-200 rounded-lg">
              <LocalFireDepartmentRounded className="text-blue-700" />
            </div>
          </div>
        </div>

        {/* Occupancy Rate */}
        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-purple-600">Occupancy Rate</p>
              <p className="text-2xl font-bold text-purple-900 mt-2">{data.stats.occupancyRate}%</p>
              <p className="text-xs text-purple-700 mt-1">
                {data.event.ticketsRemaining} seats remaining
              </p>
            </div>
            <div className="p-3 bg-purple-200 rounded-lg">
              <PeopleRounded className="text-purple-700" />
            </div>
          </div>
        </div>

        {/* Unique Customers */}
        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-orange-600">Unique Customers</p>
              <p className="text-2xl font-bold text-orange-900 mt-2">{data.stats.uniqueCustomers}</p>
              <p className="text-xs text-orange-700 mt-1">
                Conversion: {data.stats.conversionRate}%
              </p>
            </div>
            <div className="p-3 bg-orange-200 rounded-lg">
              <PeopleRounded className="text-orange-700" />
            </div>
          </div>
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 uppercase">Peak Booking Time</p>
              <p className="text-xl font-bold text-gray-900 mt-2">{data.peakBookingTime}</p>
              <p className="text-xs text-gray-600 mt-1">{data.peakBookingCount} bookings</p>
            </div>
            <TrendingUpRounded className="text-blue-500 opacity-50" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 uppercase">Cancellation Rate</p>
              <p className="text-xl font-bold text-gray-900 mt-2">{data.stats.cancellationRate}%</p>
              <p className="text-xs text-gray-600 mt-1">Of total bookings</p>
            </div>
            <TrendingDownRounded className="text-red-500 opacity-50" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium text-gray-600 uppercase">Avg Conversion</p>
              <p className="text-xl font-bold text-gray-900 mt-2">{data.stats.conversionRate}%</p>
              <p className="text-xs text-gray-600 mt-1">Per customer</p>
            </div>
            <TrendingUpRounded className="text-green-500 opacity-50" />
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Over Time */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Sales Over Time</h4>
          {data.salesOverTime.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.salesOverTime}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="revenue" stroke="#059669" name="Revenue (KES)" />
                <Line type="monotone" dataKey="tickets" stroke="#3b82f6" name="Tickets" />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No sales data available</p>
          )}
        </div>

        {/* Ticket Distribution by Tier */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Tickets by Tier</h4>
          {data.byTier.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={data.byTier}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ tier, tickets }) => `${tier}: ${tickets}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="tickets"
                >
                  {data.byTier.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No tier data available</p>
          )}
        </div>

        {/* Bookings by Day */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Bookings by Day of Week</h4>
          {data.bookingsByDay.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.bookingsByDay}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="count" fill="#059669" name="Bookings" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No booking data available</p>
          )}
        </div>

        {/* Revenue by Tier */}
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Revenue by Tier</h4>
          {data.byTier.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.byTier}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="tier" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="revenue" fill="#8b5cf6" name="Revenue (KES)" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No revenue data available</p>
          )}
        </div>
      </div>
    </div>
  );
}
