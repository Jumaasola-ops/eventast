'use client';

import { useEffect, useState } from 'react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { TrendingUpRounded, CalendarTodayRounded, WarningRounded } from '@mui/icons-material';

type TrendData = {
  dailyBookings: Array<{
    date: string;
    bookings: number;
    revenue: number;
    avgTicketPrice: number;
  }>;
  hourlyPatterns: Array<{
    hour: string;
    bookings: number;
    percentage: number;
  }>;
  weeklyTrend: Array<{
    week: string;
    bookings: number;
    revenue: number;
  }>;
  metrics: {
    totalBookings: number;
    avgDailyBookings: number;
    peakDay: string;
    peakDayCount: number;
    averageTicketPrice: number;
    totalRevenue: number;
    bookingVelocity: number; // bookings per day
    daysToFull: number | null;
  };
};

interface BookingTrendsProps {
  eventId?: string;
  capacity?: number;
}

export default function BookingTrends({ eventId, capacity = 1000 }: BookingTrendsProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TrendData | null>(null);

  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    async function loadTrends() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/events/${eventId}/trends`);
        if (!res.ok) {
          // If trends endpoint doesn't exist, fetch analytics as fallback
          const analyticsRes = await fetch(`/api/events/${eventId}/analytics`);
          if (!analyticsRes.ok) throw new Error('Failed to load trends');
          const analyticsData = await analyticsRes.json();
          
          // Transform analytics data to trends format
          const trendData: TrendData = {
            dailyBookings: analyticsData.salesOverTime.map((item: any) => ({
              date: item.date,
              bookings: item.tickets,
              revenue: item.revenue,
              avgTicketPrice: item.tickets > 0 ? item.revenue / item.tickets : 0,
            })),
            hourlyPatterns: [],
            weeklyTrend: [],
            metrics: {
              totalBookings: analyticsData.stats.totalTickets,
              avgDailyBookings: analyticsData.salesOverTime.length > 0 
                ? Math.round(analyticsData.stats.totalTickets / analyticsData.salesOverTime.length)
                : 0,
              peakDay: analyticsData.peakBookingTime,
              peakDayCount: analyticsData.peakBookingCount,
              averageTicketPrice: analyticsData.stats.averageTicketPrice,
              totalRevenue: analyticsData.stats.totalRevenue,
              bookingVelocity: analyticsData.salesOverTime.length > 0
                ? Math.round(analyticsData.stats.totalTickets / analyticsData.salesOverTime.length * 10) / 10
                : 0,
              daysToFull: analyticsData.event.occupancyRate >= 100 
                ? 0 
                : null,
            },
          };
          if (!cancelled) setData(trendData);
          return;
        }
        const json = await res.json();
        if (!cancelled) setData(json);
      } catch (e: unknown) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'Failed to load trends');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadTrends();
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
        {error || 'No trend data available'}
      </div>
    );
  }

  const getVelocityColor = (velocity: number) => {
    if (velocity > 10) return 'text-green-600';
    if (velocity > 5) return 'text-emerald-600';
    return 'text-orange-600';
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Bookings */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{data.metrics.totalBookings}</p>
              <p className="text-xs text-gray-600 mt-1">Tickets sold</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <CalendarTodayRounded className="text-blue-600" />
            </div>
          </div>
        </div>

        {/* Booking Velocity */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Booking Velocity</p>
              <p className={`text-2xl font-bold mt-2 ${getVelocityColor(data.metrics.bookingVelocity)}`}>
                {data.metrics.bookingVelocity}/day
              </p>
              <p className="text-xs text-gray-600 mt-1">Average per day</p>
            </div>
            <div className="p-3 bg-emerald-100 rounded-lg">
              <TrendingUpRounded className="text-emerald-600" />
            </div>
          </div>
        </div>

        {/* Avg Daily Bookings */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Avg Daily</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">{data.metrics.avgDailyBookings}</p>
              <p className="text-xs text-gray-600 mt-1">Bookings per day</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <CalendarTodayRounded className="text-purple-600" />
            </div>
          </div>
        </div>

        {/* Days to Full */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Status</p>
              <p className="text-2xl font-bold text-gray-900 mt-2">
                {data.metrics.daysToFull === 0 ? 'Sold Out' : data.metrics.daysToFull ? `${data.metrics.daysToFull}d` : 'N/A'}
              </p>
              <p className="text-xs text-gray-600 mt-1">
                {data.metrics.daysToFull === 0 ? 'Event is full' : 'Days until capacity'}
              </p>
            </div>
            <div className={`p-3 ${data.metrics.daysToFull === 0 ? 'bg-green-100' : 'bg-orange-100'} rounded-lg`}>
              <WarningRounded className={data.metrics.daysToFull === 0 ? 'text-green-600' : 'text-orange-600'} />
            </div>
          </div>
        </div>
      </div>

      {/* Daily Bookings Trend */}
      <div className="bg-white rounded-lg shadow p-6">
        <h4 className="font-semibold text-gray-900 mb-4">Daily Booking Trend</h4>
        {data.dailyBookings.length > 0 ? (
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={data.dailyBookings}>
              <defs>
                <linearGradient id="colorBookings" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.8}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0.1}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Area 
                type="monotone" 
                dataKey="bookings" 
                stroke="#059669" 
                fillOpacity={1} 
                fill="url(#colorBookings)"
                name="Daily Bookings"
              />
            </AreaChart>
          </ResponsiveContainer>
        ) : (
          <p className="text-gray-500 text-center py-12">No booking data available</p>
        )}
      </div>

      {/* Revenue Trend & Average Ticket Price */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Daily Revenue</h4>
          {data.dailyBookings.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.dailyBookings}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `KES ${Number(value).toLocaleString()}`} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="#8b5cf6" 
                  name="Revenue (KES)"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No revenue data available</p>
          )}
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h4 className="font-semibold text-gray-900 mb-4">Avg Ticket Price Trend</h4>
          {data.dailyBookings.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.dailyBookings}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip formatter={(value) => `KES ${Number(value).toLocaleString()}`} />
                <Legend />
                <Line 
                  type="monotone" 
                  dataKey="avgTicketPrice" 
                  stroke="#f59e0b" 
                  name="Avg Price (KES)"
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No pricing data available</p>
          )}
        </div>
      </div>

      {/* Peak Booking Info */}
      <div className="bg-gradient-to-r from-emerald-50 to-teal-50 rounded-lg shadow p-6 border border-emerald-200">
        <div className="flex items-start space-x-4">
          <div className="p-3 bg-emerald-200 rounded-lg">
            <TrendingUpRounded className="text-emerald-700" />
          </div>
          <div>
            <h4 className="font-semibold text-emerald-900">Peak Booking Insights</h4>
            <p className="text-sm text-emerald-700 mt-2">
              <strong>Busiest Day:</strong> {data.metrics.peakDay || 'N/A'} with {data.metrics.peakDayCount} bookings
            </p>
            <p className="text-sm text-emerald-700">
              <strong>Average Ticket Price:</strong> KES {data.metrics.averageTicketPrice.toLocaleString()}
            </p>
            <p className="text-sm text-emerald-700">
              <strong>Total Revenue:</strong> KES {data.metrics.totalRevenue.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
