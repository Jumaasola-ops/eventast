'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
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
  Search,
  Filter,
  Download,
  Eye,
  Mail,
  Phone,
  Shield,
  Lock,
  MapPin,
  Ticket,
} from 'lucide-react';
import Image from 'next/image';

// Types
type AdminTab = 'overview' | 'users' | 'events' | 'bookings' | 'payments' | 'disputes' | 'support' | 'scan' | 'settings';
type SortField = 'name' | 'email' | 'created_at' | 'role';
type SortOrder = 'asc' | 'desc';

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
  phone?: string;
  role: string;
  status: 'active' | 'blocked';
  created_at: string;
  updated_at: string;
  image_url?: string;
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

interface Event {
  id: string;
  title: string;
  description?: string;
  category_id?: string;
  organizer_id?: string;
  start_date: string;
  end_date: string;
  location?: string;
  image_url?: string;
  ticket_price?: number;
  capacity?: number;
  bookings_count?: number;
  status: 'draft' | 'published' | 'cancelled';
  created_at: string;
  updated_at: string;
}

interface Booking {
  id: string;
  user_id: string;
  event_id: string;
  user_name?: string;
  user_email?: string;
  event_title?: string;
  quantity: number;
  total_amount: number;
  status: 'confirmed' | 'pending' | 'cancelled';
  booking_code: string;
  created_at: string;
  updated_at: string;
}

