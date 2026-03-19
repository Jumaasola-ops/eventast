import { NextRequest, NextResponse } from 'next/server';
import { ensureBaseTables, supabaseAdmin } from '@/lib/supabase';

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

    if (!action) return NextResponse.json({ error: 'action required' }, { status: 400 });

    if (!supabaseAdmin) return NextResponse.json({ error: 'Database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY environment variables.' }, { status: 503 });

    await ensureBaseTables();
    
    try {
      switch (action) {
        case 'listUsers': {
          try {
            const { data: users, error } = await supabaseAdmin
              .from('users')
              .select('id, created_at, updated_at, external_id, email, name, phone, image_url, role, status')
              .order('created_at', { ascending: false });
            
            if (error) throw error;
            return NextResponse.json({ users: users || [] });
          } catch {
            return NextResponse.json({ users: [] });
          }
        }
        case 'updateUser': {
          const { id, role, status } = params as { id?: string; role?: string; status?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          
          const updates: Record<string, any> = { updated_at: new Date().toISOString() };
          if (role !== undefined) updates.role = role;
          if (status !== undefined) updates.status = status;

          const { data: updUser, error } = await supabaseAdmin
            .from('users')
            .update(updates)
            .eq('id', id)
            .select('id, created_at, updated_at, external_id, email, name, phone, image_url, role, status')
            .single();

          if (error) {
            console.error('[updateUser error]:', error);
            return NextResponse.json({ error: 'not found' }, { status: 404 });
          }
          return NextResponse.json({ user: updUser });
        }
        case 'deleteUser': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          
          const { error } = await supabaseAdmin
            .from('users')
            .delete()
            .eq('id', id);
          
          if (error) {
            console.error('[deleteUser error]:', error);
            return NextResponse.json({ ok: false });
          }
          return NextResponse.json({ ok: true });
        }

        case 'listCategories': {
          try {
            const { data: categories, error } = await supabaseAdmin
              .from('categories')
              .select('id, name, created_at')
              .order('name', { ascending: true });
            
            if (error) throw error;
            return NextResponse.json({ categories: categories || [] });
          } catch {
            return NextResponse.json({ categories: [] });
          }
        }
        case 'addCategory': {
          const { name } = params as { name?: string };
          if (!name || !String(name).trim()) return NextResponse.json({ error: 'name required' }, { status: 400 });
          
          const { data: newCat, error } = await supabaseAdmin
            .from('categories')
            .insert({ name: String(name).trim() })
            .select('id, name, created_at')
            .single();

          if (error) {
            return NextResponse.json({ category: null });
          }
          return NextResponse.json({ category: newCat });
        }
        case 'renameCategory': {
          const { id, name } = params as { id?: string; name?: string };
          if (!id || !name) return NextResponse.json({ error: 'id and name required' }, { status: 400 });
          
          const { data: updCat, error } = await supabaseAdmin
            .from('categories')
            .update({ name: String(name).trim() })
            .eq('id', id)
            .select('id, name, created_at')
            .single();

          if (error) {
            console.error('[renameCategory error]:', error);
            return NextResponse.json({ error: 'not found' }, { status: 404 });
          }
          return NextResponse.json({ category: updCat });
        }
        case 'removeCategory': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          
          const { error } = await supabaseAdmin
            .from('categories')
            .delete()
            .eq('id', id);
          
          if (error) {
            console.error('[removeCategory error]:', error);
            return NextResponse.json({ ok: false });
          }
          return NextResponse.json({ ok: true });
        }

        case 'listDisputes': {
          try {
            const { status } = params as { status?: string };
            const valid = status && ['open','pending','resolved','refunded'].includes(String(status));
            
            let query = supabaseAdmin
              .from('disputes')
              .select('id, created_at, user_email, order_code, reason, amount, status')
              .order('created_at', { ascending: false });

            if (valid) {
              query = query.eq('status', status);
            }

            const { data: disputes, error } = await query;
            if (error) throw error;
            return NextResponse.json({ disputes: disputes || [] });
          } catch {
            return NextResponse.json({ disputes: [] });
          }
        }
        case 'updateDispute': {
          const { id, status } = params as { id?: string; status?: string };
          if (!id || !status) return NextResponse.json({ error: 'id and status required' }, { status: 400 });
          
          const { data: updDispute, error } = await supabaseAdmin
            .from('disputes')
            .update({ status })
            .eq('id', id)
            .select('id, created_at, user_email, order_code, reason, amount, status')
            .single();

          if (error) {
            console.error('[updateDispute error]:', error);
            return NextResponse.json({ error: 'not found' }, { status: 404 });
          }
          return NextResponse.json({ dispute: updDispute });
        }

        case 'listSupportTickets': {
          try {
            const { data: tickets, error } = await supabaseAdmin
              .from('support_tickets')
              .select('id, created_at, updated_at, name, email, subject, status')
              .order('created_at', { ascending: false });
            
            if (error) throw error;
            return NextResponse.json({ tickets: tickets || [] });
          } catch {
            return NextResponse.json({ tickets: [] });
          }
        }
        case 'createSupportTicket': {
          const { name, email, subject } = params as { name?: string; email?: string; subject?: string };
          if (!subject) return NextResponse.json({ error: 'subject required' }, { status: 400 });
          
          const { data: newTicket, error } = await supabaseAdmin
            .from('support_tickets')
            .insert({
              name: name || null,
              email: email || null,
              subject,
              status: 'open'
            })
            .select('id, created_at, updated_at, name, email, subject, status')
            .single();

          if (error) {
            console.error('[createSupportTicket error]:', error);
            throw error;
          }
          return NextResponse.json({ ticket: newTicket });
        }
        case 'closeSupportTicket': {
          const { id } = params as { id?: string };
          if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 });
          
          const { data: updTicket, error } = await supabaseAdmin
            .from('support_tickets')
            .update({
              status: 'closed',
              updated_at: new Date().toISOString()
            })
            .eq('id', id)
            .select('id, created_at, updated_at, name, email, subject, status')
            .single();

          if (error) {
            console.error('[closeSupportTicket error]:', error);
            return NextResponse.json({ error: 'not found' }, { status: 404 });
          }
          return NextResponse.json({ ticket: updTicket });
        }

        case 'createAnnouncement': {
          const { title, message } = params as { title?: string; message?: string };
          if (!title || !message) return NextResponse.json({ error: 'title and message required' }, { status: 400 });
          
          const { data: newAnnouncement, error } = await supabaseAdmin
            .from('announcements')
            .insert({ title, message })
            .select('id, created_at, title, message')
            .single();

          if (error) {
            console.error('[createAnnouncement error]:', error);
            throw error;
          }
          return NextResponse.json({ announcement: newAnnouncement });
        }

        case 'platformAnalytics': {
          try {
            const { data: bookingsData, error: bookingsError } = await supabaseAdmin
              .from('bookings_index')
              .select('code, total', { count: 'exact' });

            const { data: categoriesData, error: categoriesError } = await supabaseAdmin
              .from('bookings_index')
              .select('category, count', { count: 'exact' });

            const { data: disputesData, error: disputesError } = await supabaseAdmin
              .from('disputes')
              .select('status', { count: 'exact' });

            let totalBookings = 0;
            let totalRevenue = 0;
            if (!bookingsError && bookingsData) {
              totalBookings = bookingsData.length;
              totalRevenue = bookingsData.reduce((sum, b: any) => sum + (Number(b.total) || 0), 0);
            }

            let bookingsByCategory: Array<{ category: string; tickets: number }> = [];
            if (!categoriesError && categoriesData) {
              const catMap: Record<string, number> = {};
              categoriesData.forEach((b: any) => {
                const cat = b.category || 'Uncategorized';
                catMap[cat] = (catMap[cat] || 0) + 1;
              });
              bookingsByCategory = Object.entries(catMap)
                .map(([category, tickets]) => ({ category, tickets }))
                .sort((a, b) => b.tickets - a.tickets)
                .slice(0, 10);
            }

            let refundRate = 0;
            if (!disputesError && disputesData) {
              const refundedCount = disputesData.filter((d: any) => d.status === 'refunded').length;
              refundRate = disputesData.length > 0 ? refundedCount / disputesData.length : 0;
            }

            return NextResponse.json({
              totals: {
                bookings: totalBookings,
                revenue: totalRevenue,
                refundRate
              },
              bookingsByCategory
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
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Admin operation error';
      console.error('[POST /backend/admin]', msg);
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : 'Admin API error';
    console.error('[POST /backend/admin]', msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
