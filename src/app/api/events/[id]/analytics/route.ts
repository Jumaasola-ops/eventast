import { NextRequest, NextResponse } from 'next/server';
import { supabaseAdmin } from '@/lib/supabase';
import { cachedQuery } from '@/lib/cache';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    // Use cached query with 5-minute TTL
    const data = await cachedQuery(
      'analytics',
      [id],
      async () => fetchAnalyticsData(id),
      5 * 60 * 1000 // 5 minutes
    );

    return NextResponse.json(data);
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to fetch analytics';
    console.error('[GET /api/events/:id/analytics] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

async function fetchAnalyticsData(id: string) {
  if (!supabaseAdmin) {
    return {
      salesOverTime: [],
      byTier: [],
      totalRevenue: 0,
      totalTickets: 0,
      conversionRate: 0,
      averageTicketPrice: 0,
      peakBookingTime: null,
      cancellationRate: 0,
      bookingsByDay: [],
      ticketsRemaining: 0,
      occupancyRate: 0
    };
  }

  try {
    // Get all bookings for this event
    const { data: bookings, error: bookingsError } = await supabaseAdmin
      .from('bookings_index')
      .select('created_at, tier, total, quantity, status, user_email')
      .eq('event_id', id);

    if (bookingsError) throw bookingsError;

    // Get event details
    const { data: events, error: eventError } = await supabaseAdmin
      .from('events')
      .select('id, title, date, capacity')
      .eq('id', id)
      .single();

    if (eventError) throw eventError;

    const bookingsList = bookings || [];
    const eventDetails = events || { capacity: 0, title: '', date: null };

    // Process bookings data
    const salesByDate: Record<string, { tickets: number; revenue: number }> = {};
    const salesByTier: Record<string, { tickets: number; revenue: number }> = {};
    const bookingsByDay: Record<string, number> = {};
    const bookingsByHour: Record<string, number> = {};
    const statsByStatus: Record<string, number> = {};
    const uniqueCustomers = new Set<string>();
    let totalRevenue = 0;
    let totalTickets = 0;

    bookingsList.forEach((booking: any) => {
      const createdAt = new Date(booking.created_at);
      const dateKey = createdAt.toISOString().split('T')[0];
      const dayName = createdAt.toLocaleDateString('en-US', { weekday: 'short' });
      const hour = createdAt.getHours().toString().padStart(2, '0') + ':00';
      const tier = booking.tier || 'unknown';
      const revenue = Number(booking.total) || 0;
      const quantity = Number(booking.quantity) || 1;

      // Sales by date
      if (!salesByDate[dateKey]) salesByDate[dateKey] = { tickets: 0, revenue: 0 };
      salesByDate[dateKey].tickets += quantity;
      salesByDate[dateKey].revenue += revenue;

      // Sales by tier
      if (!salesByTier[tier]) salesByTier[tier] = { tickets: 0, revenue: 0 };
      salesByTier[tier].tickets += quantity;
      salesByTier[tier].revenue += revenue;

      // Bookings by day
      bookingsByDay[dayName] = (bookingsByDay[dayName] || 0) + 1;

      // Bookings by hour
      bookingsByHour[hour] = (bookingsByHour[hour] || 0) + 1;

      // Status tracking
      statsByStatus[booking.status || 'confirmed'] = (statsByStatus[booking.status || 'confirmed'] || 0) + 1;

      // Unique customers
      if (booking.user_email) uniqueCustomers.add(booking.user_email);

      // Totals
      totalRevenue += revenue;
      totalTickets += quantity;
    });

    // Format sales over time
    const salesOverTime = Object.entries(salesByDate)
      .sort(([dateA], [dateB]) => dateA.localeCompare(dateB))
      .map(([date, data]) => ({
        date,
        tickets: data.tickets,
        revenue: data.revenue
      }));

    // Format by tier
    const byTier = Object.entries(salesByTier).map(([tier, data]) => ({
      tier,
      tickets: data.tickets,
      revenue: data.revenue
    }));

    // Format bookings by day
    const bookingsByDayArray = Object.entries(bookingsByDay).map(([day, count]) => ({
      day,
      count
    }));

    // Get peak booking hour
    const peakHour = Object.entries(bookingsByHour).sort(([, a], [, b]) => b - a)[0];
    const peakBookingTime = peakHour?.[0] || 'N/A';
    const peakBookingCount = peakHour?.[1] || 0;

    // Calculate metrics
    const capacity = Number(eventDetails.capacity) || 1000;
    const ticketsRemaining = Math.max(0, capacity - totalTickets);
    const occupancyRate = Math.round((totalTickets / capacity) * 100);
    const averageTicketPrice = totalTickets > 0 ? Math.round((totalRevenue / totalTickets) * 100) / 100 : 0;
    const conversionRate = uniqueCustomers.size > 0 ? Math.round((totalTickets / uniqueCustomers.size) * 100) : 0;

    // Calculate cancellation rate
    const confirmedCount = statsByStatus.confirmed || 0;
    const cancelledCount = statsByStatus.cancelled || 0;
    const totalBookings = confirmedCount + cancelledCount;
    const cancellationRate = totalBookings > 0 ? Math.round((cancelledCount / totalBookings) * 100) : 0;

    return {
      event: {
        id,
        title: eventDetails.title,
        date: eventDetails.date,
        capacity,
        ticketsRemaining,
        occupancyRate
      },
      salesOverTime,
      bookingsByDay: bookingsByDayArray,
      byTier,
      stats: {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        totalTickets,
        uniqueCustomers: uniqueCustomers.size,
        averageTicketPrice,
        conversionRate,
        cancellationRate,
        occupancyRate
      },
      peakBookingTime,
      peakBookingCount
    };
  } catch (error) {
    console.error('[fetchAnalyticsData] Error:', error);
    return {
      salesOverTime: [],
      byTier: [],
      totalRevenue: 0,
      totalTickets: 0,
      conversionRate: 0,
      averageTicketPrice: 0,
      peakBookingTime: null,
      cancellationRate: 0,
      bookingsByDay: [],
      ticketsRemaining: 0,
      occupancyRate: 0
    };
  }
}
