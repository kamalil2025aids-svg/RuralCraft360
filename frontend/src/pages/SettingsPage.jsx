import React, { useEffect, useState } from 'react';
import { Settings as SettingsIcon, Server, RotateCcw, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    village: user?.village || '',
    preferredLanguage: user?.preferredLanguage || 'ta-IN',
  });
  const [health, setHealth] = useState(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    apiRequest('/health').then(setHealth).catch(() => setHealth({ status: 'error', aiService: 'offline' }));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    const res = await apiRequest('/auth/preferences', {
      method: 'PATCH',
      body: JSON.stringify(form),
    });
    updateUserState(res.user);
    setMsg('Preferences saved successfully.');
    setTimeout(() => setMsg(''), 3000);
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all demo data back to initial seeded records?')) return;
    const res = await apiRequest('/seed/reset', { method: 'POST' });
    setMsg(res.message);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl font-bold text-[#111827]">
          Platform Settings & System Health
        </h1>
        <p className="text-sm text-[#6B7280]">
          Configure voice assistant language, profile details, and inspect backend/AI service status
        </p>
      </div>

      {msg && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          <CheckCircle2 className="h-4 w-4" />
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSave} className="earthy-card space-y-4 p-5">
          <h2 className="flex items-center gap-2 font-editorial text-base font-bold text-[#111827]">
            <SettingsIcon className="h-4 w-4 text-[#0F766E]" /> Profile & Voice Preferences
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Full Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="earthy-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Phone</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Village / Hub</label>
              <input
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Default Voice Assistant Language
            </label>
            <select
              value={form.preferredLanguage}
              onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })}
              className="earthy-input"
            >
              <option value="ta-IN">தமிழ்</option>
              <option value="en-IN">English</option>
            </select>
          </div>
          <button type="submit" className="btn-primary">
            Save Preferences
          </button>
        </form>

        <div className="space-y-4">
          <div className="earthy-card space-y-3 p-5">
            <h2 className="flex items-center gap-2 font-editorial text-base font-bold text-[#111827]">
              <Server className="h-4 w-4 text-[#0F766E]" /> Microservices Status
            </h2>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5">
                <span className="font-medium text-[#374151]">ERP Core Service</span>
                <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 font-bold text-[#047857]">
                  {health?.status === 'ok' ? 'Connected' : 'Checking...'}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] px-3 py-2.5">
                <span className="font-medium text-[#374151]">AI & Voice Engine</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-bold ${
                    health?.aiService === 'online'
                      ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                      : 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                  }`}
                >
                  {health?.aiService === 'online' ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          </div>

          {user?.role === 'admin' && (
            <div className="earthy-card space-y-3 p-5">
              <h3 className="text-sm font-bold text-[#111827]">Sample Data Management</h3>
              <p className="text-xs text-[#6B7280]">
                Restore the workspace to its initial handmade eco-friendly bags sample records.
              </p>
              <button type="button" onClick={handleResetDemo} className="btn-danger text-xs">
                <RotateCcw className="h-3.5 w-3.5" /> Reset Sample Data
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
