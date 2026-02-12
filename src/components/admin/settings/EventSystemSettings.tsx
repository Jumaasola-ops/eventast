'use client';

import { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

interface EventSystemSettingsState {
  eventApprovalWorkflow: 'auto' | 'manual';
  eventVisibility: 'public' | 'private' | 'invite-only';
  maxTicketsPerEvent: number;
  refundPolicyDays: number;
  allowEventCancellation: boolean;
  allowOverbooking: boolean;
  overbookingPercentage: number;
  eventCategories: string[];
}

export default function EventSystemSettings() {
  const [settings, setSettings] = useState<EventSystemSettingsState>({
    eventApprovalWorkflow: 'auto',
    eventVisibility: 'public',
    maxTicketsPerEvent: 10000,
    refundPolicyDays: 7,
    allowEventCancellation: true,
    allowOverbooking: false,
    overbookingPercentage: 0,
    eventCategories: [
      'Conference',
      'Concert',
      'Workshop',
      'Festival',
      'Meetup',
      'Webinar',
      'Sports',
      'Other',
    ],
  });

  const [newCategory, setNewCategory] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAddCategory = () => {
    if (newCategory && !settings.eventCategories.includes(newCategory)) {
      setSettings((prev) => ({
        ...prev,
        eventCategories: [...prev.eventCategories, newCategory],
      }));
      setNewCategory('');
    }
  };

  const handleRemoveCategory = (_: string) => {
    setSettings((prev) => ({
      ...prev,
      eventCategories: prev.eventCategories.filter((c) => c !== _),
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/events', {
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
      {/* Event Approval */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Creation & Approval</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Approval Workflow
            </label>
            <div className="space-y-2">
              <label className="flex items-center gap-3 cursor-pointer p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <input
                  type="radio"
                  name="workflow"
                  value="auto"
                  checked={settings.eventApprovalWorkflow === 'auto'}
                  onChange={(_e) =>
                    setSettings((prev) => ({
                      ...prev,
                      eventApprovalWorkflow: 'auto',
                    }))
                  }
                  className="w-4 h-4"
                />
                <div>
                  <p className="font-medium text-gray-900">Auto-Approve</p>
                  <p className="text-sm text-gray-500">Events are immediately published</p>
                </div>
              </label>
              <label className="flex items-center gap-3 cursor-pointer p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <input
                  type="radio"
                  name="workflow"
                  value="manual"
                  checked={settings.eventApprovalWorkflow === 'manual'}
                  onChange={(_e) =>
                    setSettings((prev) => ({
                      ...prev,
                      eventApprovalWorkflow: 'manual',
                    }))
                  }
                  className="w-4 h-4"
                />
                <div>
                  <p className="font-medium text-gray-900">Manual Review</p>
                  <p className="text-sm text-gray-500">Admin must approve each event</p>
                </div>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Default Visibility
            </label>
            <select
              value={settings.eventVisibility}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  eventVisibility: e.target.value as any,
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            >
              <option value="public">Public</option>
              <option value="private">Private</option>
              <option value="invite-only">Invite Only</option>
            </select>
          </div>
        </div>
      </div>

      {/* Ticketing Rules */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ticketing Rules</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Tickets Per Event
            </label>
            <input
              type="number"
              value={settings.maxTicketsPerEvent}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  maxTicketsPerEvent: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Refund Policy (Days)
            </label>
            <input
              type="number"
              value={settings.refundPolicyDays}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  refundPolicyDays: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <p className="text-xs text-gray-500 mt-1">
              Duration after event during which refunds are allowed
            </p>
          </div>
        </div>
      </div>

      {/* Cancellation & Overbooking */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Policies</h3>
        <div className="space-y-4">
          <label className="flex items-center gap-3 p-3 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={settings.allowEventCancellation}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  allowEventCancellation: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <div>
              <p className="text-sm font-medium text-blue-900">Allow Event Cancellation</p>
              <p className="text-xs text-blue-700">Organizers can cancel events</p>
            </div>
          </label>

          {/* Overbooking */}
          <div className="p-4 border border-gray-200 rounded-lg space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.allowOverbooking}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    allowOverbooking: e.target.checked,
                  }))
                }
                className="w-5 h-5 rounded"
              />
              <p className="text-sm font-medium text-gray-900">Allow Overbooking</p>
            </label>

            {settings.allowOverbooking && (
              <div className="ml-8">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Overbooking Percentage
                </label>
                <input
                  type="number"
                  value={settings.overbookingPercentage}
                  onChange={(_e) =>
                    setSettings((prev) => ({
                      ...prev,
                      overbookingPercentage: parseFloat(_e.target.value),
                    }))
                  }
                  min="0"
                  max="100"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                />
                <p className="text-xs text-gray-500 mt-1">Percentage above capacity allowed</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Categories */}
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Event Categories</h3>
        <div className="space-y-4">
          <div className="flex gap-2">
            <input
              type="text"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleAddCategory()}
              placeholder="Add new category..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
            <button
              onClick={handleAddCategory}
              className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors"
            >
              Add
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {settings.eventCategories.map((category) => (
              <div
                key={category}
                className="flex items-center gap-2 px-3 py-1.5 bg-emerald-50 border border-emerald-200 rounded-full"
              >
                <span className="text-sm font-medium text-emerald-700">{category}</span>
                <button
                  onClick={() => handleRemoveCategory(category)}
                  className="text-emerald-600 hover:text-emerald-700 font-bold"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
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
