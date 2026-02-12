'use client';

import { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

export default function PaymentsSettings() {
  const [settings, setSettings] = useState({
    enabledGateways: ['M-Pesa', 'Paystack'],
    platformCommission: 5,
    minimumPayout: 1000,
    payoutSchedule: 'weekly',
    vatRate: 16,
    taxIncludedInPrice: true,
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleGatewayToggle = (gateway: string) => {
    setSettings((prev) => ({
      ...prev,
      enabledGateways: prev.enabledGateways.includes(gateway)
        ? prev.enabledGateways.filter((g) => g !== gateway)
        : [...prev.enabledGateways, gateway],
    }));
  };

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/payments', {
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Payment Gateways</h3>
        <div className="space-y-3">
          {['M-Pesa', 'Paystack', 'PayPal', 'Stripe'].map((gateway) => (
            <label
              key={gateway}
              className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50"
            >
              <input
                type="checkbox"
                checked={settings.enabledGateways.includes(gateway)}
                onChange={() => handleGatewayToggle(gateway)}
                className="w-5 h-5 rounded"
              />
              <span className="font-medium text-gray-900">{gateway}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Commission & Payouts</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Platform Commission (%)</label>
            <input
              type="number"
              value={settings.platformCommission}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  platformCommission: parseFloat(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Minimum Payout (KES)</label>
            <input
              type="number"
              value={settings.minimumPayout}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  minimumPayout: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Payout Schedule</label>
            <select
              value={settings.payoutSchedule}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  payoutSchedule: e.target.value,
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Taxation</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">VAT Rate (%)</label>
            <input
              type="number"
              value={settings.vatRate}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  vatRate: parseFloat(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.taxIncludedInPrice}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  taxIncludedInPrice: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Include tax in ticket price</span>
          </label>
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
