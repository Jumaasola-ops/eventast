'use client';

import { useEffect, useMemo, useState, Suspense, memo, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { GroupRounded, AttachMoneyRounded, ConfirmationNumberRounded, TrendingUpRounded, RefreshRounded } from '@mui/icons-material';

// Utility: Format currency
const formatCurrency = (value: number) => {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

// Simple chart components (SVG)
const LineChart = memo(function LineChart({ data, width = 600, height = 160, color = '#10b981' }: { data: number[]; width?: number; height?: number; color?: string }) {
  const max = Math.max(...data, 1);
  const stepX = width / Math.max(data.length - 1, 1);
  const points = data
    .map((v, i) => `${i * stepX},${height - (v / max) * height}`)
    .join(' ');
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-40">
      <polyline fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" points={points} />
    </svg>
  );
});

const BarChart = memo(function BarChart({ data, labels, height = 180 }: { data: number[]; labels: string[]; height?: number }) {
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
});

const PieChart = memo(function PieChart({ slices }: { slices: { label: string; value: number; color: string }[] }) {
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
});

function AnalyticsClient() {
  const search = useSearchParams();
  const eventId = search.get('eventId') || '';
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  type AnalyticsPayload = {
    totals: { ticketsSold: number; uniqueBuyers: number; revenue: number };
    salesOverTime: { day: string; tickets: number; revenue: number }[];
    byTier: { tier: string; tickets: number; revenue: number }[];
    paymentMethods: { method: string; count: number; revenue: number }[];
    emailDomains: { domain: string; count: number }[];
    checkins: { total: number; checkedIn: number };
    sources: { source: string; count: number }[];
  };
  const [data, setData] = useState<AnalyticsPayload | null>(null);

  const loadAnalytics = useCallback(async (retry = 0) => {
    if (!eventId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/events/${encodeURIComponent(eventId)}/analytics`, {
        cache: 'no-store',
        signal: AbortSignal.timeout(10000), // 10s timeout
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json?.error || 'Failed to load analytics');
      setData(json);
    } catch (e: unknown) {
      const errorMsg = e instanceof Error ? e.message : 'Failed to load analytics';
      setError(errorMsg);
      // Auto-retry once on failure
      if (retry === 0) {
        setTimeout(() => loadAnalytics(1), 1000);
      }
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const dailyTickets = useMemo(() => (data?.salesOverTime ?? []).map((d) => Number(d.tickets)), [data]);
  const dailyRevenue = useMemo(() => (data?.salesOverTime ?? []).map((d) => Number(d.revenue)), [data]);
  const tierLabels = useMemo(() => (data?.byTier ?? []).map((t) => String(t.tier)), [data]);
  const tierTickets = useMemo(() => (data?.byTier ?? []).map((t) => Number(t.tickets)), [data]);

  return (
    <div className="min-h-screen bg-[--background] text-[--foreground]">
      <header className="bg-gradient-to-b from-emerald-700 to-emerald-600 text-white">
        <div className="max-w-7xl mx-auto px-6 py-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Event Analytics</h1>
            <p className="opacity-90 text-sm">Insights for your event performance</p>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">
        {/* Header with refresh button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {!eventId && (
            <div className="rounded-xl p-4 bg-yellow-50 border border-yellow-200 text-yellow-900 flex-1">
              Provide an eventId in the URL, e.g. /organizer/analytics?eventId=YOUR_EVENT_ID
            </div>
          )}
          {data && (
            <button
              onClick={() => loadAnalytics()}
              disabled={loading}
              className="ml-auto px-4 py-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-50 flex items-center gap-2 text-sm"
            >
              <RefreshRounded className={`text-sm ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>

        {/* Event selector hint */}
        {!eventId && (
          <div className="rounded-xl p-4 bg-yellow-50 border border-yellow-200 text-yellow-900">
            Provide an eventId in the URL, e.g. /organizer/analytics?eventId=YOUR_EVENT_ID
          </div>
        )}

        {loading && (
          <div className="rounded-xl p-4 bg-white border shadow">Loading…</div>
        )}
        {error && (
          <div className="rounded-xl p-4 bg-red-50 border border-red-200 text-red-700">{error}</div>
        )}

        {data && (
          <>
            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl p-5 bg-white shadow border border-emerald-900/10">
                <div className="text-sm text-emerald-700/80">Tickets Sold</div>
                <div className="text-2xl font-bold mt-1 flex items-center gap-2"><ConfirmationNumberRounded fontSize="small" /> {data.totals.ticketsSold}</div>
              </div>
              <div className="rounded-xl p-5 bg-white shadow border border-emerald-900/10">
                <div className="text-sm text-emerald-700/80">Revenue</div>
                <div className="text-2xl font-bold mt-1 flex items-center gap-2"><AttachMoneyRounded fontSize="small" /> {formatCurrency(data.totals.revenue)}</div>
              </div>
              <div className="rounded-xl p-5 bg-white shadow border border-emerald-900/10">
                <div className="text-sm text-emerald-700/80">Unique Buyers</div>
                <div className="text-2xl font-bold mt-1 flex items-center gap-2"><GroupRounded fontSize="small" /> {data.totals.uniqueBuyers}</div>
              </div>
              <div className="rounded-xl p-5 bg-white shadow border border-emerald-900/10">
                <div className="text-sm text-emerald-700/80">Check-ins</div>
                <div className="text-2xl font-bold mt-1 flex items-center gap-2"><TrendingUpRounded fontSize="small" /> {data.checkins.checkedIn}/{data.checkins.total}</div>
              </div>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Daily Tickets</h3>
                  <span className="text-sm text-emerald-700/80">tickets/day</span>
                </div>
                <LineChart data={dailyTickets} />
              </div>
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Daily Revenue</h3>
                  <span className="text-sm text-emerald-700/80">amount/day</span>
                </div>
                <LineChart data={dailyRevenue} color="#059669" />
              </div>
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <h3 className="font-semibold mb-3">Tickets by Tier</h3>
                <BarChart data={tierTickets} labels={tierLabels} />
              </div>
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <h3 className="font-semibold mb-3">Payment Methods</h3>
                <PieChart slices={(data.paymentMethods || []).map((m, i: number) => ({ label: m.method, value: m.count, color: ['#10b981','#34d399','#059669','#047857','#065f46'][i % 5] }))} />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <h3 className="font-semibold mb-3">Top Email Domains</h3>
                <ul className="text-sm space-y-2">
                  {(data.emailDomains || []).map((d) => (
                    <li key={d.domain} className="flex items-center justify-between">
                      <span className="text-emerald-900/90">{d.domain}</span>
                      <span className="text-emerald-700/80">{d.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl p-6 bg-white shadow border border-emerald-900/10">
                <h3 className="font-semibold mb-3">Sources</h3>
                <ul className="text-sm space-y-2">
                  {(data.sources || []).map((s) => (
                    <li key={s.source} className="flex items-center justify-between">
                      <span className="text-emerald-900/90">{s.source}</span>
                      <span className="text-emerald-700/80">{s.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
}

export default function OrganizerAnalyticsPage() {
  return (
    <Suspense fallback={<div className="max-w-7xl mx-auto px-6 py-8">Loading…</div>}>
      <AnalyticsClient />
    </Suspense>
  );
}
