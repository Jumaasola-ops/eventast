'use client';

import { useState, useEffect } from 'react';
import {
  BarChart3,
  Users,
  Calendar,
  CreditCard,
  AlertCircle,
  Settings,
  LogOut,
  Menu,
  X,
  Plus,
  Edit2,
  Trash2,
  TrendingUp,
  DollarSign,
  CheckCircle,
  Clock,
} from 'lucide-react';

// Types
type AdminTab = 'overview' | 'users' | 'events' | 'bookings' | 'payments' | 'disputes' | 'support' | 'settings';

interface StatCard {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'blocked';
  createdAt: string;
}

interface Dispute {
  id: string;
  userId: string;
  orderId: string;
  reason: string;
  amount: number;
  status: 'open' | 'resolved' | 'refunded';
  createdAt: string;
}

// Admin API call helper
async function adminApi<T>(action: string, params?: Record<string, unknown>): Promise<T> {
  const res = await fetch('/api/admin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, params }),
  });
  const json = await res.json();
  if (!res.ok) {
    const errorMsg = json?.error || `HTTP ${res.status}`;
    const isDbError = errorMsg.includes('Tenant') || errorMsg.includes('Database');
    if (!isDbError) console.error(`[adminApi] ${action} failed:`, errorMsg);
    throw new Error(errorMsg);
  }
  return json as T;
}

// Stat Card Component
function StatCard({ label, value, icon, color }: StatCard) {
  return (
    <div className={`${color} rounded-lg shadow-md p-6 text-white`}>
      <div className="flex justify-between items-start">
        <div>
          <p className="text-sm opacity-90">{label}</p>
          <p className="text-3xl font-bold mt-2">{value}</p>
        </div>
        <div className="text-3xl opacity-20">{icon}</div>
      </div>
    </div>
  );
}

