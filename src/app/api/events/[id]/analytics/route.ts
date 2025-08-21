import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, ensurePerEventTables, getPg } from '../../../../../lib/supabase';

export async function GET(_: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const pg = getPg();
  if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

  await pg.connect();
  try {
    await ensureBaseTables();
    await ensurePerEventTables(id);

    const safeId = id.replace(/[^a-zA-Z0-9_-]/g, '');
    const bookingsTable = `e_${safeId}_bookings`;
    const attendeesTable = `e_${safeId}_attendees`;

    // Totals
    const totalsRes = await pg.query(
      `select 
         coalesce(sum(quantity),0)::int as tickets_sold,
         count(distinct user_email)::int as unique_buyers,
         coalesce(sum(total),0)::numeric as revenue
       from ${bookingsTable}
       where coalesce(payment_status, 'success') = 'success'`
    );
    const totalsRow = totalsRes.rows[0] || { tickets_sold: 0, unique_buyers: 0, revenue: 0 };

    // Sales over time (daily)
    const timeRes = await pg.query(
      `select date_trunc('day', created_at)::date as day,
              sum(quantity)::int as tickets,
              coalesce(sum(total),0)::numeric as revenue
         from ${bookingsTable}
        where coalesce(payment_status, 'success') = 'success'
        group by 1
        order by 1`
    );

    // By tier
    const tiersRes = await pg.query(
      `select tier,
              sum(quantity)::int as tickets,
              coalesce(sum(total),0)::numeric as revenue
         from ${bookingsTable}
        where coalesce(payment_status, 'success') = 'success'
        group by tier
        order by tickets desc`
    );

    // Payment methods
    const pmRes = await pg.query(
      `select coalesce(payment_method, 'unknown') as method,
              count(*)::int as count,
              coalesce(sum(total),0)::numeric as revenue
         from ${bookingsTable}
        where coalesce(payment_status, 'success') = 'success'
        group by 1
        order by count desc`
    );

    // Email domains (demographics proxy)
    const domRes = await pg.query(
      `select lower(split_part(user_email, '@', 2)) as domain,
              count(*)::int as count
         from ${bookingsTable}
        group by 1
        order by count desc
        limit 10`
    );

    // Check-ins
    const chkRes = await pg.query(
      `select count(*)::int as total_attendees,
              coalesce(sum(case when checked_in then 1 else 0 end),0)::int as checked_in
         from ${attendeesTable}`
    );
    const chkRow = chkRes.rows[0] || { total_attendees: 0, checked_in: 0 };

    // Sources from payments_sessions metadata (utm_source if present)
    const srcRes = await pg.query(
      `select coalesce(metadata->>'utm_source', 'direct') as source,
              count(*)::int as count
         from payments_sessions
        where event_id = $1
        group by 1
        order by count desc`,
      [id]
    );

    type TimeRow = { day: string; tickets: number; revenue: number };
    type TierRow = { tier: string; tickets: number; revenue: number };
    type PMRow = { method: string; count: number; revenue: number };
    type DomRow = { domain: string; count: number };
    type SrcRow = { source: string; count: number };

    return NextResponse.json({
      totals: {
        ticketsSold: Number(totalsRow.tickets_sold || 0),
        uniqueBuyers: Number(totalsRow.unique_buyers || 0),
        revenue: Number(totalsRow.revenue || 0),
      },
      salesOverTime: timeRes.rows.map((r: TimeRow) => ({ day: String(r.day), tickets: Number(r.tickets), revenue: Number(r.revenue) })),
      byTier: tiersRes.rows.map((r: TierRow) => ({ tier: String(r.tier), tickets: Number(r.tickets), revenue: Number(r.revenue) })),
      paymentMethods: pmRes.rows.map((r: PMRow) => ({ method: String(r.method), count: Number(r.count), revenue: Number(r.revenue) })),
      emailDomains: domRes.rows.map((r: DomRow) => ({ domain: String(r.domain), count: Number(r.count) })),
      checkins: { total: Number(chkRow.total_attendees || 0), checkedIn: Number(chkRow.checked_in || 0) },
      sources: srcRes.rows.map((r: SrcRow) => ({ source: String(r.source), count: Number(r.count) })),
    });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Failed to compute analytics';
    return NextResponse.json({ error: msg }, { status: 500 });
  } finally {
    await pg.end();
  }
}
