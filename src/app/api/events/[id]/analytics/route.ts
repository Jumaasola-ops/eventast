import { NextRequest, NextResponse } from 'next/server';
import { getPg } from '@/lib/supabase';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    if (!id) {
      return NextResponse.json({ error: 'Missing event ID' }, { status: 400 });
    }

    const pg = getPg();
    if (!pg) {
      return NextResponse.json({ 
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
      });
    }

    const client = await pg.connect();
    try {
      const eventId = String(id).replace(/[^a-zA-Z0-9_-]/g, '');
      const bookingsTable = `e_${eventId}_bookings`;

      // Get sales by date
      const salesRes = await client.query(
        `select 
          created_at::date as date,
          count(*) as tickets,
          sum(total)::numeric as revenue
        from bookings_index 
        where event_id = $1 
        group by created_at::date
        order by created_at::date`,
        [id]
      );

      // Get sales by tier
      const tierRes = await client.query(
        `select 
          tier,
          count(*) as tickets,
          sum(total)::numeric as revenue
        from bookings_index 
        where event_id = $1 
        group by tier
        order by tier`,
        [id]
      );

      // Get total stats
      const totalRes = await client.query(
        `select 
          sum(total)::numeric as total_revenue,
          sum(quantity) as total_tickets,
          count(distinct user_email) as unique_customers
        from bookings_index 
        where event_id = $1`,
        [id]
      );

      // Get bookings by day of week
      const dayOfWeekRes = await client.query(
        `select 
          to_char(created_at, 'Dy') as day_name,
          count(*) as booking_count
        from bookings_index 
        where event_id = $1
        group by to_char(created_at, 'Dy')`,
        [id]
      );

      // Get peak booking hour
      const peakHourRes = await client.query(
        `select 
          to_char(created_at, 'HH24:00') as hour,
          count(*) as booking_count
        from bookings_index 
        where event_id = $1
        group by to_char(created_at, 'HH24:00')
        order by booking_count desc
        limit 1`,
        [id]
      );

      // Get event details for capacity
      const eventRes = await client.query(
        'select capacity, title, date from events where id = $1',
        [id]
      );

      const eventDetails = eventRes.rows[0] || { capacity: 0, title: '', date: null };
      const totalTickets = Number(totalRes.rows[0]?.total_tickets || 0);
      const capacity = Number(eventDetails.capacity) || 1000;
      const occupancyRate = Math.round((totalTickets / capacity) * 100);
      const ticketsRemaining = Math.max(0, capacity - totalTickets);

      // Get cancellation stats
      const cancellationRes = await client.query(
        `select 
          status,
          count(*) as count
        from bookings_index 
        where event_id = $1
        group by status`,
        [id]
      );

      const statsByStatus = cancellationRes.rows.reduce((acc: any, row: any) => {
        acc[row.status] = Number(row.count);
        return acc;
      }, {});

      const confirmedCount = statsByStatus.confirmed || 0;
      const cancelledCount = statsByStatus.cancelled || 0;
      const totalBookings = confirmedCount + cancelledCount;
      const cancellationRate = totalBookings > 0 ? Math.round((cancelledCount / totalBookings) * 100) : 0;

      const total = totalRes.rows[0] || { total_revenue: 0, total_tickets: 0, unique_customers: 0 };
      const totalRevenue = Number(total.total_revenue || 0);
      const uniqueCustomers = Number(total.unique_customers || 0);
      const averageTicketPrice = totalTickets > 0 ? Math.round((totalRevenue / totalTickets) * 100) / 100 : 0;

      return NextResponse.json({
        event: {
          id,
          title: eventDetails.title,
          date: eventDetails.date,
          capacity,
          ticketsRemaining,
          occupancyRate
        },
        salesOverTime: salesRes.rows.map((row: any) => ({
          date: row.date,
          tickets: Number(row.tickets),
          revenue: Number(row.revenue || 0)
        })),
        bookingsByDay: dayOfWeekRes.rows.map((row: any) => ({
          day: row.day_name,
          count: Number(row.booking_count)
        })),
        byTier: tierRes.rows.map((row: any) => ({
          tier: row.tier,
          tickets: Number(row.tickets),
          revenue: Number(row.revenue || 0)
        })),
        stats: {
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalTickets,
          uniqueCustomers,
          averageTicketPrice,
          conversionRate: uniqueCustomers > 0 ? Math.round((totalTickets / uniqueCustomers) * 100) : 0,
          cancellationRate,
          occupancyRate
        },
        peakBookingTime: peakHourRes.rows[0]?.hour || 'N/A',
        peakBookingCount: peakHourRes.rows[0]?.booking_count || 0
      });
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'Failed to fetch analytics';
    console.error('[GET /api/events/:id/analytics] Error:', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
