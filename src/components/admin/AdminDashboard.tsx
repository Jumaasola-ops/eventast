'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  BarChart3,
  Users,
  Calendar,
  CreditCard,
  Settings,
  LogOut,
  TrendingUp,
  DollarSign,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  ChevronRight,
} from 'lucide-react';

type Tab = 'overview' | 'users' | 'events' | 'payments' | 'settings' | 'scan';

interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'active' | 'blocked' | 'inactive';
  created_at: string;
}

interface Event {
  id: string;
  title: string;
  date: string;
  status: 'published' | 'draft' | 'cancelled';
  capacity?: number;
}

interface Booking {
  id: string;
  user_email: string;
  user_name: string;
  event_id: string;
  tier?: string;
  price: number;
  quantity: number;
  total: number;
  status: string;
  payment_status: string;
  created_at: string;
}

export default function AdminDashboard() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<Tab>('overview');

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      router.push('/');
    } catch {
      console.error('Logout failed');
    }
  };

  const tabs: Array<{ id: Tab; label: string; icon: React.ReactNode; mobileOnly?: boolean }> = [
    { id: 'overview', label: 'Overview', icon: <BarChart3 size={20} /> },
    { id: 'users', label: 'Users', icon: <Users size={20} /> },
    { id: 'events', label: 'Events', icon: <Calendar size={20} /> },
    { id: 'payments', label: 'Payments', icon: <CreditCard size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
    { id: 'scan', label: 'Scan', icon: <BarChart3 size={20} />, mobileOnly: true },
  ];

  return (
    <div className="fixed inset-0 bg-slate-50 flex overflow-hidden">
      {/* Sidebar Navigation */}
      <div className="w-64 bg-white border-r border-slate-200 shadow-sm flex flex-col">
        {/* Logo */}
        <div className="h-20 border-b border-slate-100 flex items-center px-6">
          <div>
            <h2 className="text-lg font-bold text-slate-900">EventAST</h2>
            <p className="text-xs text-slate-500">Administrator</p>
          </div>
        </div>

        {/* Nav Items */}
        <nav className="flex-1 p-4 space-y-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-lg font-medium text-sm transition-all duration-200 ${
                tab.mobileOnly ? 'md:hidden' : ''
              } ${
                activeTab === tab.id
                  ? 'bg-emerald-50 text-emerald-700 shadow-sm border border-emerald-200'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className={`transition-colors ${activeTab === tab.id ? 'text-emerald-600' : 'text-slate-400'}`}>
                {tab.icon}
              </span>
              {tab.label}
              {activeTab === tab.id && <ChevronRight size={16} className="ml-auto" />}
            </button>
          ))}
        </nav>

        {/* Logout */}
        <div className="border-t border-slate-100 p-4">
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 rounded-lg transition-all duration-200 font-medium text-sm active:scale-95"
          >
            <LogOut size={18} />
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="h-20 bg-white border-b border-slate-100 px-8 flex items-center justify-between shadow-sm">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 capitalize">{activeTab}</h1>
            <p className="text-sm text-slate-500 mt-0.5">Manage your platform efficiently</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-500 uppercase tracking-wider">Last Update</p>
            <p className="text-sm font-semibold text-slate-700">{new Date().toLocaleTimeString()}</p>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto">
          {activeTab === 'overview' && <OverviewContent />}
          {activeTab === 'users' && <UsersContent />}
          {activeTab === 'events' && <EventsContent />}
          {activeTab === 'payments' && <PaymentsContent />}
          {activeTab === 'scan' && <ScanContent />}
          {activeTab === 'settings' && <SettingsContent />}
        </div>
      </div>
    </div>
  );
}

