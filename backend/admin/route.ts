import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, getPg } from '@/lib/supabase';

// Unified Admin API
// POST body: { action: string, params?: object }
// Actions:
// - listUsers
// - updateUser { id: string, role?: string, status?: 'active'|'blocked' }
// - deleteUser { id: string }
// - listCategories
// - addCategory { name: string }
// - renameCategory { id: string, name: string }
// - removeCategory { id: string }
// - listDisputes { status?: 'open'|'pending'|'resolved'|'refunded' }
// - updateDispute { id: string, status: 'open'|'pending'|'resolved'|'refunded' }
// - listSupportTickets
// - createSupportTicket { name?: string, email?: string, subject: string }
// - closeSupportTicket { id: string }
// - createAnnouncement { title: string, message: string }
// - platformAnalytics (optional basic metrics for admin analytics)
// - qr code scanner 

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string; params?: Record<string, unknown> };
    const action = String(body?.action || '');
    const params = (body?.params || {}) as Record<string, unknown>;

    await ensureBaseTables();
    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured' }, { status: 500 });

    await pg.connect();
    try {
      switch (action) {
        case 'listUsers': {
          const res = await pg.query(
            `select id, created_at, updated_at, external_id, email, name, phone, image_url, role, coalesce(status, 'active') as status
               from users
               order by created_at desc`
          );
          return NextResponse.json({ users: res.rows });
        }
        case 'updateUser': {
          const { id, role, status } = params as { id?: string; role?: string; status?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await pg.query(
            `update users set
               role = coalesce($2, role),
               status = coalesce($3, status),
               updated_at = now()
             where id = $1
             returning id, created_at, updated_at, external_id, email, name, phone, image_url, role, status`,
            [id, role ?? null, status ?? null]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ user: res.rows[0] });
        }
        case 'deleteUser': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await pg.query(`delete from users where id = $1`, [id]);
          return NextResponse.json({ ok: res.rowCount > 0 });
        }

        case 'listCategories': {
          const res = await pg.query(`select id, name, created_at from categories order by name asc`);
          return NextResponse.json({ categories: res.rows });
        }
        case 'addCategory': {
          const { name } = params as { name?: string };
          if (!name || !String(name).trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });
          const res = await pg.query(
            `insert into categories (name) values ($1)
             on conflict (name) do nothing
             returning id, name, created_at`,
            [String(name).trim()]
          );
          return NextResponse.json({ category: res.rows[0] ?? null });
        }
        case 'renameCategory': {
          const { id, name } = params as { id?: string; name?: string };
          if (!id || !name) return NextResponse.json({ error: 'id and name required' }, { status: 400 });
          const res = await pg.query(
            `update categories set name = $2 where id = $1 returning id, name, created_at`,
            [id, String(name).trim()]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ category: res.rows[0] });
        }
        case 'removeCategory': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await pg.query(`delete from categories where id = $1`, [id]);
          return NextResponse.json({ ok: res.rowCount > 0 });
        }

        case 'listDisputes': {
          const { status } = params as { status?: string };
          const valid = status && ['open','pending','resolved','refunded'].includes(String(status));
          const where = valid ? `where status = $1` : '';
          const res = await pg.query(
            `select id, created_at, user_email, order_code, reason, amount, status from disputes ${where} order by created_at desc`,
            valid ? [status] : []
          );
          return NextResponse.json({ disputes: res.rows });
        }
        case 'updateDispute': {
          const { id, status } = params as { id?: string; status?: string };
          if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 });
          const res = await pg.query(
            `update disputes set status = $2 where id = $1 returning id, created_at, user_email, order_code, reason, amount, status`,
            [id, status]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ dispute: res.rows[0] });
        }

        case 'listSupportTickets': {
          const res = await pg.query(
            `select id, created_at, updated_at, name, email, subject, status from support_tickets order by created_at desc`
          );
          return NextResponse.json({ tickets: res.rows });
        }
        case 'createSupportTicket': {
          const { name, email, subject } = params as { name?: string; email?: string; subject?: string };
          if (!subject) return NextResponse.json({ error: 'subject required' }, { status: 400 });
          const res = await pg.query(
            `insert into support_tickets (name, email, subject, status) values ($1,$2,$3,'open') returning id, created_at, updated_at, name, email, subject, status`,
            [name ?? null, email ?? null, subject]
          );
          return NextResponse.json({ ticket: res.rows[0] });
        }
        case 'closeSupportTicket': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await pg.query(
            `update support_tickets set status = 'closed', updated_at = now() where id = $1 returning id, created_at, updated_at, name, email, subject, status`,
            [id]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ ticket: res.rows[0] });
        }

        case 'createAnnouncement': {
          const { title, message } = params as { title?: string; message?: string };
          if (!title || !message) return NextResponse.json({ error: 'title and message required' }, { status: 400 });
          const res = await pg.query(
            `insert into announcements (title, message) values ($1,$2) returning id, created_at, title, message`,
            [title, message]
          );
          return NextResponse.json({ announcement: res.rows[0] });
        }

        case 'platformAnalytics': {
          // Basic platform-wide metrics
          const [bookings, revenue, disputes, byCat] = await Promise.all([
            pg.query(`select count(*)::int as total from bookings_index`),
            pg.query(`select coalesce(sum(total),0)::numeric as revenue from bookings_index where coalesce(payment_status,'success')='success'`),
            pg.query(`select count(*)::int as total, sum(case when status='refunded' then 1 else 0 end)::int as refunded from disputes`),
            pg.query(`
              select coalesce(e.category,'Uncategorized') as category, sum(b.quantity)::int as tickets
              from bookings_index b
              left join events e on e.id = b.event_id
              group by 1
              order by tickets desc
            `),
          ]);
          return NextResponse.json({
            totals: {
              bookings: Number(bookings.rows[0]?.total || 0),
              revenue: Number(revenue.rows[0]?.revenue || 0),
              refundRate: (() => {
                const total = Number(disputes.rows[0]?.total || 0);
                const refunded = Number(disputes.rows[0]?.refunded || 0);
                return total > 0 ? refunded / total : 0;
              })(),
            },
            bookingsByCategory: byCat.rows.map((r: { category: string; tickets: number }) => ({ category: String(r.category), tickets: Number(r.tickets) })),
          });
        }

        default:
          return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
      }
    } finally {
      await pg.end();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Admin API error';
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
