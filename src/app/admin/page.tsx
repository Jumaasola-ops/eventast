"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import Link from "next/link";
import { InsightsRounded, GroupRounded, LocalOfferRounded, GavelRounded, ChatRounded, QrCode2Rounded } from "@mui/icons-material";
import type { ReactNode } from "react";

// Types

type UserRole = "organizer" | "attendee" | "admin";

type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  status: "active" | "blocked";
};

type Category = {
  id: string;
  name: string;
};

type Dispute = {
  id: string;
  userId: string;
  orderId: string;
  reason: string;
  amount: number;
  status: "open" | "pending" | "resolved" | "refunded";
  createdAt: string;
};

// Admin data state fetcher
async function adminApi<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/admin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action, params }) });
  const json = await res.json();
  if (!res.ok) {
    const errorMsg = json?.error || `HTTP ${res.status}`;
    // Suppress expected database connection errors during development
    const isDbConnectionError = 
      res.status === 503 || 
      errorMsg.includes('Tenant') || 
      errorMsg.includes('user not found') ||
      errorMsg.includes('Database');
    if (!isDbConnectionError) {
      console.error(`[adminApi] ${action} failed:`, errorMsg);
    }
    throw new Error(errorMsg);
  }
  return json as T;
}

// Simple utils

function uid(prefix = "id") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function formatCurrency(n: number) {
  return n.toLocaleString(undefined, { style: "currency", currency: "USD" });
}

function extractCodeFromText(text: string): string | null {
  try {
    const url = new URL(text);
    const m = url.pathname.match(/\/bookings\/([^/]+)/);
    if (m) return decodeURIComponent(m[1]);
  } catch {
    // not a URL
  }
  const m2 = text.match(/\bCODE:([A-Z0-9_-]+)/i);
  if (m2) return m2[1];
  const m3 = text.match(/\bTKT[_-][A-Z0-9]{3,}\b/);
  if (m3) return m3[0];
  return null;
}

// Lightweight Charts (SVG)

function _LineChart({ data, width = 520, height = 160, color = "#10b981" }: { data: number[]; width?: number; height?: number; color?: string }) {
  const max = Math.max(...data, 1);
  const stepX = width / Math.max(data.length - 1, 1);
  const points = data
    .map((v, i) => {
      const x = i * stepX;
      const y = height - (v / max) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
      <polyline fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={points} />
    </svg>
  );
}

function BarChart({ data, labels, height = 180 }: { data: number[]; labels: string[]; height?: number }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex items-end gap-3 h-48">
      {data.map((v, i) => (
        <div key={i} className="flex-1 flex flex-col items-center">
          <div className="w-full bg-emerald-100/60 rounded-t-lg" style={{ height: `${(v / max) * height}px` }} />
          <div className="mt-2 text-xs text-emerald-700/80 text-center line-clamp-1">{labels[i]}</div>
        </div>
      ))}
    </div>
  );
}

