'use client';

import { useState } from 'react';
import { Save, Copy, CheckCircle } from 'lucide-react';

export default function IntegrationsSettings() {
  const [settings, setSettings] = useState({
    publicKey: 'pk_live_1a2b3c4d5e6f7g8h',
    googleAnalyticsId: '',
    facebookPixelId: '',
    crmProvider: 'none',
    webhookEvents: ['event.created', 'booking.confirmed', 'payment.completed', 'ticket.issued'],
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    setCopiedKey('public');
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleWebhookToggle = (event: string) => {
    setSettings((prev) => ({
      ...prev,
      webhookEvents: prev.webhookEvents.includes(event)
        ? prev.webhookEvents.filter((e) => e !== event)
        : [...prev.webhookEvents, event],
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/integrations', {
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">API Keys</h3>
        <div className="space-y-4">
          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
            <p className="text-xs font-medium text-gray-600 uppercase mb-2">Public Key</p>
            <div className="flex items-center gap-2 bg-white p-2 rounded border border-gray-300">
              <code className="flex-1 text-sm font-mono text-gray-900">{settings.publicKey}</code>
              <button
                onClick={() => handleCopyKey(settings.publicKey)}
                className="p-1 hover:bg-gray-100 rounded transition-colors"
                title="Copy key"
              >
                {copiedKey === 'public' ? (
                  <CheckCircle size={16} className="text-emerald-600" />
                ) : (
                  <Copy size={16} className="text-gray-600" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Third-Party Services</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Google Analytics ID</label>
            <input
              type="text"
              value={settings.googleAnalyticsId}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  googleAnalyticsId: e.target.value,
                }))
              }
              placeholder="G-XXXXXXXXXX"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Facebook Pixel ID</label>
            <input
              type="text"
              value={settings.facebookPixelId}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  facebookPixelId: e.target.value,
                }))
              }
              placeholder="000000000000000"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">CRM Integration</label>
            <select
              value={settings.crmProvider}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  crmProvider: e.target.value,
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            >
              <option value="none">None</option>
              <option value="hubspot">HubSpot</option>
              <option value="salesforce">Salesforce</option>
              <option value="pipedrive">Pipedrive</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Webhooks</h3>
        <div className="space-y-3 text-sm">
          <p className="text-gray-700">Webhook events you can subscribe to:</p>
          <div className="space-y-2">
            {['event.created', 'booking.confirmed', 'payment.completed', 'ticket.issued'].map(
              (event) => (
                <label key={event} className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.webhookEvents.includes(event)}
                    onChange={() => handleWebhookToggle(event)}
                    className="w-4 h-4 rounded"
                  />
                  <span className="text-gray-700">{event}</span>
                </label>
              )
            )}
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
