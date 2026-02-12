'use client';

import { useState } from 'react';
import { Trash2, Plus, Save, Edit2, CheckCircle } from 'lucide-react';

interface Role {
  id: string;
  name: string;
  description: string;
  permissions: string[];
}

interface UserRoleSettingsState {
  roles: Role[];
  enableTwoFactor: boolean;
  sessionTimeout: number;
  maxLoginAttempts: number;
}

const DEFAULT_ROLES: Role[] = [
  {
    id: '1',
    name: 'Admin',
    description: 'Full platform access',
    permissions: ['all'],
  },
  {
    id: '2',
    name: 'Manager',
    description: 'Event & booking management',
    permissions: ['events:manage', 'bookings:manage', 'users:view'],
  },
  {
    id: '3',
    name: 'Support',
    description: 'Customer support access',
    permissions: ['bookings:view', 'users:view', 'support:manage'],
  },
  {
    id: '4',
    name: 'Finance',
    description: 'Financial operations',
    permissions: ['payments:view', 'reports:view', 'finance:manage'],
  },
];

const AVAILABLE_PERMISSIONS = [
  'events:create',
  'events:manage',
  'bookings:view',
  'bookings:manage',
  'users:view',
  'users:manage',
  'payments:view',
  'payments:manage',
  'reports:view',
  'support:manage',
  'finance:manage',
];

export default function UserRoleSettings() {
  const [settings, setSettings] = useState<UserRoleSettingsState>({
    roles: DEFAULT_ROLES,
    enableTwoFactor: true,
    sessionTimeout: 3600,
    maxLoginAttempts: 5,
  });

  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewRoleForm, setShowNewRoleForm] = useState(false);

  const handleRoleToggle = (roleId: string, permission: string) => {
    setSettings((prev) => ({
      ...prev,
      roles: prev.roles.map((role) => {
        if (role.id === roleId) {
          return {
            ...role,
            permissions: role.permissions.includes(permission)
              ? role.permissions.filter((p) => p !== permission)
              : [...role.permissions, permission],
          };
        }
        return role;
      }),
    }));
  };

  const handleDeleteRole = (roleId: string) => {
    setSettings((prev) => ({
      ...prev,
      roles: prev.roles.filter((r) => r.id !== roleId),
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Failed to save settings');
      setSuccessMessage(data.message || 'Settings saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (error: any) {
      console.error('Error saving settings:', error);
      setSuccessMessage(`Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Security Settings */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Security</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Session Timeout (seconds)
            </label>
            <input
              type="number"
              value={settings.sessionTimeout}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  sessionTimeout: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              {settings.sessionTimeout / 60} minutes
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Login Attempts
            </label>
            <input
              type="number"
              value={settings.maxLoginAttempts}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  maxLoginAttempts: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>

          <label className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enableTwoFactor}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, enableTwoFactor: e.target.checked }))
              }
              className="w-5 h-5 rounded"
            />
            <div>
              <p className="text-sm font-medium text-blue-900">Enforce Two-Factor Authentication</p>
              <p className="text-xs text-blue-700">Require 2FA for all admin accounts</p>
            </div>
          </label>
        </div>
      </div>

      {/* Roles & Permissions */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Roles & Permissions</h3>
          <button
            onClick={() => setShowNewRoleForm(!showNewRoleForm)}
            className="flex items-center gap-2 px-3 py-1.5 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 text-sm transition-colors"
          >
            <Plus size={16} />
            New Role
          </button>
        </div>

        {showNewRoleForm && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-700">New role form coming soon</p>
          </div>
        )}

        <div className="space-y-6">
          {settings.roles.map((role) => (
            <div key={role.id} className="border border-gray-200 rounded-lg p-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h4 className="font-semibold text-gray-900">{role.name}</h4>
                  <p className="text-sm text-gray-500">{role.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button className="p-1 hover:bg-gray-100 rounded transition-colors">
                    <Edit2 size={16} className="text-gray-600" />
                  </button>
                  {!['Admin', 'Manager'].includes(role.name) && (
                    <button
                      onClick={() => handleDeleteRole(role.id)}
                      className="p-1 hover:bg-red-100 rounded transition-colors"
                    >
                      <Trash2 size={16} className="text-red-600" />
                    </button>
                  )}
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-gray-600 uppercase">Permissions</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {role.permissions.includes('all') ? (
                    <span className="col-span-full px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded text-sm font-medium text-emerald-700">
                      All Permissions
                    </span>
                  ) : (
                    AVAILABLE_PERMISSIONS.map((perm) => (
                      <label
                        key={perm}
                        className="flex items-center gap-2 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={role.permissions.includes(perm)}
                          onChange={() => handleRoleToggle(role.id, perm)}
                          disabled={role.id === '1'}
                          className="w-4 h-4 rounded"
                        />
                        <span className="text-sm text-gray-700">{perm}</span>
                      </label>
                    ))
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleSave}
          disabled={loading}
          className="flex items-center gap-2 px-6 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Save size={18} />
          {loading ? 'Saving...' : 'Save Changes'}
        </button>
        {successMessage && (
          <div className="flex items-center gap-2 text-emerald-700 text-sm">
            <CheckCircle size={18} />
            {successMessage}
          </div>
        )}
      </div>
    </div>
  );
}
