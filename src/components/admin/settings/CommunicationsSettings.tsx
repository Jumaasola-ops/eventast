'use client';

import { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

export default function CommunicationsSettings() {
  const [settings, setSettings] = useState({
    smtpHost: 'smtp.gmail.com',
    smtpPort: 587,
    fromEmail: 'noreply@eventast.co.ke',
    smsGatewayEnabled: false,
    whatsappApiEnabled: false,
    pushNotificationsEnabled: false,
    eventReminderDays: 1,
    ticketConfirmationDelay: 0,
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/communications', {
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
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Email Configuration</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">SMTP Host</label>
            <input
              type="text"
              value={settings.smtpHost}
              onChange={(e) =>
                setSettings((prev) => ({ ...prev, smtpHost: e.target.value }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">SMTP Port</label>
              <input
                type="number"
                value={settings.smtpPort}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    smtpPort: parseInt(e.target.value),
                  }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Email</label>
              <input
                type="email"
                value={settings.fromEmail}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, fromEmail: e.target.value }))
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Integrations</h3>
        <div className="space-y-3">
          {[
            { id: 'smsGatewayEnabled', label: 'SMS Gateway' },
            { id: 'whatsappApiEnabled', label: 'WhatsApp API' },
            { id: 'pushNotificationsEnabled', label: 'Push Notifications' },
          ].map((service) => (
            <label
              key={service.id}
              className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50"
            >
              <input
                type="checkbox"
                checked={settings[service.id as keyof typeof settings] as boolean}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    [service.id]: e.target.checked,
                  }))
                }
                className="w-5 h-5 rounded"
              />
              <span className="font-medium text-gray-900">{service.label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Notification Timing</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Event Reminder (days before)</label>
            <input
              type="number"
              value={settings.eventReminderDays}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  eventReminderDays: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Ticket Confirmation Delay (minutes)</label>
            <input
              type="number"
              value={settings.ticketConfirmationDelay}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  ticketConfirmationDelay: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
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
