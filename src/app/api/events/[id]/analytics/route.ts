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
        totalTickets: 0 
      });
    }

    const client = await pg.connect();
    try {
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
          sum(quantity) as total_tickets
        from bookings_index 
        where event_id = $1`,
        [id]
      );

      const total = totalRes.rows[0] || { total_revenue: 0, total_tickets: 0 };

      return NextResponse.json({
        salesOverTime: salesRes.rows.map((row: any) => ({
          date: row.date,
          tickets: Number(row.tickets),
          revenue: Number(row.revenue || 0)
        })),
        byTier: tierRes.rows.map((row: any) => ({
          tier: row.tier,
          tickets: Number(row.tickets),
          revenue: Number(row.revenue || 0)
        })),
        totalRevenue: Number(total.total_revenue || 0),
        totalTickets: Number(total.total_tickets || 0)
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
