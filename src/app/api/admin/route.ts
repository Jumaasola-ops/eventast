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

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json().catch(() => ({}))) as { action?: string; params?: Record<string, unknown> };
    const action = String(body?.action || '');
    const params = (body?.params || {}) as Record<string, unknown>;

    if (!action) return NextResponse.json({ error: 'action required' }, { status: 400 });

    const pg = getPg();
    if (!pg) return NextResponse.json({ error: 'Database not configured. Set a DATABASE_URL environment variable.' }, { status: 503 });

    await ensureBaseTables();

    let client;
    try {
      client = await pg.connect();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Database connection failed';
      console.error('[POST /api/admin] Connection error:', msg);
      // Return empty/safe responses for read operations when DB is unavailable
      if (action === 'platformAnalytics') {
        return NextResponse.json({
          totals: { bookings: 0, revenue: 0, refundRate: 0 },
          bookingsByCategory: []
        });
      }
      return NextResponse.json({ error: 'Database connection failed' }, { status: 503 });
    }
    
    try {
      switch (action) {
        case 'listUsers': {
          try {
            const res = await client.query(
              `select id, created_at, updated_at, external_id, email, name, phone, image_url, role, coalesce(status, 'active') as status
                 from users
                 order by created_at desc`
            );
            return NextResponse.json({ users: res.rows });
          } catch {
            return NextResponse.json({ users: [] });
          }
        }
        case 'updateUser': {
          const { id, role, status } = params as { id?: string; role?: string; status?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await client.query(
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
          const res = await client.query(`delete from users where id = $1`, [id]);
          return NextResponse.json({ ok: res.rowCount > 0 });
        }

        case 'listCategories': {
          try {
            const res = await client.query(`select id, name, created_at from categories order by name asc`);
            return NextResponse.json({ categories: res.rows });
          } catch {
            return NextResponse.json({ categories: [] });
          }
        }
        case 'addCategory': {
          const { name } = params as { name?: string };
          if (!name || !String(name).trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });
          const res = await client.query(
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
          const res = await client.query(
            `update categories set name = $2 where id = $1 returning id, name, created_at`,
            [id, String(name).trim()]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ category: res.rows[0] });
        }
        case 'removeCategory': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await client.query(`delete from categories where id = $1`, [id]);
          return NextResponse.json({ ok: res.rowCount > 0 });
        }

        case 'listDisputes': {
          try {
            const { status } = params as { status?: string };
            const valid = status && ['open','pending','resolved','refunded'].includes(String(status));
            const where = valid ? `where status = $1` : '';
            const res = await client.query(
              `select id, created_at, user_email, order_code, reason, amount, status from disputes ${where} order by created_at desc`,
              valid ? [status] : []
            );
            return NextResponse.json({ disputes: res.rows });
          } catch {
            return NextResponse.json({ disputes: [] });
          }
        }
        case 'updateDispute': {
          const { id, status } = params as { id?: string; status?: string };
          if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 });
          const res = await client.query(
            `update disputes set status = $2 where id = $1 returning id, created_at, user_email, order_code, reason, amount, status`,
            [id, status]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ dispute: res.rows[0] });
        }

        case 'listSupportTickets': {
          try {
            const res = await client.query(
              `select id, created_at, updated_at, name, email, subject, status from support_tickets order by created_at desc`
            );
            return NextResponse.json({ tickets: res.rows });
          } catch {
            // Return empty list if database unavailable
            return NextResponse.json({ tickets: [] });
          }
        }
        case 'createSupportTicket': {
          const { name, email, subject } = params as { name?: string; email?: string; subject?: string };
          if (!subject) return NextResponse.json({ error: 'subject required' }, { status: 400 });
          const res = await client.query(
            `insert into support_tickets (name, email, subject, status) values ($1,$2,$3,'open') returning id, created_at, updated_at, name, email, subject, status`,
            [name ?? null, email ?? null, subject]
          );
          return NextResponse.json({ ticket: res.rows[0] });
        }
        case 'closeSupportTicket': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          const res = await client.query(
            `update support_tickets set status = 'closed', updated_at = now() where id = $1 returning id, created_at, updated_at, name, email, subject, status`,
            [id]
          );
          if (!res.rowCount) return NextResponse.json({ error: 'not found' }, { status: 404 });
          return NextResponse.json({ ticket: res.rows[0] });
        }

        case 'platformAnalytics': {
          try {
            const bookingsRes = await client.query(
              `select count(distinct code) as total_bookings, coalesce(sum(total), 0) as total_revenue from bookings_index`
            );
            const bookingsData = bookingsRes.rows[0] || { total_bookings: 0, total_revenue: 0 };
            
            const categoriesRes = await client.query(
              `select category, count(*) as total from bookings_index group by category order by total desc limit 10`
            );
            
            return NextResponse.json({
              totals: {
                bookings: Number(bookingsData.total_bookings) || 0,
                revenue: Number(bookingsData.total_revenue) || 0,
                refundRate: 0
              },
              bookingsByCategory: (categoriesRes.rows || []).map((r: any) => ({
                category: r.category || 'Uncategorized',
                tickets: Number(r.total) || 0
              }))
            });
          } catch {
            return NextResponse.json({
              totals: { bookings: 0, revenue: 0, refundRate: 0 },
              bookingsByCategory: []
            });
          }
        }

        default:
          return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
      }
    } finally {
      client.release();
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Admin API error';
    console.error('[POST /api/admin]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