// Overview Tab
function OverviewContent() {
  const [users, setUsers] = useState<User[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [usersRes, eventsRes, bookingsRes] = await Promise.all([
          fetch('/backend/admin', {
            method: 'POST',
            body: JSON.stringify({ action: 'listUsers' }),
            headers: { 'Content-Type': 'application/json' },
          }),
          fetch('/backend/events'),
          fetch('/backend/bookings'),
        ]);

        if (usersRes.ok) setUsers(await usersRes.json());
        if (eventsRes.ok) setEvents(await eventsRes.json());
        if (bookingsRes.ok) setBookings(await bookingsRes.json());
      } catch (err) {
        console.error('Failed to fetch overview data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const totalRevenue = bookings
    .filter((b) => b.payment_status === 'completed')
    .reduce((sum, b) => sum + (b.total || 0), 0);

  const stats = [
    {
      label: 'Total Users',
      value: users.length,
      change: 12.5,
      icon: <Users size={20} />,
    },
    {
      label: 'Active Events',
      value: events.filter((e) => e.status === 'published').length,
      change: 8.2,
      icon: <Calendar size={20} />,
    },
    {
      label: 'Total Revenue',
      value: `KES ${totalRevenue.toLocaleString()}`,
      change: 23.1,
      icon: <DollarSign size={20} />,
    },
    {
      label: 'Pending Orders',
      value: bookings.filter((b) => b.payment_status === 'pending').length,
      change: -3.4,
      icon: <Clock size={20} />,
    },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">Loading overview...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div
            key={idx}
            className="bg-white rounded-lg border border-slate-200 p-6 hover:shadow-lg hover:border-slate-300 transition-all duration-300 cursor-pointer group"
          >
            <div className="flex items-start justify-between mb-4">
              <div className="p-2.5 bg-slate-50 rounded-lg text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-all duration-300">
                {stat.icon}
              </div>
              <div className={`flex items-center gap-1 text-xs font-bold ${stat.change >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                {stat.change >= 0 ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
                {Math.abs(stat.change)}%
              </div>
            </div>
            <p className="text-slate-500 text-xs font-semibold mb-1">{stat.label}</p>
            <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Activity Section */}
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white rounded-lg border border-slate-200 p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Recent Users</h3>
          <div className="space-y-3">
            {users.slice(0, 5).map((user) => (
              <div key={user.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                <div className="flex-1">
                  <p className="font-medium text-slate-900 group-hover:text-emerald-600 transition-colors">{user.name}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <span className="px-3 py-1 bg-emerald-50 text-emerald-700 text-xs font-semibold rounded-full">
                  {user.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 p-8">
          <h3 className="text-lg font-bold text-slate-900 mb-6">Recent Events</h3>
          <div className="space-y-3">
            {events.slice(0, 5).map((event) => (
              <div key={event.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group">
                <div className="flex-1">
                  <p className="font-medium text-slate-900 group-hover:text-emerald-600 transition-colors">{event.title}</p>
                  <p className="text-xs text-slate-500">{event.date}</p>
                </div>
                <span className="px-3 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full">
                  {event.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// Users Tab
function UsersContent() {
  const [selectedRow, setSelectedRow] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await fetch('/backend/admin', {
          method: 'POST',
          body: JSON.stringify({ action: 'listUsers' }),
          headers: { 'Content-Type': 'application/json' },
        });
        if (res.ok) {
          const data = await res.json();
          setUsers(Array.isArray(data) ? data : data.users || []);
        }
      } catch (err) {
        console.error('Failed to fetch users:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) || user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = !roleFilter || user.role === roleFilter;
    const matchesStatus = !statusFilter || user.status === statusFilter;
    return matchesSearch && matchesRole && matchesStatus;
  });

  const statCards = [
    { label: 'Total Users', value: users.length, icon: <Users size={20} />, color: 'text-blue-500' },
    {
      label: 'Active',
      value: users.filter((u) => u.status === 'active').length,
      icon: <TrendingUp size={20} />,
      color: 'text-emerald-500',
    },
    { label: 'Organizers', value: users.filter((u) => u.role === 'Organizer').length, icon: <CreditCard size={20} />, color: 'text-emerald-600' },
    { label: 'Blocked', value: users.filter((u) => u.status !== 'active').length, icon: <Clock size={20} />, color: 'text-red-500' },
  ];

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-4 gap-4">
        {statCards.map((stat, idx) => (
          <div key={idx} className="bg-white rounded-lg border border-slate-200 p-4">
            <p className="text-slate-500 text-xs font-semibold mb-2">{stat.label}</p>
            <div className="flex items-center justify-between">
              <p className="text-3xl font-bold text-slate-900">{stat.value}</p>
              <div className={`${stat.color} opacity-50`}>{stat.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Search and Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Search</label>
            <input
              type="text"
              placeholder="Search by name or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
          </div>
        </div>

        <div className="flex gap-4">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Role</label>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            >
              <option value="">All Roles</option>
              <option value="User">User</option>
              <option value="Organizer">Organizer</option>
              <option value="Admin">Admin</option>
            </select>
          </div>
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            >
              <option value="">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
          </div>
          {(searchTerm || roleFilter || statusFilter) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setRoleFilter('');
                setStatusFilter('');
              }}
              className="self-end px-4 py-2.5 text-emerald-600 hover:bg-emerald-50 rounded-lg font-medium text-sm transition-all"
            >
              Clear Filters
            </button>
          )}
        </div>

        <p className="text-xs text-slate-500">
          Showing {filteredUsers.length} of {users.length} users
        </p>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Name</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Email</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Role</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Joined</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-6 py-12 text-center text-slate-500">
                  No users found
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => setSelectedRow(selectedRow === user.id ? null : user.id)}
                  className={`border-b border-slate-100 cursor-pointer transition-all duration-200 ${
                    selectedRow === user.id
                      ? 'bg-emerald-50 border-emerald-200'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="px-6 py-4 font-semibold text-slate-900">{user.name}</td>
                  <td className="px-6 py-4 text-slate-600">{user.email}</td>
                  <td className="px-6 py-4">
                    <span className="px-3 py-1 bg-slate-100 text-slate-700 text-xs font-semibold rounded-full">
                      {user.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      user.status === 'active'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {user.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">{new Date(user.created_at).toLocaleDateString()}</td>
                  <td className="px-6 py-4 text-slate-600 text-sm">
                    <button className="text-emerald-600 hover:text-emerald-700 font-medium transition-colors">
                      Edit
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Events Tab
function EventsContent() {
  const [selectedEvent, setSelectedEvent] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchEvents = async () => {
      try {
        const res = await fetch('/backend/events');
        if (res.ok) {
          const data = await res.json();
          setEvents(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Failed to fetch events:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEvents();
  }, []);

  const filteredEvents = events.filter((event) => {
    const matchesSearch = event.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = !statusFilter || event.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">Loading events...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Search Events</label>
            <input
              type="text"
              placeholder="Search by event title..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="w-48">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            >
              <option value="">All Status</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
          {(searchTerm || statusFilter) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
              }}
              className="px-4 py-2.5 text-emerald-600 hover:bg-emerald-50 rounded-lg font-medium text-sm transition-all"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Showing {filteredEvents.length} of {events.length} events
        </p>
      </div>

      {/* Events Grid */}
      <div className="grid grid-cols-2 gap-6">
        {filteredEvents.length === 0 ? (
          <div className="col-span-2 text-center py-12 text-slate-500">
            No events found
          </div>
        ) : (
          filteredEvents.map((event) => (
            <div
              key={event.id}
              onClick={() => setSelectedEvent(selectedEvent === event.id ? null : event.id)}
              className={`bg-white rounded-lg border border-slate-200 p-6 cursor-pointer transition-all duration-300 ${
                selectedEvent === event.id
                  ? 'ring-2 ring-emerald-500 shadow-xl scale-[1.01]'
                  : 'hover:shadow-lg hover:border-slate-300'
              }`}
            >
              <div className="flex items-start justify-between mb-4">
                <h3 className="font-bold text-slate-900 text-lg flex-1">{event.title}</h3>
                <span className={`px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap ml-2 ${
                  event.status === 'published'
                    ? 'bg-blue-100 text-blue-700'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {event.status}
                </span>
              </div>
              <div className="space-y-2 text-slate-600">
                <p className="text-sm">
                  Date: <span className="font-medium">{event.date}</span>
                </p>
                <p className="text-sm">
                  Capacity: <span className="font-medium">{event.capacity || 'N/A'}</span>
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Payments Tab
function PaymentsContent() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const res = await fetch('/backend/bookings');
        if (res.ok) {
          const data = await res.json();
          setBookings(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.error('Failed to fetch bookings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, []);

  const filteredBookings = bookings.filter((booking) => {
    const matchesSearch =
      booking.user_email.toLowerCase().includes(searchTerm.toLowerCase()) || booking.total.toString().includes(searchTerm);
    const matchesStatus = !statusFilter || booking.payment_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const totalRevenue = filteredBookings
    .filter((b) => b.payment_status === 'completed')
    .reduce((sum, b) => sum + b.total, 0);
  const pendingAmount = filteredBookings
    .filter((b) => b.payment_status === 'pending')
    .reduce((sum, b) => sum + b.total, 0);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center h-full">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-slate-200 border-t-emerald-600 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-slate-500">Loading payments...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-slate-500 text-xs font-semibold mb-2">Total Bookings</p>
          <p className="text-3xl font-bold text-slate-900">{filteredBookings.length}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-slate-500 text-xs font-semibold mb-2">Completed Revenue</p>
          <p className="text-3xl font-bold text-emerald-600">KES {totalRevenue.toLocaleString()}</p>
        </div>
        <div className="bg-white rounded-lg border border-slate-200 p-4">
          <p className="text-slate-500 text-xs font-semibold mb-2">Pending Amount</p>
          <p className="text-3xl font-bold text-yellow-600">KES {pendingAmount.toLocaleString()}</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-lg border border-slate-200 p-6 space-y-4">
        <div className="flex gap-4 items-end">
          <div className="flex-1">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Search</label>
            <input
              type="text"
              placeholder="Search by email or amount..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            />
          </div>
          <div className="w-32">
            <label className="block text-xs font-bold text-slate-700 mb-2 uppercase tracking-wide">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2.5 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
            </select>
          </div>
          {(searchTerm || statusFilter) && (
            <button
              onClick={() => {
                setSearchTerm('');
                setStatusFilter('');
              }}
              className="px-4 py-2.5 text-emerald-600 hover:bg-emerald-50 rounded-lg font-medium text-sm transition-all"
            >
              Clear
            </button>
          )}
        </div>
        <p className="text-xs text-slate-500">
          Showing {filteredBookings.length} of {bookings.length} payments
        </p>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200">
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Amount</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Email</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Tier</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Date</th>
            </tr>
          </thead>
          <tbody>
            {filteredBookings.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-6 py-12 text-center text-slate-500">
                  No payments found
                </td>
              </tr>
            ) : (
              filteredBookings.map((booking) => (
                <tr
                  key={booking.id}
                  className="border-b border-slate-100 hover:bg-slate-50 transition-colors group"
                >
                  <td className="px-6 py-4 font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">
                    KES {booking.total.toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">{booking.user_email}</td>
                  <td className="px-6 py-4 text-slate-600">{booking.tier || 'Standard'}</td>
                  <td className="px-6 py-4">
                    <span className={`px-3 py-1 text-xs font-semibold rounded-full ${
                      booking.payment_status === 'completed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : booking.payment_status === 'pending'
                        ? 'bg-yellow-100 text-yellow-700'
                        : 'bg-red-100 text-red-700'
                    }`}>
                      {booking.payment_status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-slate-600 text-sm">
                    {new Date(booking.created_at).toLocaleDateString()}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Settings Tab
function SettingsContent() {
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    setTimeout(() => setIsSaving(false), 800);
  };

  return (
    <div className="p-8">
      <div className="max-w-2xl">
        <div className="bg-white rounded-lg border border-slate-200 p-8 shadow-sm">
          <h2 className="text-2xl font-bold text-slate-900 mb-8">Settings</h2>

          <form className="space-y-8">
            {/* Admin Name */}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-3 uppercase tracking-wide">Admin Name</label>
              <input
                type="text"
                placeholder="Your full name"
                defaultValue="Administrator"
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Email */}
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-3 uppercase tracking-wide">Email Address</label>
              <input
                type="email"
                placeholder="admin@example.com"
                defaultValue="a.juma@eventast.co.ke"
                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all"
              />
            </div>

            {/* Save Button */}
            <button
              type="button"
              onClick={handleSave}
              disabled={isSaving}
              className="w-full py-3 px-6 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all duration-200 active:scale-95 disabled:opacity-70 flex items-center justify-center gap-2"
            >
              {isSaving ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Saving
                </>
              ) : (
                'Save Changes'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

// Scan Tab - Mobile/Tablet Only
function ScanContent() {
  const [scannedCode, setScannedCode] = useState('');
  const [scanHistory, setScanHistory] = useState<Array<{ id: number; code: string; type: string; time: string; status: string }>>([]);

  const handleScan = () => {
    if (scannedCode.trim()) {
      setScanHistory([
        {
          id: scanHistory.length + 1,
          code: scannedCode,
          type: 'Ticket',
          time: new Date().toLocaleTimeString().slice(0, 5),
          status: 'verified',
        },
        ...scanHistory,
      ]);
      setScannedCode('');
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Scanner Card */}
      <div className="bg-white rounded-lg border border-slate-200 p-6">
        <h2 className="text-xl font-bold text-slate-900 mb-4">QR Code Scanner</h2>
        <div className="space-y-4">
          {/* Scanner Input */}
          <div className="border-2 border-dashed border-emerald-300 rounded-lg p-8 text-center bg-emerald-50">
            <div className="text-slate-400 text-sm mb-4">Point camera at QR code</div>
            <div className="w-24 h-24 mx-auto mb-4 border-2 border-emerald-400 rounded-lg bg-white flex items-center justify-center">
              <BarChart3 size={40} className="text-emerald-500 opacity-30" />
            </div>
            <p className="text-xs text-slate-500">Or enter code manually:</p>
          </div>

          {/* Manual Input */}
          <div className="space-y-3">
            <input
              type="text"
              value={scannedCode}
              onChange={(e) => setScannedCode(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleScan()}
              placeholder="Enter ticket code..."
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition-all font-mono"
            />
            <button
              onClick={handleScan}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg transition-all duration-200 active:scale-95"
            >
              Verify Ticket
            </button>
          </div>
        </div>
      </div>

      {/* Scan History */}
      <div className="bg-white rounded-lg border border-slate-200">
        <div className="p-6 border-b border-slate-200">
          <h3 className="font-bold text-slate-900">Scan History</h3>
          <p className="text-sm text-slate-500">{scanHistory.length} scans today</p>
        </div>
        <div className="divide-y divide-slate-200">
          {scanHistory.map((item) => (
            <div key={item.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
              <div>
                <p className="font-medium text-slate-900">{item.code}</p>
                <p className="text-xs text-slate-500">
                  {item.type} • {item.time}
                </p>
              </div>
              <span className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-full">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