// Table Component
function AdminTable({
  columns,
  data,
  onEdit,
  onDelete,
}: {
  columns: { key: string; label: string }[];
  data: any[];
  onEdit?: (item: any) => void;
  onDelete?: (item: any) => void;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">No data available</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            {columns.map((col) => (
              <th key={col.key} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                {col.label}
              </th>
            ))}
            <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.map((item, idx) => (
            <tr key={idx} className="border-b border-gray-100 hover:bg-gray-50">
              {columns.map((col) => (
                <td key={col.key} className="px-6 py-4 text-sm text-gray-700">
                  {item[col.key]}
                </td>
              ))}
              <td className="px-6 py-4 text-sm">
                <div className="flex gap-2">
                  {onEdit && (
                    <button onClick={() => onEdit(item)} className="p-2 text-blue-600 hover:bg-blue-50 rounded">
                      <Edit2 size={16} />
                    </button>
                  )}
                  {onDelete && (
                    <button onClick={() => onDelete(item)} className="p-2 text-red-600 hover:bg-red-50 rounded">
                      <Trash2 size={16} />
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Sidebar Navigation
function Sidebar({
  activeTab,
  setActiveTab,
  isOpen,
  setIsOpen,
}: {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
}) {
  const tabs: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 size={20} /> },
    { id: 'users', label: 'Users', icon: <Users size={20} /> },
    { id: 'events', label: 'Events', icon: <Calendar size={20} /> },
    { id: 'bookings', label: 'Bookings', icon: <CheckCircle size={20} /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard size={20} /> },
    { id: 'disputes', label: 'Disputes', icon: <AlertCircle size={20} /> },
    { id: 'support', label: 'Support', icon: <Clock size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div className="fixed inset-0 bg-black/50 md:hidden z-40" onClick={() => setIsOpen(false)} />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed md:static w-64 h-screen bg-white border-r border-gray-200 shadow-lg transform transition-transform z-50 md:z-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-emerald-900">EventAST</h1>
            <button className="md:hidden" onClick={() => setIsOpen(false)}>
              <X size={24} className="text-gray-700" />
            </button>
          </div>
          <p className="text-sm text-gray-600 mt-2">Admin Panel</p>
        </div>

        {/* Navigation */}
        <nav className="p-6 space-y-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                setIsOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition ${
                activeTab === tab.id
                  ? 'bg-emerald-600 text-white'
                  : 'text-gray-700 hover:bg-gray-100'
              }`}
            >
              {tab.icon}
              <span className="font-medium">{tab.label}</span>
            </button>
          ))}
        </nav>

        {/* Footer */}
        <div className="absolute bottom-0 w-full p-6 border-t border-gray-200 bg-white">
          <button className="w-full flex items-center gap-3 text-gray-700 hover:text-emerald-600 transition">
            <LogOut size={20} />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
}

// Admin Page Main Component
export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [users, setUsers] = useState<User[]>([]);
  const [disputes] = useState<Dispute[]>([]);
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalEvents: 0,
    totalBookings: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState(true);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [usersRes, statsRes] = await Promise.allSettled([
        adminApi<{ users: User[] }>('listUsers').catch(() => ({ users: [] })),
        adminApi<any>('platformAnalytics').catch(() => ({
          totals: { bookings: 0, revenue: 0 },
          bookingsByCategory: [],
        })),
      ]);

      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.users || []);
      }

      if (statsRes.status === 'fulfilled') {
        const data = statsRes.value;
        setStats({
          totalUsers: usersRes.status === 'fulfilled' ? (usersRes.value.users || []).length : 0,
          totalEvents: 0,
          totalBookings: data?.totals?.bookings || 0,
          totalRevenue: data?.totals?.revenue || 0,
        });
      }
    } catch (err) {
      console.error('Error loading admin data:', err);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex h-screen bg-white">
      {/* Sidebar */}
      <Sidebar activeTab={activeTab} setActiveTab={setActiveTab} isOpen={sidebarOpen} setIsOpen={setSidebarOpen} />

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Header */}
        <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-sm">
          <div className="px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
                onClick={() => setSidebarOpen(!sidebarOpen)}
              >
                <Menu size={24} className="text-gray-700" />
              </button>
              <h2 className="text-2xl font-bold text-gray-900 capitalize">
                {activeTab === 'overview' ? 'Dashboard Overview' : activeTab}
              </h2>
            </div>
            <div className="flex items-center gap-4">
              <button className="p-2 hover:bg-gray-100 rounded-lg">
                <Settings size={20} className="text-gray-600" />
              </button>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 max-w-7xl mx-auto bg-white">
          {loading ? (
            <div className="text-center py-12">
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : activeTab === 'overview' ? (
            // Overview Tab
            <div className="space-y-8">
              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  label="Total Users"
                  value={stats.totalUsers}
                  icon={<Users size={32} />}
                  color="bg-gradient-to-br from-blue-500 to-blue-600"
                />
                <StatCard
                  label="Total Bookings"
                  value={stats.totalBookings}
                  icon={<CheckCircle size={32} />}
                  color="bg-gradient-to-br from-emerald-500 to-emerald-600"
                />
                <StatCard
                  label="Total Revenue"
                  value={`$${(stats.totalRevenue / 1000).toFixed(1)}k`}
                  icon={<DollarSign size={32} />}
                  color="bg-gradient-to-br from-purple-500 to-purple-600"
                />
                <StatCard
                  label="Events"
                  value={stats.totalEvents}
                  icon={<TrendingUp size={32} />}
                  color="bg-gradient-to-br from-pink-500 to-pink-600"
                />
              </div>

              {/* Charts Section */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Revenue Chart */}
                <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Revenue Trend</h3>
                  <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                    <p className="text-gray-500">Chart placeholder - implement with recharts</p>
                  </div>
                </div>

                {/* Bookings Chart */}
                <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Bookings by Category</h3>
                  <div className="h-64 bg-gray-50 rounded flex items-center justify-center">
                    <p className="text-gray-500">Chart placeholder - implement with recharts</p>
                  </div>
                </div>
              </div>

              {/* Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Users</h3>
                  <AdminTable
                    columns={[
                      { key: 'name', label: 'Name' },
                      { key: 'email', label: 'Email' },
                      { key: 'createdAt', label: 'Joined' },
                    ]}
                    data={users.slice(0, 5)}
                  />
                </div>

                <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Disputes</h3>
                  <AdminTable
                    columns={[
                      { key: 'orderId', label: 'Order' },
                      { key: 'amount', label: 'Amount' },
                      { key: 'status', label: 'Status' },
                    ]}
                    data={disputes.slice(0, 5)}
                  />
                </div>
              </div>
            </div>
          ) : activeTab === 'users' ? (
            // Users Tab
            <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-900">User Management</h3>
                <button className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition">
                  <Plus size={20} />
                  Add User
                </button>
              </div>
              <AdminTable
                columns={[
                  { key: 'name', label: 'Name' },
                  { key: 'email', label: 'Email' },
                  { key: 'role', label: 'Role' },
                  { key: 'status', label: 'Status' },
                ]}
                data={users}
                onEdit={(user) => console.log('Edit', user)}
                onDelete={(user) => console.log('Delete', user)}
              />
            </div>
          ) : activeTab === 'events' ? (
            // Events Tab
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-lg font-bold text-gray-900">Event Management</h3>
                <button className="flex items-center gap-2 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition">
                  <Plus size={20} />
                  Create Event
                </button>
              </div>
              <div className="text-center py-12 text-gray-500">
                <p>Event management coming soon</p>
              </div>
            </div>
          ) : activeTab === 'bookings' ? (
            // Bookings Tab
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Booking Management</h3>
              <div className="text-center py-12 text-gray-500">
                <p>Booking analytics coming soon</p>
              </div>
            </div>
          ) : activeTab === 'payments' ? (
            // Payments Tab
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Payment Tracking</h3>
              <div className="text-center py-12 text-gray-500">
                <p>Payment details coming soon</p>
              </div>
            </div>
          ) : activeTab === 'disputes' ? (
            // Disputes Tab
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Dispute Management</h3>
              <AdminTable
                columns={[
                  { key: 'orderId', label: 'Order ID' },
                  { key: 'userId', label: 'User' },
                  { key: 'amount', label: 'Amount' },
                  { key: 'status', label: 'Status' },
                  { key: 'createdAt', label: 'Date' },
                ]}
                data={disputes}
                onEdit={(dispute) => console.log('Edit', dispute)}
                onDelete={(dispute) => console.log('Delete', dispute)}
              />
            </div>
          ) : activeTab === 'support' ? (
            // Support Tab
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Support Tickets</h3>
              <div className="text-center py-12 text-gray-500">
                <p>Support ticket management coming soon</p>
              </div>
            </div>
          ) : (
            // Settings Tab
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-bold text-gray-900 mb-6">Admin Settings</h3>
              <div className="space-y-6 max-w-2xl">
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Site Name</label>
                  <input
                    type="text"
                    defaultValue="EventAST"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">Support Email</label>
                  <input
                    type="email"
                    defaultValue="support@eventast.co.ke"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  />
                </div>
                <button className="bg-emerald-600 text-white px-6 py-2 rounded-lg hover:bg-emerald-700 transition">
                  Save Settings
                </button>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
