'use client';

import { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

export default function TicketingSettings() {
  const [settings, setSettings] = useState({
    feeType: 'percentage',
    flatFee: 0,
    percentageFee: 5,
    allowPromoCodes: true,
    allowEarlyBird: true,
    allowTicketResale: false,
    qrCodeFormat: 'ast_format',
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/ticketing', {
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Ticket Fee Structure</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Fee Type</label>
            <select
              value={settings.feeType}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  feeType: e.target.value,
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            >
              <option value="flat">Flat Rate</option>
              <option value="percentage">Percentage</option>
              <option value="combined">Combined</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Flat Fee (KES)</label>
              <input
                type="number"
                value={settings.flatFee}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    flatFee: parseFloat(e.target.value),
                  }))
                }
                placeholder="0.00"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Percentage Fee (%)</label>
              <input
                type="number"
                value={settings.percentageFee}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    percentageFee: parseFloat(e.target.value),
                  }))
                }
                placeholder="0.00"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Discount & Promo Rules</h3>
        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.allowPromoCodes}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  allowPromoCodes: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Allow promo codes</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.allowEarlyBird}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  allowEarlyBird: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Allow early bird discounts</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.allowTicketResale}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  allowTicketResale: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Allow ticket resale</span>
          </label>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">QR Code Format</h3>
        <div className="space-y-4">
          <select
            value={settings.qrCodeFormat}
            onChange={(e) =>
              setSettings((prev) => ({
                ...prev,
                qrCodeFormat: e.target.value,
              }))
            }
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
          >
            <option value="ast_format">E_AST Format (Current)</option>
            <option value="long_format">Long Format</option>
            <option value="custom_format">Custom Format</option>
          </select>
          <p className="text-sm text-gray-600">Current format: E_AST_[TRANSACTION]_[RANDOM]</p>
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