function PieChart({ slices }: { slices: { label: string; value: number; color: string }[] }) {
  const total = slices.reduce((s, x) => s + x.value, 0) || 1;
  let acc = 0;
  const radius = 60;
  const cx = 80;
  const cy = 80;
  function arcPath(startAngle: number, endAngle: number) {
    const sx = cx + radius * Math.cos(startAngle);
    const sy = cy + radius * Math.sin(startAngle);
    const ex = cx + radius * Math.cos(endAngle);
    const ey = cy + radius * Math.sin(endAngle);
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    return `M ${cx} ${cy} L ${sx} ${sy} A ${radius} ${radius} 0 ${largeArc} 1 ${ex} ${ey} Z`;
  }
  return (
    <div className="flex items-center gap-4">
      <svg viewBox="0 0 160 160" className="w-40 h-40">
        {slices.map((s, i) => {
          const start = (acc / total) * Math.PI * 2 - Math.PI / 2;
          acc += s.value;
          const end = (acc / total) * Math.PI * 2 - Math.PI / 2;
          return <path key={i} d={arcPath(start, end)} fill={s.color} className="stroke-white" />;
        })}
      </svg>
      <div className="space-y-2">
        {slices.map((s) => (
          <div key={s.label} className="flex items-center gap-2 text-sm">
            <span className="inline-block w-3 h-3 rounded-sm" style={{ background: s.color }} />
            <span className="text-emerald-900/90">{s.label}</span>
            <span className="text-emerald-700/80">{Math.round((s.value / total) * 100)}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// Auth utilities (Super Admin)

export default function AdminPage() {
  // Auth state (client-side only for demo)
  const [authed, setAuthed] = useState(false);
  const [adminEmail, setAdminEmail] = useState("");
  const [adminPhone, setAdminPhone] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("superAdminToken");
    const email = localStorage.getItem("superAdminEmail") || "";
    const phone = localStorage.getItem("superAdminPhone") || "";
    if (token) {
      setAuthed(true);
      setAdminEmail(email);
      setAdminPhone(phone);
    }
  }, []);

  function handleSignup(e: React.FormEvent) {
    e.preventDefault();
    setAuthError(null);
    const form = e.target as HTMLFormElement;
    const fd = new FormData(form);
    const email = String((fd.get("email") ?? "")).trim();
    const phone = String((fd.get("phone") ?? "")).trim();
    if (!email) {
      setAuthError("Email is required.");
      return;
    }
    localStorage.setItem("superAdminToken", uid("adm"));
    localStorage.setItem("superAdminEmail", email);
    localStorage.setItem("superAdminPhone", phone);
    setAdminEmail(email);
    setAdminPhone(phone);
    setAuthed(true);
  }

  function signOut() {
    localStorage.removeItem("superAdminToken");
    localStorage.removeItem("superAdminEmail");
    localStorage.removeItem("superAdminPhone");
    setAuthed(false);
  }

  // Admin data state
  const [tab, setTab] = useState<"users" | "categories" | "disputes" | "analytics" | "support" | "scanner">("analytics");

  const [users, setUsers] = useState<User[]>([]);
  const [categoryList, setCategoryList] = useState<Category[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [platformStats, setPlatformStats] = useState<{ totals: { bookings: number; revenue: number; refundRate: number }; bookingsByCategory: { category: string; tickets: number }[] } | null>(null);

  // Load initial data
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const results = await Promise.allSettled([
          adminApi<{ users: any[] }>('listUsers'),
          adminApi<{ categories: any[] }>('listCategories'),
          adminApi<{ disputes: any[] }>('listDisputes', { status: 'all' }),
          adminApi<any>('platformAnalytics').catch(() => null),
        ]);
        
        if (!active) return;
        
        const userData = results[0].status === 'fulfilled' ? results[0].value.users : [];
        const categoryData = results[1].status === 'fulfilled' ? results[1].value.categories : [];
        const disputeData = results[2].status === 'fulfilled' ? results[2].value.disputes : [];
        const statsData = results[3].status === 'fulfilled' ? results[3].value : null;
        
        setUsers((userData || []).map((u: any) => ({ id: String(u.id), name: String(u.name || ''), email: String(u.email || ''), phone: String(u.phone || ''), role: (u.role || 'attendee') as UserRole, status: (u.status || 'active') as 'active'|'blocked' })));
        setCategoryList((categoryData || []).map((c: any) => ({ id: String(c.id), name: String(c.name) })));
        setDisputes((disputeData || []).map((d: any) => ({ id: String(d.id), userId: String(d.user_email || ''), orderId: String(d.order_code || ''), reason: String(d.reason || ''), amount: Number(d.amount || 0), status: (d.status || 'open') as Dispute['status'], createdAt: String(d.created_at) })));
        setPlatformStats(statsData);
        
        if (results[0].status === 'rejected') console.error('Failed to load users:', results[0].reason);
        if (results[1].status === 'rejected') console.error('Failed to load categories:', results[1].reason);
        if (results[2].status === 'rejected') console.error('Failed to load disputes:', results[2].reason);
        if (results[3].status === 'rejected') console.error('Failed to load analytics:', results[3].reason);
      } catch (e) {
        console.error('Admin data loading error:', e);
      }
    })();
    return () => { active = false; };
  }, []);

  // Handlers

  async function toggleBlockUser(uidStr: string) {
    const u = users.find((x) => x.id === uidStr);
    const next = u?.status === 'active' ? 'blocked' : 'active';
    try {
      await adminApi('updateUser', { id: uidStr, status: next });
      setUsers((prev) => prev.map((u) => (u.id === uidStr ? { ...u, status: next as any } : u)));
    } catch {}
  }
  async function promoteDemote(uidStr: string) {
    const u = users.find((x) => x.id === uidStr);
    const next: UserRole = u?.role === 'admin' ? 'organizer' : 'admin';
    try {
      await adminApi('updateUser', { id: uidStr, role: next });
      setUsers((prev) => prev.map((u) => (u.id === uidStr ? { ...u, role: next } : u)));
    } catch {}
  }
  async function deleteUser(uidStr: string) {
    try {
      await adminApi('deleteUser', { id: uidStr });
      setUsers((prev) => prev.filter((u) => u.id !== uidStr));
    } catch {}
  }

  async function addCategory(name: string) {
    const trimmed = name.trim();
    if (!trimmed) return;
    try {
      const { category } = await adminApi<{ category: { id: string; name: string } | null }>('addCategory', { name: trimmed });
      if (category) setCategoryList((prev) => [...prev, { id: String(category.id), name: String(category.name) }]);
    } catch {}
  }
  async function renameCategory(id: string, name: string) {
    try {
      const { category } = await adminApi<{ category: { id: string; name: string } }>('renameCategory', { id, name });
      setCategoryList((prev) => prev.map((c) => (c.id === id ? { ...c, name: String(category.name) } : c)));
    } catch {}
  }
  async function removeCategory(id: string) {
    try {
      await adminApi('removeCategory', { id });
      setCategoryList((prev) => prev.filter((c) => c.id !== id));
    } catch {}
  }

  async function setDisputeStatus(id: string, status: Dispute["status"]) {
    try {
      await adminApi('updateDispute', { id, status });
      setDisputes((prev) => prev.map((d) => (d.id === id ? { ...d, status } : d)));
    } catch {}
  }

  // UI building blocks

  function _Header() {
    return (
      <header className="bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Admin Panel</h1>
            <p className="opacity-90 text-sm">Super Admin: {adminEmail} • {adminPhone}</p>
          </div>
          <button onClick={signOut} className="px-3 sm:px-4 py-2 rounded-lg bg-white text-emerald-700 font-semibold shadow hover:opacity-95">Sign out</button>
        </div>
      </header>
    );
  }

  function _Tabs() {
    const tabs: { key: typeof tab; label: string; icon: ReactNode }[] = [
      { key: "analytics", label: "Analytics", icon: <InsightsRounded fontSize="small" /> },
      { key: "users", label: "Users", icon: <GroupRounded fontSize="small" /> },
      { key: "categories", label: "Categories", icon: <LocalOfferRounded fontSize="small" /> },
      { key: "disputes", label: "Disputes & Refunds", icon: <GavelRounded fontSize="small" /> },
      { key: "support", label: "Support & Engagement", icon: <ChatRounded fontSize="small" /> },
      { key: "scanner", label: "QR Scanner", icon: <QrCode2Rounded fontSize="small" /> },
    ];
    return (
      <nav className="sticky top-0 z-30 bg-white/90 backdrop-blur border-b border-emerald-900/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex gap-2 sm:gap-4 overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`py-2.5 sm:py-3 px-2.5 sm:px-3 border-b-2 font-medium text-sm whitespace-nowrap transition-colors ${
                  tab === t.key ? "border-emerald-500 text-emerald-700" : "border-transparent text-emerald-700/80 hover:text-emerald-800 hover:border-emerald-300"
                }`}
              >
                <span className="mr-1 align-middle">{t.icon}</span>
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </nav>
    );
  }

  function AnalyticsTab() {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="rounded-xl p-4 sm:p-5 bg-white shadow border border-emerald-900/10">
            <div className="text-xs sm:text-sm text-emerald-700/80">Total Bookings</div>
            <div className="text-xl sm:text-2xl font-bold mt-1">{platformStats?.totals.bookings ?? '—'}</div>
          </div>
          <div className="rounded-xl p-4 sm:p-5 bg-white shadow border border-emerald-900/10">
            <div className="text-xs sm:text-sm text-emerald-700/80">Revenue</div>
            <div className="text-xl sm:text-2xl font-bold mt-1">{platformStats ? formatCurrency(platformStats.totals.revenue) : '—'}</div>
          </div>
          <div className="rounded-xl p-4 sm:p-5 bg-white shadow border border-emerald-900/10">
            <div className="text-xs sm:text-sm text-emerald-700/80">Refund Rate</div>
            <div className="text-xl sm:text-2xl font-bold mt-1">{platformStats ? `${Math.round((platformStats.totals.refundRate || 0) * 1000) / 10}%` : '—'}</div>
          </div>
          <div className="rounded-xl p-4 sm:p-5 bg-white shadow border border-emerald-900/10">
            <div className="text-xs sm:text-sm text-emerald-700/80">Users</div>
            <div className="text-xl sm:text-2xl font-bold mt-1">{users.length}</div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <div className="rounded-2xl p-4 sm:p-6 bg-white shadow border border-emerald-900/10">
            <h3 className="font-semibold mb-3">Bookings by category</h3>
            <BarChart data={(platformStats?.bookingsByCategory ?? []).map((x) => x.tickets)} labels={(platformStats?.bookingsByCategory ?? []).map((x) => x.category)} />
          </div>
          <div className="rounded-2xl p-4 sm:p-6 bg-white shadow border border-emerald-900/10">
            <h3 className="font-semibold mb-3">Revenue split</h3>
            <PieChart slices={(platformStats?.bookingsByCategory ?? []).map((x, i) => ({ label: x.category, value: x.tickets, color: ['#10b981','#34d399','#059669','#047857','#065f46'][i % 5] }))} />
          </div>
        </div>
      </div>
    );
  }

  function UsersTab() {
    const [q, setQ] = useState("");
    const filtered = users.filter((u) => (u.name + u.email + u.role).toLowerCase().includes(q.toLowerCase()));
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-semibold">Manage Users</h3>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users" className="px-3 py-2.5 rounded-xl border border-emerald-900/20 w-full sm:w-auto" />
        </div>
        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto rounded-xl border border-emerald-900/10 bg-white shadow">
          <table className="min-w-full text-sm">
            <thead className="bg-emerald-50/60">
              <tr className="text-left">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((u) => (
                <tr key={u.id} className="border-t border-emerald-900/10">
                  <td className="px-4 py-3 font-medium">{u.name}</td>
                  <td className="px-4 py-3">{u.email}</td>
                  <td className="px-4 py-3">{u.phone}</td>
                  <td className="px-4 py-3">
                    <span className="px-2 py-1 rounded-full text-xs bg-emerald-100 text-emerald-800">{u.role}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`px-2 py-1 rounded-full text-xs ${u.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{u.status}</span>
                  </td>
                  <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                    <button onClick={() => promoteDemote(u.id)} className="px-3 py-1.5 rounded-lg border border-emerald-900/20 hover:border-emerald-500/60">{u.role === "admin" ? "Demote" : "Promote"}</button>
                    <button onClick={() => toggleBlockUser(u.id)} className={`px-3 py-1.5 rounded-lg ${u.status === "active" ? "bg-red-50 text-red-700 border border-red-200 hover:bg-red-100" : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"}`}>{u.status === "active" ? "Block" : "Unblock"}</button>
                    <button onClick={() => deleteUser(u.id)} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:opacity-95">Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {filtered.map((u) => (
            <div key={u.id} className="rounded-xl border border-emerald-900/10 bg-white shadow p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-semibold text-emerald-900">{u.name || u.email}</div>
                  <div className="text-sm text-emerald-800/80">{u.email}</div>
                  <div className="text-sm text-emerald-800/80">{u.phone}</div>
                  <div className="mt-1 flex items-center gap-2">
                    <span className="px-2 py-1 rounded-full text-xs bg-emerald-100 text-emerald-800">{u.role}</span>
                    <span className={`px-2 py-1 rounded-full text-xs ${u.status === "active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>{u.status}</span>
                  </div>
                </div>
                <div className="flex flex-col gap-2 min-w-[120px]">
                  <button onClick={() => promoteDemote(u.id)} className="px-3 py-2 rounded-lg border border-emerald-900/20 text-sm">{u.role === "admin" ? "Demote" : "Promote"}</button>
                  <button onClick={() => toggleBlockUser(u.id)} className={`px-3 py-2 rounded-lg text-sm ${u.status === "active" ? "bg-red-50 text-red-700 border border-red-200" : "bg-green-50 text-green-700 border border-green-200"}`}>{u.status === "active" ? "Block" : "Unblock"}</button>
                  <button onClick={() => deleteUser(u.id)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm">Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function CategoriesTab() {
    const [newCat, setNewCat] = useState("");
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <h3 className="text-xl font-semibold">Manage Categories</h3>
        <div className="flex items-center gap-3">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category" className="px-3 py-2.5 rounded-xl border border-emerald-900/20" />
          <button onClick={() => { addCategory(newCat); setNewCat(""); }} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold hover:opacity-95">Add</button>
        </div>
        <div className="flex flex-wrap gap-3">
          {categoryList.map((c) => (
            <div key={c.id} className="flex items-center gap-2 px-3 py-2 rounded-xl border border-emerald-900/20 bg-white shadow-sm">
              <input value={c.name} onChange={(e) => renameCategory(c.id, e.target.value)} className="px-2 py-1 rounded border border-transparent focus:border-emerald-400" />
              <button onClick={() => removeCategory(c.id)} className="text-red-600 text-sm">Remove</button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function DisputesTab() {
    const [filter, setFilter] = useState<Dispute["status"] | "all">("all");
    const filtered = disputes.filter((d) => (filter === "all" ? true : d.status === filter));
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-semibold">Disputes & Refunds</h3>
          <select value={filter} onChange={(e) => setFilter(e.target.value as Dispute["status"] | "all") } className="px-3 py-2.5 rounded-xl border border-emerald-900/20">
            <option value="all">All</option>
            <option value="open">Open</option>
            <option value="pending">Pending</option>
            <option value="resolved">Resolved</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {filtered.map((d) => (
            <div key={d.id} className="rounded-2xl p-5 bg-white shadow border border-emerald-900/10 space-y-3">
              <div className="flex items-center justify-between">
                <div className="font-semibold">Order {d.orderId}</div>
                <span className={`px-2 py-1 rounded-full text-xs ${
                  d.status === "open" ? "bg-red-100 text-red-800" : d.status === "pending" ? "bg-yellow-100 text-yellow-800" : d.status === "resolved" ? "bg-green-100 text-green-800" : "bg-blue-100 text-blue-800"
                }`}>{d.status}</span>
              </div>
              <div className="text-sm text-emerald-700/90">Reason: {d.reason}</div>
              <div className="text-sm">Amount: {formatCurrency(d.amount)}</div>
              <div className="text-xs text-emerald-700/70">Opened: {new Date(d.createdAt).toLocaleString()}</div>
              <div className="flex gap-2 pt-2">
                <button onClick={() => setDisputeStatus(d.id, "pending")} className="px-3 py-2 rounded-lg border border-emerald-900/20 hover:border-emerald-500/60">Mark pending</button>
                <button onClick={() => setDisputeStatus(d.id, "resolved")} className="px-3 py-2 rounded-lg bg-emerald-600 text-white hover:opacity-95">Resolve</button>
                <button onClick={() => setDisputeStatus(d.id, "refunded")} className="px-3 py-2 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100">Refund</button>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  function SupportTab() {
    const [tickets, setTickets] = useState(
      [] as { id: string; name: string | null; email: string | null; subject: string; status: "open" | "closed" }[]
    );
    const [announcement, setAnnouncement] = useState({ title: "", message: "" });
    const [sentCount, setSentCount] = useState(0);
    const [_loading, setLoading] = useState(false);
    const [_error, setError] = useState<string | null>(null);

    useEffect(() => {
      let active = true;
      (async () => {
        try {
          setLoading(true); 
          setError(null);
          const { tickets } = await adminApi<{ tickets: any[] }>('listSupportTickets');
          if (!active) return;
          setTickets((tickets || []).map((t: any) => ({ id: String(t.id), name: t.name ? String(t.name) : null, email: t.email ? String(t.email) : null, subject: String(t.subject || ''), status: (t.status || 'open') as 'open' | 'closed' })));
        } catch (e: unknown) {
          if (!active) return;
          setError(e instanceof Error ? e.message : 'Failed to load tickets');
        } finally {
          if (active) setLoading(false);
        }
      })();
      return () => { active = false; };
    }, []);

    async function closeTicket(id: string) {
      try {
        await adminApi('closeSupportTicket', { id });
        setTickets((prev) => prev.map((t) => (t.id === id ? { ...t, status: 'closed' } : t)));
      } catch {}
    }

    async function sendAnnouncement() {
      if (!announcement.title.trim() || !announcement.message.trim()) return;
      try {
        await adminApi('createAnnouncement', { title: announcement.title.trim(), message: announcement.message.trim() });
        setSentCount((n) => n + 1);
        setAnnouncement({ title: '', message: '' });
      } catch {}
    }

    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
            <h3 className="font-semibold mb-3">Support Tickets</h3>
            <div className="space-y-3">
              {tickets.map((t) => (
                <div key={t.id} className="rounded-xl border border-emerald-900/10 p-4 bg-emerald-50/40 flex items-start justify-between gap-4">
                  <div>
                    <div className="font-medium">{t.subject}</div>
                    <div className="text-sm text-emerald-700/90">{t.name} • {t.email}</div>
                    <div className="text-xs mt-1">
                      Status: <span className={`px-2 py-1 rounded-full text-xs ${t.status === "open" ? "bg-yellow-100 text-yellow-800" : "bg-green-100 text-green-800"}`}>{t.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {t.status === "open" && (
                      <button onClick={() => closeTicket(t.id)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm">Close</button>
                    )}
                    <button className="px-3 py-2 rounded-lg border text-sm">Reply</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10 space-y-3">
            <h3 className="font-semibold">Announcements</h3>
            <input value={announcement.title} onChange={(e) => setAnnouncement((a) => ({ ...a, title: e.target.value }))} placeholder="Title" className="w-full px-3 py-2.5 rounded-xl border border-emerald-900/20" />
            <textarea value={announcement.message} onChange={(e) => setAnnouncement((a) => ({ ...a, message: e.target.value }))} placeholder="Message" className="w-full px-3 py-2.5 rounded-xl border border-emerald-900/20 h-28" />
            <div className="flex items-center gap-3">
              <button onClick={sendAnnouncement} className="px-4 py-2 rounded-lg bg-emerald-600 text-white font-semibold">Send to platform</button>
              <div className="text-sm text-emerald-700/80">Sent: {sentCount}</div>
            </div>
            <div className="pt-2 border-t border-emerald-900/10 text-sm text-emerald-700/80">
              Use for newsletters, maintenance notices, and promotional campaigns.
            </div>
          </div>
        </div>

        <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
          <h3 className="font-semibold mb-3">Engagement Tools</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="rounded-xl p-4 border border-emerald-900/10 bg-emerald-50/50">
              <div className="font-medium">Email Campaign</div>
              <div className="text-sm text-emerald-700/80">Target organizers and attendees</div>
              <button className="mt-3 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm">Compose</button>
            </div>
            <div className="rounded-xl p-4 border border-emerald-900/10 bg-emerald-50/50">
              <div className="font-medium">Push Notifications</div>
              <div className="text-sm text-emerald-700/80">Send updates to users</div>
              <button className="mt-3 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm">Configure</button>
            </div>
            <div className="rounded-xl p-4 border border-emerald-900/10 bg-emerald-50/50">
              <div className="font-medium">Feedback Surveys</div>
              <div className="text-sm text-emerald-700/80">Collect event feedback</div>
              <button className="mt-3 px-3 py-2 rounded-lg bg-emerald-600 text-white text-sm">Create</button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  function ScannerTab() {
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const [scanning, setScanning] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<any>(null);
    const [code, setCode] = useState<string | null>(null);
    const [checkingIn, setCheckingIn] = useState(false);
    const [checkInMessage, setCheckInMessage] = useState<string | null>(null);

    function isMobileDevice() {
      if (typeof navigator === "undefined") return false;
      const ua = navigator.userAgent || "";
      const isUAMobile =
        /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
        ((navigator as any).userAgentData && (navigator as any).userAgentData.mobile);
      const isCoarse = typeof window !== "undefined" && window.matchMedia ? window.matchMedia("(pointer: coarse)").matches : false;
      const touchPoints = (navigator as any).maxTouchPoints || 0;
      return Boolean(isUAMobile || isCoarse || touchPoints > 1);
    }

    const stopStream = useCallback(() => {
      const stream = videoRef.current?.srcObject as MediaStream | null | undefined;
      stream?.getTracks().forEach((t) => t.stop());
      if (videoRef.current) videoRef.current.srcObject = null;
    }, []);

    const fetchDetails = useCallback(async (foundCode: string, performCheckIn = false) => {
      try {
        setError(null);
        setCheckInMessage(null);
        setResult(null);
        const url = `/backend/bookings/${encodeURIComponent(foundCode)}${performCheckIn ? '?checkIn=true' : ''}`;
        const res = await fetch(url, { method: 'GET' });
        const isJson = res.headers.get("content-type")?.includes("application/json");
        const json = isJson ? await res.json() : null;
        if (!res.ok) throw new Error((json && (json as any).error) || "Lookup failed");
        if (!isJson) throw new Error("Unexpected response");
        
        if (performCheckIn && json.checkInResult) {
          if (json.checkInResult.previouslyCheckedIn) {
            setCheckInMessage(`⚠️ Already checked in on ${new Date(json.checkInResult.checkedInAt).toLocaleString()}`);
          } else {
            setCheckInMessage('✅ Checked in successfully!');
          }
        }
        
        setResult(json);
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Lookup failed";
        setError(msg);
      }
    }, []);

    const scanLoop = useCallback(async () => {
      const ctx = canvasRef.current?.getContext("2d");
      const video = videoRef.current;
      if (!ctx || !video) return;

      const DetectorCtor = (globalThis as unknown as { BarcodeDetector?: unknown }).BarcodeDetector as
        | (new (opts?: { formats?: string[] }) => { detect(image: CanvasImageSource): Promise<Array<{ rawValue: string }>> })
        | undefined;

      if (!DetectorCtor) {
        setError("QR scanning not supported in this browser. Paste the ticket URL or code below.");
        setScanning(false);
        return;
      }

      const detector = new DetectorCtor({ formats: ["qr_code"] });

      let stopped = false;
      const step = async () => {
        if (stopped) return;
        if (video.readyState >= 2) {
          const w = video.videoWidth;
          const h = video.videoHeight;
          if (w && h) {
            canvasRef.current!.width = w;
            canvasRef.current!.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            try {
              const detections = await detector.detect(canvasRef.current!);
              if (detections && detections.length > 0) {
                const text = detections[0].rawValue;
                const extracted = extractCodeFromText(text) || text.trim();
                if (extracted) {
                  setCode(extracted);
                  setScanning(false);
                  stopStream();
                  await fetchDetails(extracted);
                  return;
                }
              }
            } catch {
              // ignore per-frame errors
            }
          }
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      return () => {
        stopped = true;
      };
    }, [fetchDetails, stopStream]);

    const start = useCallback(async () => {
      setError(null);
      setResult(null);
      setCode(null);
      if (!isMobileDevice()) {
        setError("The QR scanner is restricted to mobile devices.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setScanning(true);
        await scanLoop();
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message : "Camera access failed";
        setError(msg);
        setScanning(false);
        stopStream();
      }
    }, [scanLoop, stopStream]);

    useEffect(() => {
      return () => stopStream();
    }, [stopStream]);

    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
        <h3 className="text-xl font-semibold">QR Scanner</h3>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
            <div className="space-y-3">
              <video ref={videoRef} className="w-full rounded-lg bg-emerald-900/10" muted playsInline />
              <div className="flex gap-3">
                <button onClick={start} disabled={scanning} className={`px-4 py-2 rounded-lg text-white ${scanning ? "bg-emerald-600/50" : "bg-emerald-600 hover:opacity-95"}`}>{scanning ? "Scanning…" : "Start scanning"}</button>
                <button onClick={() => { setScanning(false); stopStream(); }} className="px-4 py-2 rounded-lg border">Stop</button>
              </div>
              {!isMobileDevice() && <div className="text-sm text-emerald-700/90">Mobile-only: open this admin page on a phone to use the camera scanner.</div>}
              {error && <div className="text-sm text-red-600">{error}</div>}
              <div className="text-xs text-emerald-700/80">Tip: Use the rear camera for best results.</div>
            </div>
            <div>
              <canvas ref={canvasRef} className="w-full rounded-lg hidden" />
              <div className="text-sm text-emerald-800">This scanner reads EventAST ticket QR codes containing the ticket URL or booking code.</div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
          <h4 className="text-lg font-semibold mb-3">Manual Paste</h4>
          <p className="text-sm text-emerald-800/80 mb-2">If scanning is unavailable, paste the ticket URL or booking code below.</p>
          <ManualLookup onFound={(c) => { setCode(c); fetchDetails(c); }} />
        </div>

        {result && (
          <div className="rounded-2xl border border-emerald-900/10 bg-white shadow-sm p-4">
            <div className="flex items-center justify-between">
              <div className="font-semibold">{result.event?.title}</div>
              <div className="text-sm text-emerald-700">{result.event?.date}{result.event?.time ? ` • ${result.event.time}` : ""}</div>
            </div>
            <div className="text-sm text-emerald-700/90">{result.event?.venue}</div>
            
            {result.booking?.checkedInAt && (
              <div className="mt-2 p-2 rounded-lg bg-green-50 border border-green-200">
                <div className="text-sm text-green-800">✓ Checked in: {new Date(result.booking.checkedInAt).toLocaleString()}</div>
              </div>
            )}
            
            <div className="pt-3 grid grid-cols-2 gap-2 text-sm">
              <div><span className="font-medium">Code:</span> {result.booking?.code}</div>
              <div><span className="font-medium">Name:</span> {result.booking?.userName || "—"}</div>
              <div><span className="font-medium">Email:</span> {result.booking?.userEmail}</div>
              <div><span className="font-medium">Tier:</span> {result.booking?.tier}</div>
              <div><span className="font-medium">Quantity:</span> {result.booking?.quantity}</div>
              <div><span className="font-medium">Total:</span> KES {result.booking?.total}</div>
            </div>
            
            {checkInMessage && (
              <div className={`mt-3 p-2 rounded-lg ${checkInMessage.includes('Already') ? 'bg-yellow-50 border border-yellow-200' : 'bg-green-50 border border-green-200'}`}>
                <div className={`text-sm ${checkInMessage.includes('Already') ? 'text-yellow-800' : 'text-green-800'}`}>{checkInMessage}</div>
              </div>
            )}
            
            <div className="mt-4 flex gap-2">
              {!result.booking?.checkedInAt && (
                <button
                  onClick={async () => {
                    setCheckingIn(true);
                    try {
                      await fetchDetails(code || '', true);
                    } finally {
                      setCheckingIn(false);
                    }
                  }}
                  disabled={checkingIn}
                  className={`px-4 py-2 rounded-lg text-white font-medium ${checkingIn ? 'bg-emerald-600/50 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'}`}
                >
                  {checkingIn ? 'Checking in…' : '✓ Check In'}
                </button>
              )}
              <Link
                href={`/bookings/${encodeURIComponent(result.booking?.code ?? "")}`}
                target="_blank"
                className="px-4 py-2 rounded-lg border border-emerald-600 text-emerald-600 hover:bg-emerald-50 text-sm font-medium"
              >
                View Ticket →
              </Link>
            </div>
          </div>
        )}

        {!result && code && !error && (
          <div className="text-sm text-emerald-700">Found code: {code}. Looking up…</div>
        )}
      </div>
    );
  }

  function ManualLookup({ onFound }: { onFound: (code: string) => void }) {
    const [text, setText] = useState("");
    const [err, setErr] = useState<string | null>(null);
    return (
      <form onSubmit={(e) => { e.preventDefault(); const c = extractCodeFromText(text.trim()) || text.trim(); if (!c) { setErr("Could not extract code"); return; } setErr(null); onFound(c); }} className="flex gap-2">
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste ticket URL or code" className="flex-1 px-3 py-2 rounded-lg border border-gray-200" />
        <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white">Lookup</button>
        {err && <span className="text-sm text-red-600 ml-2">{err}</span>}
      </form>
    );
  }

  if (!authed) {
    return (
      <div className="min-h-screen bg-[--background] text-[--foreground]">
        <header className="bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
          <div className="max-w-xl mx-auto px-6 py-12 text-center">
            <h1 className="text-3xl font-extrabold">Super Admin Access</h1>
            <p className="mt-2 opacity-90">Sign in to access the Admin Panel.</p>
          </div>
        </header>
        <main className="max-w-xl mx-auto px-6 py-10">
          <form onSubmit={handleSignup} className="rounded-2xl p-6 bg-white border border-emerald-900/10 shadow space-y-4">
            <div>
              <label className="block text-sm font-medium">Email</label>
              <input name="email" type="email" placeholder="you@example.com" className="mt-1 w-full px-3 py-2.5 rounded-xl border border-emerald-900/20" required />
            </div>
            <div>
              <label className="block text-sm font-medium">Phone number</label>
              <input name="phone" type="tel" placeholder="+155555501 (optional)" className="mt-1 w-full px-3 py-2.5 rounded-xl border border-emerald-900/20" />
            </div>
            {authError && <div className="text-sm text-red-600">{authError}</div>}
            <button type="submit" className="w-full px-4 py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">Sign up / Sign in</button>
          </form>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      {/* Mobile not supported message */}
      <div className="md:hidden min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 px-4 w-full">
        <div className="max-w-sm text-center rounded-2xl p-8 bg-white shadow-lg border border-emerald-900/10">
          <div className="text-4xl mb-4">📱</div>
          <h2 className="text-2xl font-bold text-emerald-900 mb-3">Admin Panel</h2>
          <p className="text-emerald-700/90 mb-6">This admin panel is only accessible on tablets and larger devices. Please use a tablet, laptop, or desktop to access the admin dashboard.</p>
          <div className="text-sm text-emerald-700/70 pt-4 border-t border-emerald-900/10">Minimum screen width: 768px (tablet)</div>
        </div>
      </div>

      {/* Desktop view with sidebar */}
      <div className="hidden md:flex w-full">
        {/* Sidebar */}
        <aside className="w-52 bg-white border-r border-gray-200 shadow-sm flex flex-col">
          {/* Logo */}
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center justify-center">
              <div className="text-emerald-600 font-bold text-2xl">EA</div>
            </div>
            <p className="text-xs text-center text-gray-500 mt-1">Event Admin</p>
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4 space-y-2">
            <div className="text-xs font-semibold text-gray-500 px-3 py-2">MAIN</div>
            {[
              { key: "analytics", label: "Analytics", icon: InsightsRounded },
              { key: "users", label: "Users", icon: GroupRounded },
              { key: "categories", label: "Categories", icon: LocalOfferRounded },
              { key: "disputes", label: "Disputes", icon: GavelRounded },
              { key: "support", label: "Support", icon: ChatRounded },
              { key: "scanner", label: "QR Scanner", icon: QrCode2Rounded },
            ].map((item) => {
              const IconComponent = item.icon;
              return (
                <button
                  key={item.key}
                  onClick={() => setTab(item.key as typeof tab)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-all flex items-center gap-3 ${
                    tab === item.key
                      ? "bg-emerald-100 text-emerald-700 border-l-4 border-emerald-600 shadow-sm"
                      : "text-gray-700 hover:bg-gray-100"
                  }`}
                >
                  <IconComponent fontSize="small" className={`transition-transform ${tab === item.key ? "scale-110" : ""}`} />
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200 space-y-3">
            <div className="text-xs text-gray-600">
              <div className="font-semibold">{adminEmail}</div>
              <div className="text-gray-500">{adminPhone}</div>
            </div>
            <button
              onClick={signOut}
              className="w-full px-3 py-2 rounded-lg bg-red-50 text-red-700 text-sm font-medium hover:bg-red-100 border border-red-200"
            >
              Sign out
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 overflow-auto">
          {/* Header */}
          <div className="bg-white border-b border-gray-200 shadow-sm p-6">
            <h1 className="text-3xl font-bold text-gray-800">
              {tab === "analytics" && "Analytics Dashboard"}
              {tab === "users" && "User Management"}
              {tab === "categories" && "Category Management"}
              {tab === "disputes" && "Disputes & Refunds"}
              {tab === "support" && "Support & Engagement"}
              {tab === "scanner" && "QR Scanner"}
            </h1>
            <p className="text-gray-600 mt-1 text-sm">
              {tab === "analytics" && "Platform analytics and revenue overview"}
              {tab === "users" && "Manage platform users and permissions"}
              {tab === "categories" && "Manage event categories"}
              {tab === "disputes" && "Review and resolve payment disputes"}
              {tab === "support" && "Support tickets and announcements"}
              {tab === "scanner" && "Scan and verify event tickets"}
            </p>
          </div>

          {/* Content */}
          <div className="p-6">
            {tab === "analytics" && <AnalyticsTab />}
            {tab === "users" && <UsersTab />}
            {tab === "categories" && <CategoriesTab />}
            {tab === "disputes" && <DisputesTab />}
            {tab === "support" && <SupportTab />}
            {tab === "scanner" && <ScannerTab />}
          </div>
        </main>
      </div>
    </div>
  );
}
