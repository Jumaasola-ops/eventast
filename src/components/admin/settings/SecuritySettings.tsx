'use client';

import { useState } from 'react';
import { Save, CheckCircle } from 'lucide-react';

export default function SecuritySettings() {
  const [settings, setSettings] = useState({
    dataRetentionDays: 365,
    enforceHttps: true,
    enableAuditLogging: true,
    gdprEnforcement: true,
    requirePrivacyPolicy: false,
    enableCaptcha: false,
    enableFraudDetection: true,
    flagHighValueTransactions: false,
  });
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    try {
      setLoading(true);
      setSuccessMessage('');
      const response = await fetch('/api/admin/settings/security', {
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
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Data Protection</h3>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Data Retention (days)</label>
            <input
              type="number"
              value={settings.dataRetentionDays}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  dataRetentionDays: parseInt(e.target.value),
                }))
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
            />
          </div>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.enforceHttps}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  enforceHttps: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Enforce HTTPS only</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.enableAuditLogging}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  enableAuditLogging: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Enable audit logging</span>
          </label>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Compliance</h3>
        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.gdprEnforcement}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  gdprEnforcement: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">GDPR Enforcement</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.requirePrivacyPolicy}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  requirePrivacyPolicy: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Require privacy policy acceptance</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.enableCaptcha}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  enableCaptcha: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Enable CAPTCHA protection</span>
          </label>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Anti-Fraud</h3>
        <div className="space-y-4">
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.enableFraudDetection}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  enableFraudDetection: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Enable fraud detection</span>
          </label>
          <label className="flex items-center gap-3">
            <input
              type="checkbox"
              checked={settings.flagHighValueTransactions}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  flagHighValueTransactions: e.target.checked,
                }))
              }
              className="w-5 h-5 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Flag high-value transactions</span>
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