interface Payment {
  id: string;
  user_id: string;
  booking_id: string;
  user_name?: string;
  user_email?: string;
  booking_code?: string;
  amount: number;
  currency: string;
  payment_method: 'mpesa' | 'paystack' | 'card' | 'bank_transfer';
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  transaction_id?: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

interface Support {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  subject: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  category: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  assigned_to?: string;
  replies_count?: number;
  created_at: string;
  updated_at: string;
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

// User Management Component
function UserManagement({ users: initialUsers, onRefresh }: { users: User[]; onRefresh: () => void }) {
  const [users, setUsers] = useState(initialUsers);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterRole, setFilterRole] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [sortField, setSortField] = useState<SortField>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedUsers, setSelectedUsers] = useState<Set<string>>(new Set());
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [viewingUser, setViewingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Update users when initial data changes
  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  // Filter and sort users
  const filteredUsers = users
    .filter(u =>
      (searchTerm === '' ||
        u.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        u.email.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (filterRole === '' || u.role === filterRole) &&
      (filterStatus === '' || u.status === filterStatus)
    )
    .sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === 'created_at') {
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const handleEditUser = async (user: User, updates: Partial<User>) => {
    setIsLoading(true);
    try {
      await adminApi('updateUser', { id: user.id, ...updates });
      setEditingUser(null);
      onRefresh();
    } catch {
      alert('Failed to update user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteUser = async (user: User) => {
    setIsLoading(true);
    try {
      await adminApi('deleteUser', { id: user.id });
      setDeletingUser(null);
      onRefresh();
    } catch {
      alert('Failed to delete user');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedUsers.size === 0) return;
    if (!confirm(`Delete ${selectedUsers.size} users?`)) return;

    setIsLoading(true);
    try {
      for (const userId of selectedUsers) {
        await adminApi('deleteUser', { id: userId });
      }
      setSelectedUsers(new Set());
      onRefresh();
    } catch {
      alert('Failed to delete some users');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedUsers.size === filteredUsers.length) {
      setSelectedUsers(new Set());
    } else {
      setSelectedUsers(new Set(filteredUsers.map(u => u.id)));
    }
  };

  const toggleSelectUser = (userId: string) => {
    const newSet = new Set(selectedUsers);
    if (newSet.has(userId)) {
      newSet.delete(userId);
    } else {
      newSet.add(userId);
    }
    setSelectedUsers(newSet);
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Name', 'Email', 'Phone', 'Role', 'Status', 'Joined'];
    const rows = filteredUsers.map(u => [
      u.id,
      u.name || 'N/A',
      u.email,
      u.phone || 'N/A',
      u.role || 'user',
      u.status,
      new Date(u.created_at).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `users-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const roleOptions = ['user', 'organizer', 'admin'];
  const statusOptions = ['active', 'blocked'];

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Users</p>
              <p className="text-2xl font-bold text-gray-900">{users.length}</p>
            </div>
            <Users className="text-blue-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active</p>
              <p className="text-2xl font-bold text-green-600">{users.filter(u => u.status === 'active').length}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Organizers</p>
              <p className="text-2xl font-bold text-emerald-600">{users.filter(u => u.role === 'organizer').length}</p>
            </div>
            <Shield className="text-emerald-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Blocked</p>
              <p className="text-2xl font-bold text-red-600">{users.filter(u => u.status === 'blocked').length}</p>
            </div>
            <Lock className="text-red-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by name or email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
              {selectedUsers.size > 0 && (
                <button
                  onClick={handleBulkDelete}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
                >
                  <Trash2 size={20} />
                  Delete ({selectedUsers.size})
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterRole}
              onChange={(e) => setFilterRole(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Roles</option>
              {roleOptions.map(role => (
                <option key={role} value={role}>{role}</option>
              ))}
            </select>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              {statusOptions.map(status => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
            {(searchTerm || filterRole || filterStatus) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterRole('');
                  setFilterStatus('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredUsers.length} of {users.length} users
          </div>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Name', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    <button
                      onClick={() => {
                        if (header === 'Name') setSortField('name');
                        else if (header === 'Email') setSortField('email');
                        else if (header === 'Joined') setSortField('created_at');
                        else if (header === 'Role') setSortField('role');
                        else return;
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      }}
                      className="hover:text-emerald-600"
                    >
                      {header}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No users found
                  </td>
                </tr>
              ) : (
                filteredUsers.map(user => (
                  <tr key={user.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedUsers.has(user.id)}
                        onChange={() => toggleSelectUser(user.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{user.name || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{user.email}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        {user.role || 'user'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        user.status === 'active'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {user.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(user.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingUser(user)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingUser(user)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Edit user"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setDeletingUser(user)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete user"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View User Modal */}
      {viewingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-gray-900">User Details</h3>
              <button onClick={() => setViewingUser(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {viewingUser.image_url && (
                <Image src={viewingUser.image_url} alt={viewingUser.name} width={64} height={64} className="w-16 h-16 rounded-full" />
              )}
              <div>
                <p className="text-sm font-medium text-gray-600">Name</p>
                <p className="text-gray-900">{viewingUser.name || 'N/A'}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Email</p>
                <div className="flex items-center gap-2">
                  <Mail size={16} className="text-gray-400" />
                  <a href={`mailto:${viewingUser.email}`} className="text-emerald-600 hover:underline">
                    {viewingUser.email}
                  </a>
                </div>
              </div>
              {viewingUser.phone && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Phone</p>
                  <div className="flex items-center gap-2">
                    <Phone size={16} className="text-gray-400" />
                    <a href={`tel:${viewingUser.phone}`} className="text-emerald-600 hover:underline">
                      {viewingUser.phone}
                    </a>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Role</p>
                  <p className="text-gray-900 font-semibold">{viewingUser.role || 'user'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <p className={`font-semibold ${viewingUser.status === 'active' ? 'text-green-600' : 'text-red-600'}`}>
                    {viewingUser.status}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Joined</p>
                <p className="text-gray-900">{new Date(viewingUser.created_at).toLocaleString()}</p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingUser(null);
                    setEditingUser(viewingUser);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Edit User
                </button>
                <button
                  onClick={() => setViewingUser(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit User Modal */}
      {editingUser && (
        <EditUserModal
          user={editingUser}
          isLoading={isLoading}
          onSave={handleEditUser}
          onClose={() => setEditingUser(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingUser && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">Delete User</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to delete <strong>{deletingUser.name}</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setDeletingUser(null)}
                disabled={isLoading}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteUser(deletingUser)}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
              >
                {isLoading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Edit User Modal Component
function EditUserModal({
  user,
  isLoading,
  onSave,
  onClose,
}: {
  user: User;
  isLoading: boolean;
  onSave: (user: User, updates: Partial<User>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(user.name || '');
  const [phone, setPhone] = useState(user.phone || '');
  const [role, setRole] = useState(user.role || 'user');
  const [status, setStatus] = useState<'active' | 'blocked'>(user.status);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(user, { name, role, status } as Partial<User>);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Edit User</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Email (Read-only)</label>
            <input
              type="email"
              value={user.email}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Phone</label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
              >
                <option value="user">User</option>
                <option value="organizer">Organizer</option>
                <option value="admin">Admin</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'active' | 'blocked')}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
              >
                <option value="active">Active</option>
                <option value="blocked">Blocked</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Booking Management Component
function BookingManagement({ bookings: initialBookings, onRefresh }: { bookings: Booking[]; onRefresh: () => void }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [sortField, setSortField] = useState<'user_name' | 'event_title' | 'total_amount' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedBookings, setSelectedBookings] = useState<Set<string>>(new Set());
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [deletingBooking, setDeletingBooking] = useState<Booking | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setBookings(initialBookings);
  }, [initialBookings]);

  const filteredBookings = bookings
    .filter(b =>
      (searchTerm === '' ||
        (b.user_name?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        (b.event_title?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        b.booking_code.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (filterStatus === '' || b.status === filterStatus)
    )
    .sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === 'created_at') {
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const handleDeleteBooking = async (booking: Booking) => {
    setIsLoading(true);
    try {
      await adminApi('deleteBooking', { id: booking.id });
      setDeletingBooking(null);
      onRefresh();
    } catch {
      alert('Failed to delete booking');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedBookings.size === 0) return;
    if (!confirm(`Cancel ${selectedBookings.size} bookings?`)) return;

    setIsLoading(true);
    try {
      for (const bookingId of selectedBookings) {
        await adminApi('deleteBooking', { id: bookingId });
      }
      setSelectedBookings(new Set());
      onRefresh();
    } catch {
      alert('Failed to cancel some bookings');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedBookings.size === filteredBookings.length) {
      setSelectedBookings(new Set());
    } else {
      setSelectedBookings(new Set(filteredBookings.map(b => b.id)));
    }
  };

  const toggleSelectBooking = (bookingId: string) => {
    const newSet = new Set(selectedBookings);
    if (newSet.has(bookingId)) {
      newSet.delete(bookingId);
    } else {
      newSet.add(bookingId);
    }
    setSelectedBookings(newSet);
  };

  const exportToCSV = () => {
    const headers = ['Booking Code', 'User', 'Email', 'Event', 'Quantity', 'Amount', 'Status', 'Booked Date'];
    const rows = filteredBookings.map(b => [
      b.booking_code,
      b.user_name || 'N/A',
      b.user_email || 'N/A',
      b.event_title || 'N/A',
      b.quantity,
      `KES ${b.total_amount}`,
      b.status,
      new Date(b.created_at).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bookings-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const totalRevenue = filteredBookings
    .filter(b => b.status === 'confirmed')
    .reduce((sum, b) => sum + b.total_amount, 0);

  const confirmedCount = filteredBookings.filter(b => b.status === 'confirmed').length;
  const pendingCount = filteredBookings.filter(b => b.status === 'pending').length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-gray-900">{bookings.length}</p>
            </div>
            <Ticket className="text-blue-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Confirmed</p>
              <p className="text-2xl font-bold text-green-600">{confirmedCount}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Revenue</p>
              <p className="text-2xl font-bold text-purple-600">KES {totalRevenue.toLocaleString()}</p>
            </div>
            <DollarSign className="text-purple-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by user, event, or booking code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
              {selectedBookings.size > 0 && (
                <button
                  onClick={handleBulkDelete}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
                >
                  <Trash2 size={20} />
                  Cancel ({selectedBookings.size})
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {(searchTerm || filterStatus) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </div>
        </div>
      </div>

      {/* Bookings Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedBookings.size === filteredBookings.length && filteredBookings.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Booking Code', 'User', 'Event', 'Quantity', 'Amount', 'Status', 'Date', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    <button
                      onClick={() => {
                        if (header === 'User') setSortField('user_name');
                        else if (header === 'Event') setSortField('event_title');
                        else if (header === 'Amount') setSortField('total_amount');
                        else if (header === 'Date') setSortField('created_at');
                        else return;
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      }}
                      className="hover:text-emerald-600"
                    >
                      {header}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No bookings found
                  </td>
                </tr>
              ) : (
                filteredBookings.map(booking => (
                  <tr key={booking.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedBookings.has(booking.id)}
                        onChange={() => toggleSelectBooking(booking.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{booking.booking_code}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{booking.user_name || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{booking.event_title || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-medium">{booking.quantity}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-semibold">KES {booking.total_amount.toLocaleString()}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        booking.status === 'confirmed'
                          ? 'bg-green-100 text-green-700'
                          : booking.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(booking.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingBooking(booking)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingBooking(booking)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Edit booking"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setDeletingBooking(booking)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                          title="Cancel booking"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Booking Modal */}
      {viewingBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">Booking Details</h3>
              <button onClick={() => setViewingBooking(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Booking Code</p>
                <p className="text-gray-900 font-bold">{viewingBooking.booking_code}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">User</p>
                  <p className="text-gray-900">{viewingBooking.user_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-gray-900 text-sm">{viewingBooking.user_email || 'N/A'}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Event</p>
                <p className="text-gray-900">{viewingBooking.event_title || 'N/A'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Quantity</p>
                  <p className="text-gray-900 font-semibold">{viewingBooking.quantity}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Amount</p>
                  <p className="text-gray-900 font-semibold">KES {viewingBooking.total_amount.toLocaleString()}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Status</p>
                <p className={`font-semibold ${
                  viewingBooking.status === 'confirmed' ? 'text-green-600' :
                  viewingBooking.status === 'pending' ? 'text-yellow-600' : 'text-red-600'
                }`}>
                  {viewingBooking.status.charAt(0).toUpperCase() + viewingBooking.status.slice(1)}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Booked Date</p>
                <p className="text-gray-900">{new Date(viewingBooking.created_at).toLocaleString()}</p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingBooking(null);
                    setEditingBooking(viewingBooking);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Edit Booking
                </button>
                <button
                  onClick={() => setViewingBooking(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Booking Modal */}
      {editingBooking && (
        <EditBookingModal
          booking={editingBooking}
          isLoading={isLoading}
          onSave={() => {
            setEditingBooking(null);
            onRefresh();
          }}
          onClose={() => setEditingBooking(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingBooking && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">Cancel Booking</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to cancel booking <strong>{deletingBooking.booking_code}</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setDeletingBooking(null)}
                disabled={isLoading}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
              >
                Keep Booking
              </button>
              <button
                onClick={() => handleDeleteBooking(deletingBooking)}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
              >
                {isLoading ? 'Cancelling...' : 'Cancel Booking'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Edit Booking Modal Component
function EditBookingModal({
  booking,
  isLoading,
  onSave,
  onClose,
}: {
  booking: Booking;
  isLoading: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  const [quantity, setQuantity] = useState(booking.quantity.toString());
  const [status, setStatus] = useState<'confirmed' | 'pending' | 'cancelled'>(booking.status);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quantity || parseInt(quantity) < 1) {
      alert('Quantity must be at least 1');
      return;
    }

    // Here you would call the API to update the booking
    // For now, just close the modal as a placeholder
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Edit Booking</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Booking Code (Read-only)</label>
            <input
              type="text"
              value={booking.booking_code}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">User (Read-only)</label>
            <input
              type="text"
              value={booking.user_name || 'N/A'}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Event (Read-only)</label>
            <input
              type="text"
              value={booking.event_title || 'N/A'}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Quantity</label>
            <input
              type="number"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
              min="1"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'confirmed' | 'pending' | 'cancelled')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Payment Management Component
function PaymentManagement({ payments: initialPayments, onRefresh }: { payments: Payment[]; onRefresh: () => void }) {
  const [payments, setPayments] = useState(initialPayments);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterMethod, setFilterMethod] = useState<string>('');
  const [sortField, setSortField] = useState<'user_name' | 'amount' | 'created_at'>('created_at');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedPayments, setSelectedPayments] = useState<Set<string>>(new Set());
  const [viewingPayment, setViewingPayment] = useState<Payment | null>(null);
  const [editingPayment, setEditingPayment] = useState<Payment | null>(null);
  const [isLoading] = useState(false);

  useEffect(() => {
    setPayments(initialPayments);
  }, [initialPayments]);

  const filteredPayments = payments
    .filter(p =>
      (searchTerm === '' ||
        (p.user_name?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        (p.user_email?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        (p.booking_code?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        (p.transaction_id?.toLowerCase() ?? '').includes(searchTerm.toLowerCase())) &&
      (filterStatus === '' || p.status === filterStatus) &&
      (filterMethod === '' || p.payment_method === filterMethod)
    )
    .sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === 'created_at') {
        aVal = new Date(a.created_at).getTime();
        bVal = new Date(b.created_at).getTime();
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const handleSelectAll = () => {
    if (selectedPayments.size === filteredPayments.length) {
      setSelectedPayments(new Set());
    } else {
      setSelectedPayments(new Set(filteredPayments.map(p => p.id)));
    }
  };

  const toggleSelectPayment = (paymentId: string) => {
    const newSet = new Set(selectedPayments);
    if (newSet.has(paymentId)) {
      newSet.delete(paymentId);
    } else {
      newSet.add(paymentId);
    }
    setSelectedPayments(newSet);
  };

  const exportToCSV = () => {
    const headers = ['Transaction ID', 'User', 'Email', 'Booking Code', 'Amount', 'Currency', 'Method', 'Status', 'Date'];
    const rows = filteredPayments.map(p => [
      p.transaction_id || 'N/A',
      p.user_name || 'N/A',
      p.user_email || 'N/A',
      p.booking_code || 'N/A',
      p.amount,
      p.currency,
      p.payment_method,
      p.status,
      new Date(p.created_at).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const completedPayments = filteredPayments.filter(p => p.status === 'completed');
  const totalRevenue = completedPayments.reduce((sum, p) => sum + p.amount, 0);
  const pendingCount = filteredPayments.filter(p => p.status === 'pending').length;

  const methodCounts = {
    mpesa: filteredPayments.filter(p => p.payment_method === 'mpesa').length,
    paystack: filteredPayments.filter(p => p.payment_method === 'paystack').length,
    card: filteredPayments.filter(p => p.payment_method === 'card').length,
    bank_transfer: filteredPayments.filter(p => p.payment_method === 'bank_transfer').length,
  };

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Payments</p>
              <p className="text-2xl font-bold text-gray-900">{payments.length}</p>
            </div>
            <CreditCard className="text-blue-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Completed</p>
              <p className="text-2xl font-bold text-green-600">{completedPayments.length}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pending</p>
              <p className="text-2xl font-bold text-yellow-600">{pendingCount}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Revenue</p>
              <p className="text-2xl font-bold text-purple-600">{totalRevenue.toLocaleString()} {payments.length > 0 ? payments[0]?.currency : 'KES'}</p>
            </div>
            <DollarSign className="text-purple-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by user, email, transaction ID, or booking code..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              <option value="completed">Completed</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
            <select
              value={filterMethod}
              onChange={(e) => setFilterMethod(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Methods</option>
              <option value="mpesa">M-Pesa ({methodCounts.mpesa})</option>
              <option value="paystack">Paystack ({methodCounts.paystack})</option>
              <option value="card">Card ({methodCounts.card})</option>
              <option value="bank_transfer">Bank Transfer ({methodCounts.bank_transfer})</option>
            </select>
            {(searchTerm || filterStatus || filterMethod) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                  setFilterMethod('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredPayments.length} of {payments.length} payments
          </div>
        </div>
      </div>

      {/* Payments Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedPayments.size === filteredPayments.length && filteredPayments.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Transaction ID', 'User', 'Amount', 'Method', 'Status', 'Date', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    <button
                      onClick={() => {
                        if (header === 'User') setSortField('user_name');
                        else if (header === 'Amount') setSortField('amount');
                        else if (header === 'Date') setSortField('created_at');
                        else return;
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      }}
                      className="hover:text-emerald-600"
                    >
                      {header}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No payments found
                  </td>
                </tr>
              ) : (
                filteredPayments.map(payment => (
                  <tr key={payment.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedPayments.has(payment.id)}
                        onChange={() => toggleSelectPayment(payment.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{payment.transaction_id || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{payment.user_name || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-semibold">{payment.amount} {payment.currency}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                        {payment.payment_method.replace('_', ' ').toUpperCase()}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        payment.status === 'completed'
                          ? 'bg-green-100 text-green-700'
                          : payment.status === 'pending'
                          ? 'bg-yellow-100 text-yellow-700'
                          : payment.status === 'failed'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {payment.status.charAt(0).toUpperCase() + payment.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(payment.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingPayment(payment)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingPayment(payment)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Edit payment"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Payment Modal */}
      {viewingPayment && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">Payment Details</h3>
              <button onClick={() => setViewingPayment(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Transaction ID</p>
                <p className="text-gray-900 font-bold">{viewingPayment.transaction_id || 'N/A'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">User</p>
                  <p className="text-gray-900">{viewingPayment.user_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-gray-900 text-sm">{viewingPayment.user_email || 'N/A'}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Booking Code</p>
                <p className="text-gray-900">{viewingPayment.booking_code || 'N/A'}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Amount</p>
                  <p className="text-gray-900 font-semibold">{viewingPayment.amount} {viewingPayment.currency}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Method</p>
                  <p className="text-gray-900 font-semibold">{viewingPayment.payment_method.replace('_', ' ').toUpperCase()}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Status</p>
                <p className={`font-semibold ${
                  viewingPayment.status === 'completed' ? 'text-green-600' :
                  viewingPayment.status === 'pending' ? 'text-yellow-600' :
                  viewingPayment.status === 'failed' ? 'text-red-600' : 'text-blue-600'
                }`}>
                  {viewingPayment.status.charAt(0).toUpperCase() + viewingPayment.status.slice(1)}
                </p>
              </div>
              {viewingPayment.description && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Description</p>
                  <p className="text-gray-700 text-sm">{viewingPayment.description}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-600">Payment Date</p>
                <p className="text-gray-900">{new Date(viewingPayment.created_at).toLocaleString()}</p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingPayment(null);
                    setEditingPayment(viewingPayment);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Edit Payment
                </button>
                <button
                  onClick={() => setViewingPayment(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Payment Modal */}
      {editingPayment && (
        <EditPaymentModal
          payment={editingPayment}
          isLoading={isLoading}
          onSave={() => {
            setEditingPayment(null);
            onRefresh();
          }}
          onClose={() => setEditingPayment(null)}
        />
      )}
    </div>
  );
}

// Edit Payment Modal Component
function EditPaymentModal({
  payment,
  isLoading,
  onSave,
  onClose,
}: {
  payment: Payment;
  isLoading: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<'pending' | 'completed' | 'failed' | 'refunded'>(payment.status);
  const [description, setDescription] = useState(payment.description || '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Here you would call the API to update the payment
    // For now, just close the modal as a placeholder
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Edit Payment</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Transaction ID (Read-only)</label>
            <input
              type="text"
              value={payment.transaction_id || 'N/A'}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Amount (Read-only)</label>
            <input
              type="text"
              value={`${payment.amount} ${payment.currency}`}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Payment Method (Read-only)</label>
            <input
              type="text"
              value={payment.payment_method.replace('_', ' ').toUpperCase()}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'pending' | 'completed' | 'failed' | 'refunded')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Description/Notes</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Add notes about this payment..."
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Support Management Component
function SupportManagement({ support: initialSupport, onRefresh }: { support: Support[]; onRefresh: () => void }) {
  const [supportTickets, setSupportTickets] = useState(initialSupport);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');
  const [selectedTickets, setSelectedTickets] = useState<Set<string>>(new Set());
  const [viewingTicket, setViewingTicket] = useState<Support | null>(null);
  const [editingTicket, setEditingTicket] = useState<Support | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setSupportTickets(initialSupport);
  }, [initialSupport]);

  const filteredTickets = supportTickets
    .filter(t =>
      (searchTerm === '' ||
        (t.user_name?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        (t.user_email?.toLowerCase() ?? '').includes(searchTerm.toLowerCase()) ||
        t.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (filterStatus === '' || t.status === filterStatus) &&
      (filterPriority === '' || t.priority === filterPriority)
    )
    .sort((a, b) => {
      const aTime = new Date(a.created_at).getTime();
      const bTime = new Date(b.created_at).getTime();
      return aTime < bTime ? 1 : -1;
    });

  const handleResolveTicket = async (ticket: Support, newStatus: 'in_progress' | 'resolved' | 'closed') => {
    setIsLoading(true);
    try {
      await adminApi('resolveSupportTicket', { id: ticket.id, status: newStatus });
      setEditingTicket(null);
      onRefresh();
    } catch {
      alert('Failed to update ticket');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedTickets.size === filteredTickets.length) {
      setSelectedTickets(new Set());
    } else {
      setSelectedTickets(new Set(filteredTickets.map(t => t.id)));
    }
  };

  const toggleSelectTicket = (ticketId: string) => {
    const newSet = new Set(selectedTickets);
    if (newSet.has(ticketId)) {
      newSet.delete(ticketId);
    } else {
      newSet.add(ticketId);
    }
    setSelectedTickets(newSet);
  };

  const exportToCSV = () => {
    const headers = ['ID', 'User', 'Email', 'Subject', 'Priority', 'Status', 'Category', 'Created Date'];
    const rows = filteredTickets.map(t => [
      t.id,
      t.user_name || 'N/A',
      t.user_email || 'N/A',
      t.subject,
      t.priority,
      t.status,
      t.category,
      new Date(t.created_at).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `support-tickets-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const openCount = filteredTickets.filter(t => t.status === 'open').length;
  const inProgressCount = filteredTickets.filter(t => t.status === 'in_progress').length;
  const highPriorityCount = filteredTickets.filter(t => t.priority === 'high').length;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Tickets</p>
              <p className="text-2xl font-bold text-gray-900">{supportTickets.length}</p>
            </div>
            <AlertCircle className="text-blue-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Open</p>
              <p className="text-2xl font-bold text-orange-600">{openCount}</p>
            </div>
            <Search className="text-orange-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">In Progress</p>
              <p className="text-2xl font-bold text-yellow-600">{inProgressCount}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">High Priority</p>
              <p className="text-2xl font-bold text-red-600">{highPriorityCount}</p>
            </div>
            <AlertCircle className="text-red-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by user, subject, or description..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              <option value="open">Open</option>
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Priority</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            {(searchTerm || filterStatus || filterPriority) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                  setFilterPriority('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredTickets.length} of {supportTickets.length} tickets
          </div>
        </div>
      </div>

      {/* Support Tickets Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedTickets.size === filteredTickets.length && filteredTickets.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Subject', 'User', 'Priority', 'Status', 'Category', 'Date', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    {header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No support tickets found
                  </td>
                </tr>
              ) : (
                filteredTickets.map(ticket => (
                  <tr key={ticket.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedTickets.has(ticket.id)}
                        onChange={() => toggleSelectTicket(ticket.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900 max-w-xs truncate">{ticket.subject}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{ticket.user_name || 'N/A'}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        ticket.priority === 'high'
                          ? 'bg-red-100 text-red-700'
                          : ticket.priority === 'medium'
                          ? 'bg-yellow-100 text-yellow-700'
                          : 'bg-green-100 text-green-700'
                      }`}>
                        {ticket.priority.charAt(0).toUpperCase() + ticket.priority.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        ticket.status === 'open'
                          ? 'bg-orange-100 text-orange-700'
                          : ticket.status === 'in_progress'
                          ? 'bg-blue-100 text-blue-700'
                          : ticket.status === 'resolved'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {ticket.status === 'in_progress' ? 'In Progress' : ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">{ticket.category}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(ticket.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingTicket(ticket)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingTicket(ticket)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Change status"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Ticket Modal */}
      {viewingTicket && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">Ticket Details</h3>
              <button onClick={() => setViewingTicket(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-gray-600">Subject</p>
                <p className="text-gray-900 font-bold">{viewingTicket.subject}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">User</p>
                  <p className="text-gray-900 text-sm">{viewingTicket.user_name || 'N/A'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Email</p>
                  <p className="text-gray-900 text-sm">{viewingTicket.user_email || 'N/A'}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Description</p>
                <p className="text-gray-700 text-sm whitespace-pre-wrap">{viewingTicket.description}</p>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Priority</p>
                  <p className={`font-semibold text-sm ${
                    viewingTicket.priority === 'high' ? 'text-red-600' :
                    viewingTicket.priority === 'medium' ? 'text-yellow-600' : 'text-green-600'
                  }`}>
                    {viewingTicket.priority.charAt(0).toUpperCase() + viewingTicket.priority.slice(1)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <p className="font-semibold text-sm text-blue-600">
                    {viewingTicket.status === 'in_progress' ? 'In Progress' : viewingTicket.status.charAt(0).toUpperCase() + viewingTicket.status.slice(1)}
                  </p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Category</p>
                  <p className="text-gray-900 font-semibold text-sm">{viewingTicket.category}</p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Created Date</p>
                <p className="text-gray-900">{new Date(viewingTicket.created_at).toLocaleString()}</p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingTicket(null);
                    setEditingTicket(viewingTicket);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Update Status
                </button>
                <button
                  onClick={() => setViewingTicket(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Resolve/Update Ticket Modal */}
      {editingTicket && (
        <ResolveSupportModal
          ticket={editingTicket}
          isLoading={isLoading}
          onResolve={handleResolveTicket}
          onClose={() => setEditingTicket(null)}
        />
      )}
    </div>
  );
}

// Resolve Support Modal Component
function ResolveSupportModal({
  ticket,
  isLoading,
  onResolve,
  onClose,
}: {
  ticket: Support;
  isLoading: boolean;
  onResolve: (ticket: Support, status: 'in_progress' | 'resolved' | 'closed') => void;
  onClose: () => void;
}) {
  const [status, setStatus] = useState<'in_progress' | 'resolved' | 'closed'>(ticket.status as 'in_progress' | 'resolved' | 'closed' || 'in_progress');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onResolve(ticket, status);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Update Ticket Status</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Subject (Read-only)</label>
            <input
              type="text"
              value={ticket.subject}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">New Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'in_progress' | 'resolved' | 'closed')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="in_progress">In Progress</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
            </select>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-900">
              <strong>Current Status:</strong> {ticket.status === 'in_progress' ? 'In Progress' : ticket.status.charAt(0).toUpperCase() + ticket.status.slice(1)}
            </p>
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Updating...' : 'Update Status'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Dispute Management Component
function DisputeManagement({ disputes: initialDisputes, onRefresh }: { disputes: Dispute[]; onRefresh: () => void }) {
  const [disputes, setDisputes] = useState(initialDisputes);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [sortField, setSortField] = useState<'userId' | 'amount' | 'createdAt'>('createdAt');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [selectedDisputes, setSelectedDisputes] = useState<Set<string>>(new Set());
  const [viewingDispute, setViewingDispute] = useState<Dispute | null>(null);
  const [editingDispute, setEditingDispute] = useState<Dispute | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setDisputes(initialDisputes);
  }, [initialDisputes]);

  const filteredDisputes = disputes
    .filter(d =>
      (searchTerm === '' ||
        d.userId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.orderId.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.reason.toLowerCase().includes(searchTerm.toLowerCase())) &&
      (filterStatus === '' || d.status === filterStatus)
    )
    .sort((a, b) => {
      let aVal: any = a[sortField];
      let bVal: any = b[sortField];
      if (sortField === 'createdAt') {
        aVal = new Date(a.createdAt).getTime();
        bVal = new Date(b.createdAt).getTime();
      }
      if (sortOrder === 'asc') {
        return aVal > bVal ? 1 : -1;
      } else {
        return aVal < bVal ? 1 : -1;
      }
    });

  const handleResolveDispute = async (dispute: Dispute, newStatus: 'resolved' | 'refunded') => {
    setIsLoading(true);
    try {
      await adminApi('resolveDispute', { id: dispute.id, status: newStatus });
      setEditingDispute(null);
      onRefresh();
    } catch {
      alert('Failed to resolve dispute');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedDisputes.size === filteredDisputes.length) {
      setSelectedDisputes(new Set());
    } else {
      setSelectedDisputes(new Set(filteredDisputes.map(d => d.id)));
    }
  };

  const toggleSelectDispute = (disputeId: string) => {
    const newSet = new Set(selectedDisputes);
    if (newSet.has(disputeId)) {
      newSet.delete(disputeId);
    } else {
      newSet.add(disputeId);
    }
    setSelectedDisputes(newSet);
  };

  const exportToCSV = () => {
    const headers = ['Order ID', 'User ID', 'Amount', 'Reason', 'Status', 'Date'];
    const rows = filteredDisputes.map(d => [
      d.orderId,
      d.userId,
      d.amount,
      d.reason,
      d.status,
      new Date(d.createdAt).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `disputes-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const openCount = filteredDisputes.filter(d => d.status === 'open').length;
  const resolvedCount = filteredDisputes.filter(d => d.status === 'resolved').length;
  const refundedCount = filteredDisputes.filter(d => d.status === 'refunded').length;
  const totalDisputeAmount = filteredDisputes.reduce((sum, d) => sum + d.amount, 0);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Disputes</p>
              <p className="text-2xl font-bold text-gray-900">{disputes.length}</p>
            </div>
            <AlertCircle className="text-red-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Open</p>
              <p className="text-2xl font-bold text-yellow-600">{openCount}</p>
            </div>
            <Clock className="text-yellow-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Resolved</p>
              <p className="text-2xl font-bold text-green-600">{resolvedCount}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Amount</p>
              <p className="text-2xl font-bold text-purple-600">${totalDisputeAmount.toLocaleString()}</p>
            </div>
            <DollarSign className="text-purple-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by user ID, order ID, or reason..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              <option value="open">Open ({openCount})</option>
              <option value="resolved">Resolved ({resolvedCount})</option>
              <option value="refunded">Refunded ({refundedCount})</option>
            </select>
            {(searchTerm || filterStatus) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredDisputes.length} of {disputes.length} disputes
          </div>
        </div>
      </div>

      {/* Disputes Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedDisputes.size === filteredDisputes.length && filteredDisputes.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Order ID', 'User', 'Amount', 'Reason', 'Status', 'Date', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    <button
                      onClick={() => {
                        if (header === 'User') setSortField('userId');
                        else if (header === 'Amount') setSortField('amount');
                        else if (header === 'Date') setSortField('createdAt');
                        else return;
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      }}
                      className="hover:text-emerald-600"
                    >
                      {header}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredDisputes.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No disputes found
                  </td>
                </tr>
              ) : (
                filteredDisputes.map(dispute => (
                  <tr key={dispute.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedDisputes.has(dispute.id)}
                        onChange={() => toggleSelectDispute(dispute.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{dispute.orderId}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{dispute.userId}</td>
                    <td className="px-6 py-4 text-sm text-gray-700 font-semibold">${dispute.amount}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">{dispute.reason}</td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        dispute.status === 'open'
                          ? 'bg-yellow-100 text-yellow-700'
                          : dispute.status === 'resolved'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {dispute.status.charAt(0).toUpperCase() + dispute.status.slice(1)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(dispute.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingDispute(dispute)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingDispute(dispute)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Resolve dispute"
                        >
                          <Edit2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Dispute Modal */}
      {viewingDispute && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">Dispute Details</h3>
              <button onClick={() => setViewingDispute(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Order ID</p>
                  <p className="text-gray-900 font-bold">{viewingDispute.orderId}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">User ID</p>
                  <p className="text-gray-900">{viewingDispute.userId}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Amount</p>
                  <p className="text-gray-900 font-semibold">${viewingDispute.amount}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Status</p>
                  <p className={`font-semibold ${
                    viewingDispute.status === 'open' ? 'text-yellow-600' :
                    viewingDispute.status === 'resolved' ? 'text-green-600' : 'text-blue-600'
                  }`}>
                    {viewingDispute.status.charAt(0).toUpperCase() + viewingDispute.status.slice(1)}
                  </p>
                </div>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Reason</p>
                <p className="text-gray-700 mt-1">{viewingDispute.reason}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-600">Created Date</p>
                <p className="text-gray-900">{new Date(viewingDispute.createdAt).toLocaleString()}</p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingDispute(null);
                    setEditingDispute(viewingDispute);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Resolve Dispute
                </button>
                <button
                  onClick={() => setViewingDispute(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Resolve Dispute Modal */}
      {editingDispute && (
        <ResolveDisputeModal
          dispute={editingDispute}
          isLoading={isLoading}
          onResolve={(status) => handleResolveDispute(editingDispute, status)}
          onClose={() => setEditingDispute(null)}
        />
      )}
    </div>
  );
}

// Resolve Dispute Modal Component
function ResolveDisputeModal({
  dispute,
  isLoading,
  onResolve,
  onClose,
}: {
  dispute: Dispute;
  isLoading: boolean;
  onResolve: (status: 'resolved' | 'refunded') => void;
  onClose: () => void;
}) {
  const [resolution, setResolution] = useState<'resolved' | 'refunded'>('resolved');
  const [notes, setNotes] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!notes.trim()) {
      alert('Please add resolution notes');
      return;
    }
    // Here you would call the API to resolve the dispute with notes
    // For now, just trigger the resolution
    onResolve(resolution);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-md w-full">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900">Resolve Dispute</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Order ID (Read-only)</label>
            <input
              type="text"
              value={dispute.orderId}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Amount (Read-only)</label>
            <input
              type="text"
              value={`$${dispute.amount}`}
              disabled
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Resolution Type</label>
            <select
              value={resolution}
              onChange={(e) => setResolution(e.target.value as 'resolved' | 'refunded')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="resolved">Mark as Resolved</option>
              <option value="refunded">Issue Refund</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Resolution Notes *</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Explain how this dispute was resolved..."
              rows={4}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
              required
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Resolving...' : 'Resolve Dispute'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Event Management Component
function EventManagement({ events: initialEvents, onRefresh }: { events: Event[]; onRefresh: () => void }) {
  const [events, setEvents] = useState(initialEvents);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [sortField, setSortField] = useState<'title' | 'start_date' | 'created_at'> ('start_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [selectedEvents, setSelectedEvents] = useState<Set<string>>(new Set());
  const [editingEvent, setEditingEvent] = useState<Event | null>(null);
  const [viewingEvent, setViewingEvent] = useState<Event | null>(null);
  const [deletingEvent, setDeletingEvent] = useState<Event | null>(null);
  const [creatingEvent, setCreatingEvent] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    setEvents(initialEvents);
  }, [initialEvents]);

  const filteredEvents = events
    .filter(e =>
      (searchTerm === '' ||
        e.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (e.location?.toLowerCase() ?? '').includes(searchTerm.toLowerCase())) &&
      (filterStatus === '' || e.status === filterStatus)
    )
    .sort((a, b) => {
      const aVal: any = a[sortField];
      const bVal: any = b[sortField];
      const direction = sortOrder === 'asc' ? 1 : -1;
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return aVal.localeCompare(bVal) * direction;
      }
      return ((aVal > bVal ? 1 : -1) * direction);
    });

  const handleDeleteEvent = async (event: Event) => {
    setIsLoading(true);
    try {
      await adminApi('deleteEvent', { id: event.id });
      setDeletingEvent(null);
      onRefresh();
    } catch {
      alert('Failed to delete event');
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedEvents.size === 0) return;
    if (!confirm(`Delete ${selectedEvents.size} events?`)) return;

    setIsLoading(true);
    try {
      for (const eventId of selectedEvents) {
        await adminApi('deleteEvent', { id: eventId });
      }
      setSelectedEvents(new Set());
      onRefresh();
    } catch {
      alert('Failed to delete some events');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectAll = () => {
    if (selectedEvents.size === filteredEvents.length) {
      setSelectedEvents(new Set());
    } else {
      setSelectedEvents(new Set(filteredEvents.map(e => e.id)));
    }
  };

  const toggleSelectEvent = (eventId: string) => {
    const newSet = new Set(selectedEvents);
    if (newSet.has(eventId)) {
      newSet.delete(eventId);
    } else {
      newSet.add(eventId);
    }
    setSelectedEvents(newSet);
  };

  const exportToCSV = () => {
    const headers = ['ID', 'Title', 'Location', 'Start Date', 'End Date', 'Status', 'Capacity', 'Bookings', 'Price', 'Created'];
    const rows = filteredEvents.map(e => [
      e.id,
      e.title,
      e.location || 'N/A',
      new Date(e.start_date).toLocaleDateString(),
      new Date(e.end_date).toLocaleDateString(),
      e.status,
      e.capacity || '∞',
      e.bookings_count || 0,
      `$${e.ticket_price || 'Free'}`,
      new Date(e.created_at).toLocaleDateString(),
    ]);

    const csv = [headers, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `events-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  const totalTicketRevenue = filteredEvents.reduce((sum, e) => sum + ((e.ticket_price ?? 0) * (e.bookings_count ?? 0)), 0);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Events</p>
              <p className="text-2xl font-bold text-gray-900">{events.length}</p>
            </div>
            <Calendar className="text-blue-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Published</p>
              <p className="text-2xl font-bold text-green-600">{events.filter(e => e.status === 'published').length}</p>
            </div>
            <CheckCircle className="text-green-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Bookings</p>
              <p className="text-2xl font-bold text-emerald-600">{filteredEvents.reduce((sum, e) => sum + (e.bookings_count ?? 0), 0)}</p>
            </div>
            <Ticket className="text-emerald-500" size={32} />
          </div>
        </div>
        <div className="bg-white rounded-lg shadow p-4 border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Revenue</p>
              <p className="text-2xl font-bold text-purple-600">KES {(totalTicketRevenue).toLocaleString()}</p>
            </div>
            <DollarSign className="text-purple-500" size={32} />
          </div>
        </div>
      </div>

      {/* Toolbar */}
      <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
        <div className="space-y-4">
          {/* Search and Actions */}
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by title or location..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={exportToCSV}
                className="flex items-center gap-2 px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition"
              >
                <Download size={20} />
                Export
              </button>
              <button
                onClick={() => setCreatingEvent(true)}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition"
              >
                <Plus size={20} />
                New Event
              </button>
              {selectedEvents.size > 0 && (
                <button
                  onClick={handleBulkDelete}
                  disabled={isLoading}
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
                >
                  <Trash2 size={20} />
                  Delete ({selectedEvents.size})
                </button>
              )}
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col lg:flex-row gap-3 items-start lg:items-center">
            <div className="flex items-center gap-2 text-gray-600">
              <Filter size={20} />
              <span className="text-sm font-medium">Filters:</span>
            </div>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-sm"
            >
              <option value="">All Status</option>
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {(searchTerm || filterStatus) && (
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterStatus('');
                }}
                className="text-sm text-emerald-600 hover:text-emerald-700 font-medium"
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Results Info */}
          <div className="text-sm text-gray-600">
            Showing {filteredEvents.length} of {events.length} events
          </div>
        </div>
      </div>

      {/* Events Table */}
      <div className="bg-white rounded-lg shadow border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="px-6 py-4">
                  <input
                    type="checkbox"
                    checked={selectedEvents.size === filteredEvents.length && filteredEvents.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300"
                  />
                </th>
                {['Title', 'Location', 'Start Date', 'Status', 'Bookings', 'Actions'].map(header => (
                  <th key={header} className="px-6 py-4 text-left text-sm font-semibold text-gray-900">
                    <button
                      onClick={() => {
                        if (header === 'Title') setSortField('title');
                        else if (header === 'Start Date') setSortField('start_date');
                        else return;
                        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                      }}
                      className="hover:text-emerald-600"
                    >
                      {header}
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEvents.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No events found
                  </td>
                </tr>
              ) : (
                filteredEvents.map(event => (
                  <tr key={event.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <input
                        type="checkbox"
                        checked={selectedEvents.has(event.id)}
                        onChange={() => toggleSelectEvent(event.id)}
                        className="rounded border-gray-300"
                      />
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{event.title}</td>
                    <td className="px-6 py-4 text-sm text-gray-700">{event.location || 'Online'}</td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {new Date(event.start_date).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                        event.status === 'published'
                          ? 'bg-green-100 text-green-700'
                          : event.status === 'draft'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {event.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      {event.bookings_count || 0} / {event.capacity || '∞'}
                    </td>
                    <td className="px-6 py-4 text-sm">
                      <div className="flex gap-2">
                        <button
                          onClick={() => setViewingEvent(event)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                          title="View details"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={() => setEditingEvent(event)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 rounded transition"
                          title="Edit event"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => setDeletingEvent(event)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                          title="Delete event"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* View Event Modal */}
      {viewingEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-md w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
              <h3 className="text-lg font-bold text-gray-900">Event Details</h3>
              <button onClick={() => setViewingEvent(null)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              {viewingEvent.image_url && (
                <Image src={viewingEvent.image_url} alt={viewingEvent.title} width={400} height={200} className="w-full h-40 object-cover rounded-lg" />
              )}
              <div>
                <p className="text-sm font-medium text-gray-600">Title</p>
                <p className="text-gray-900 font-bold">{viewingEvent.title}</p>
              </div>
              {viewingEvent.description && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Description</p>
                  <p className="text-gray-700 text-sm">{viewingEvent.description}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Start</p>
                  <p className="text-gray-900">{new Date(viewingEvent.start_date).toLocaleString()}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">End</p>
                  <p className="text-gray-900">{new Date(viewingEvent.end_date).toLocaleString()}</p>
                </div>
              </div>
              {viewingEvent.location && (
                <div>
                  <p className="text-sm font-medium text-gray-600 flex items-center gap-2">
                    <MapPin size={16} /> Location
                  </p>
                  <p className="text-gray-700">{viewingEvent.location}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium text-gray-600">Capacity</p>
                  <p className="text-gray-900 font-semibold">{viewingEvent.capacity || '∞'}</p>
                </div>
                <div>
                  <p className="text-sm font-medium text-gray-600">Bookings</p>
                  <p className="text-gray-900 font-semibold">{viewingEvent.bookings_count || 0}</p>
                </div>
              </div>
              {viewingEvent.ticket_price !== null && viewingEvent.ticket_price !== undefined && (
                <div>
                  <p className="text-sm font-medium text-gray-600">Ticket Price</p>
                  <p className="text-gray-900 font-semibold">${viewingEvent.ticket_price}</p>
                </div>
              )}
              <div>
                <p className="text-sm font-medium text-gray-600">Status</p>
                <p className={`font-semibold ${
                  viewingEvent.status === 'published' ? 'text-green-600' :
                  viewingEvent.status === 'draft' ? 'text-blue-600' : 'text-red-600'
                }`}>
                  {viewingEvent.status.charAt(0).toUpperCase() + viewingEvent.status.slice(1)}
                </p>
              </div>
              <div className="pt-4 flex gap-2">
                <button
                  onClick={() => {
                    setViewingEvent(null);
                    setEditingEvent(viewingEvent);
                  }}
                  className="flex-1 bg-emerald-600 text-white px-4 py-2 rounded-lg hover:bg-emerald-700 transition"
                >
                  Edit Event
                </button>
                <button
                  onClick={() => setViewingEvent(null)}
                  className="flex-1 bg-gray-200 text-gray-900 px-4 py-2 rounded-lg hover:bg-gray-300 transition"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Create Event Modal */}
      {(editingEvent || creatingEvent) && (
        <EditEventModal
          event={editingEvent}
          isLoading={isLoading}
          isNew={creatingEvent}
          onSave={() => {
            setEditingEvent(null);
            setCreatingEvent(false);
            onRefresh();
          }}
          onClose={() => {
            setEditingEvent(null);
            setCreatingEvent(false);
          }}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-lg max-w-sm w-full">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-bold text-gray-900">Delete Event</h3>
            </div>
            <div className="p-6">
              <p className="text-gray-700 mb-4">
                Are you sure you want to delete <strong>{deletingEvent.title}</strong>? This action cannot be undone.
              </p>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3 justify-end">
              <button
                onClick={() => setDeletingEvent(null)}
                disabled={isLoading}
                className="px-4 py-2 text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeleteEvent(deletingEvent)}
                disabled={isLoading}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition disabled:bg-red-400"
              >
                {isLoading ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Edit/Create Event Modal Component
function EditEventModal({
  event,
  isLoading,
  isNew,
  onSave,
  onClose,
}: {
  event: Event | null;
  isLoading: boolean;
  isNew: boolean;
  onSave: () => void;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(event?.title || '');
  const [description, setDescription] = useState(event?.description || '');
  const [location, setLocation] = useState(event?.location || '');
  const [startDate, setStartDate] = useState(event?.start_date?.split('T')[0] || '');
  const [endDate, setEndDate] = useState(event?.end_date?.split('T')[0] || '');
  const [capacity, setCapacity] = useState(event?.capacity?.toString() || '');
  const [ticketPrice, setTicketPrice] = useState(event?.ticket_price?.toString() || '');
  const [status, setStatus] = useState<'draft' | 'published' | 'cancelled'>(event?.status || 'draft');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      alert('Title is required');
      return;
    }
    if (!startDate || !endDate) {
      alert('Start and end dates are required');
      return;
    }

    // Here you would call the API to save the event
    // For now, just close the modal as a placeholder
    onSave();
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white">
          <h3 className="text-lg font-bold text-gray-900">{isNew ? 'Create New Event' : 'Edit Event'}</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700" disabled={isLoading}>
            <X size={24} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Event Title *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter event title"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Event description"
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Location</label>
            <input
              type="text"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Event location or 'Online'"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Start Date *</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">End Date *</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Capacity</label>
              <input
                type="number"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                placeholder="Leave empty for unlimited"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
                min="0"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-1">Ticket Price</label>
              <input
                type="number"
                value={ticketPrice}
                onChange={(e) => setTicketPrice(e.target.value)}
                placeholder="0 for free"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                disabled={isLoading}
                min="0"
                step="0.01"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as 'draft' | 'published' | 'cancelled')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              disabled={isLoading}
            >
              <option value="draft">Draft</option>
              <option value="published">Published</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition disabled:bg-emerald-400"
            >
              {isLoading ? 'Saving...' : isNew ? 'Create Event' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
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
    { id: 'scan', label: 'Scan Tickets', icon: <Ticket size={20} /> },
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
          {tabs.map((tab) => {
            // Scan tab is a special case - it navigates to a separate page
            if (tab.id === 'scan') {
              return (
                <Link
                  key={tab.id}
                  href="/admin/scan"
                  onClick={() => setIsOpen(false)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg transition text-gray-700 hover:bg-gray-100"
                >
                  {tab.icon}
                  <span className="font-medium">{tab.label}</span>
                </Link>
              );
            }
            
            return (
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
            );
          })}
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
  const [events, setEvents] = useState<Event[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [disputes, setDisputes] = useState<Dispute[]>([]);
  const [support, setSupport] = useState<Support[]>([]);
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
      const [usersRes, statsRes, eventsRes, bookingsRes, paymentsRes, disputesRes, supportRes] = await Promise.allSettled([
        adminApi<{ users: User[] }>('listUsers').catch(() => ({ users: [] })),
        adminApi<any>('platformAnalytics').catch(() => ({
          totals: { bookings: 0, revenue: 0 },
          bookingsByCategory: [],
        })),
        adminApi<{ events: Event[] }>('listEvents').catch(() => ({ events: [] })),
        adminApi<{ bookings: Booking[] }>('listBookings').catch(() => ({ bookings: [] })),
        adminApi<{ payments: Payment[] }>('listPayments').catch(() => ({ payments: [] })),
        adminApi<{ disputes: Dispute[] }>('listDisputes').catch(() => ({ disputes: [] })),
        adminApi<{ support: Support[] }>('listSupportTickets').catch(() => ({ support: [] })),
      ]);

      if (usersRes.status === 'fulfilled') {
        setUsers(usersRes.value.users || []);
      }

      if (eventsRes.status === 'fulfilled') {
        setEvents(eventsRes.value.events || []);
      }

      if (bookingsRes.status === 'fulfilled') {
        setBookings(bookingsRes.value.bookings || []);
      }

      if (paymentsRes.status === 'fulfilled') {
        setPayments(paymentsRes.value.payments || []);
      }

      if (disputesRes.status === 'fulfilled') {
        setDisputes(disputesRes.value.disputes || []);
      }
      if (supportRes.status === 'fulfilled') {
        setSupport(supportRes.value.support || []);
      }

      if (statsRes.status === 'fulfilled') {
        const data = statsRes.value;
        setStats({
          totalUsers: usersRes.status === 'fulfilled' ? (usersRes.value.users || []).length : 0,
          totalEvents: eventsRes.status === 'fulfilled' ? (eventsRes.value.events || []).length : 0,
          totalBookings: bookingsRes.status === 'fulfilled' ? (bookingsRes.value.bookings || []).length : 0,
          totalRevenue: data?.totals?.revenue || 0,
        });
      }
    } catch {
      console.error('Error loading admin data');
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
                  value={`KES ${stats.totalRevenue.toLocaleString()}`}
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
                  {users.slice(0, 5).length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No recent users</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {users.slice(0, 5).map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium text-gray-900">{user.name || 'N/A'}</p>
                            <p className="text-xs text-gray-600">{user.email}</p>
                          </div>
                          <span className="text-xs text-gray-500">{new Date(user.created_at).toLocaleDateString()}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="bg-white rounded-lg shadow p-6 border border-gray-100">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Recent Disputes</h3>
                  {disputes.length === 0 ? (
                    <div className="text-center py-8 text-gray-500">
                      <p>No recent disputes</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {disputes.slice(0, 5).map((dispute) => (
                        <div key={dispute.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                          <div>
                            <p className="text-sm font-medium text-gray-900">Order {dispute.orderId}</p>
                            <p className="text-xs text-gray-600">${dispute.amount}</p>
                          </div>
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            dispute.status === 'resolved'
                              ? 'bg-green-100 text-green-700'
                              : 'bg-yellow-100 text-yellow-700'
                          }`}>
                            {dispute.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : activeTab === 'users' ? (
            // Users Tab - Using Enhanced User Management
            <UserManagement users={users} onRefresh={loadData} />
          ) : activeTab === 'events' ? (
            // Events Tab - Using Enhanced Event Management
            <EventManagement events={events} onRefresh={loadData} />
          ) : activeTab === 'bookings' ? (
            // Bookings Tab
            <BookingManagement bookings={bookings} onRefresh={loadData} />
          ) : activeTab === 'payments' ? (
            // Payments Tab
            <PaymentManagement payments={payments} onRefresh={loadData} />
          ) : activeTab === 'disputes' ? (
            // Disputes Tab
            <DisputeManagement disputes={disputes} onRefresh={loadData} />
          ) : activeTab === 'support' ? (
            // Support Tab
            <SupportManagement support={support} onRefresh={loadData} />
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
