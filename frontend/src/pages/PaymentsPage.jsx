import React, { useEffect, useState } from 'react';
import { Wallet, Calculator, Printer, CheckCircle2, Plus } from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';

export default function PaymentsPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({ totalPaid: 0, totalPending: 0, count: 0 });
  const [artisans, setArtisans] = useState([]);
  const [openCreate, setOpenCreate] = useState(false);
  const [statement, setStatement] = useState(null);
  const [calcPreview, setCalcPreview] = useState(null);
  const [form, setForm] = useState({
    artisanId: '',
    completedUnits: 20,
    ratePerUnit: 55,
    bonusAmount: 0,
    workDescription: 'Handmade Eco-Bag Production Earnings',
    paymentMethod: 'upi',
  });

  const canManage = ['admin', 'production_manager'].includes(user?.role);

  const load = async () => {
    const [payData, artData] = await Promise.all([
      apiRequest('/payments'),
      canManage ? apiRequest('/artisans') : Promise.resolve([]),
    ]);
    setPayments(payData.payments || []);
    setSummary(payData.summary || { totalPaid: 0, totalPending: 0, count: 0 });
    setArtisans(artData);
    if (artData.length && !form.artisanId) {
      setForm((f) => ({ ...f, artisanId: artData[0]._id }));
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCalculateFromWork = async () => {
    if (!form.artisanId) return;
    const res = await apiRequest('/payments/calculate', {
      method: 'POST',
      body: JSON.stringify({ artisanId: form.artisanId }),
    });
    setCalcPreview(res);
    if (res.totalUnits > 0) {
      setForm((f) => ({
        ...f,
        completedUnits: res.totalUnits,
        ratePerUnit: res.averageRatePerUnit,
        workDescription: `Completed ${res.totalUnits} bags across ${res.breakdown.length} batch(es)`,
      }));
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    await apiRequest('/payments', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setOpenCreate(false);
    setCalcPreview(null);
    load();
  };

  const updatePaymentStatus = async (id, status) => {
    await apiRequest(`/payments/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Artisan Wage & Payment Management
          </h1>
          <p className="text-sm text-[#6B7280]">
            Transparent piece-rate earnings calculation, pending settlements, and printable wage statements
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={() => setOpenCreate(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Create Wage Payment
          </button>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Total Disbursed"
          value={`₹${summary.totalPaid.toLocaleString('en-IN')}`}
          icon={CheckCircle2}
          tone="forest"
        />
        <StatCard
          title="Pending Payouts"
          value={`₹${summary.totalPending.toLocaleString('en-IN')}`}
          icon={Wallet}
          tone="terracotta"
        />
        <StatCard title="Payment Statements" value={summary.count} icon={Calculator} tone="clay" />
      </div>

      <div className="earthy-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Payment #</th>
              <th className="px-4 py-3">Artisan</th>
              <th className="px-4 py-3">Work & Units</th>
              <th className="px-4 py-3">Amount (₹)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {payments.map((p) => (
              <tr key={p._id} className="hover:bg-[#F9FAFB]">
                <td className="px-4 py-3 font-semibold text-[#111827]">{p.paymentNumber}</td>
                <td className="px-4 py-3">
                  <div className="font-medium text-[#111827]">{p.artisan?.name}</div>
                  <div className="text-xs text-[#6B7280]">
                    {p.artisan?.artisanId} • {p.artisan?.village}
                  </div>
                </td>
                <td className="px-4 py-3 text-xs text-[#4B5563]">
                  <div>{p.workDescription}</div>
                  <div className="text-[#6B7280]">
                    {p.completedUnits} units × ₹{p.ratePerUnit}
                    {p.bonusAmount > 0 ? ` + ₹${p.bonusAmount} bonus` : ''}
                  </div>
                </td>
                <td className="px-4 py-3 font-bold text-[#111827]">₹{p.amount.toLocaleString('en-IN')}</td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                      p.status === 'paid'
                        ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                        : p.status === 'approved'
                        ? 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                        : 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <div className="inline-flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setStatement(p)}
                      className="btn-secondary px-2.5 py-1 text-xs"
                    >
                      Statement
                    </button>
                    {user?.role === 'admin' && p.status !== 'paid' && (
                      <button
                        type="button"
                        onClick={() => updatePaymentStatus(p._id, 'paid')}
                        className="btn-primary px-2.5 py-1 text-xs"
                      >
                        Mark Paid
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Calculate & Create Artisan Payment">
        <form onSubmit={handleCreate} className="space-y-4">
          <div className="flex items-end gap-2">
            <div className="flex-1">
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Artisan</label>
              <select
                value={form.artisanId}
                onChange={(e) => setForm({ ...form, artisanId: e.target.value })}
                className="earthy-input"
              >
                {artisans.map((a) => (
                  <option key={a._id} value={a._id}>
                    {a.name} ({a.artisanId})
                  </option>
                ))}
              </select>
            </div>
            <button type="button" onClick={handleCalculateFromWork} className="btn-secondary text-xs">
              <Calculator className="h-4 w-4" /> Auto-Calculate
            </button>
          </div>

          {calcPreview && (
            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs text-[#4B5563]">
              Found <strong>{calcPreview.totalUnits}</strong> completed units across{' '}
              {calcPreview.breakdown.length} completed batch(es). Suggested payout: ₹
              {calcPreview.estimatedTotalAmount.toLocaleString('en-IN')}.
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Completed Units</label>
              <input
                type="number"
                min={0}
                value={form.completedUnits}
                onChange={(e) => setForm({ ...form, completedUnits: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Rate/Unit (₹)</label>
              <input
                type="number"
                min={0}
                value={form.ratePerUnit}
                onChange={(e) => setForm({ ...form, ratePerUnit: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Bonus (₹)</label>
              <input
                type="number"
                min={0}
                value={form.bonusAmount}
                onChange={(e) => setForm({ ...form, bonusAmount: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Work Description</label>
            <input
              value={form.workDescription}
              onChange={(e) => setForm({ ...form, workDescription: e.target.value })}
              className="earthy-input"
            />
          </div>

          <div className="flex items-center justify-between rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-bold text-[#047857]">
            <span>Calculated Payout:</span>
            <span>
              ₹
              {(
                Number(form.completedUnits) * Number(form.ratePerUnit) +
                Number(form.bonusAmount || 0)
              ).toLocaleString('en-IN')}
            </span>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Statement
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!statement}
        onClose={() => setStatement(null)}
        title={`Artisan Payment Statement — ${statement?.paymentNumber || ''}`}
      >
        {statement && (
          <div className="space-y-4 text-xs">
            <div className="border-b border-[#E5E7EB] pb-3">
              <p className="font-editorial text-base font-bold text-[#111827]">
                RuralCraft 360 Artisan Wage Voucher
              </p>
              <p className="text-[#6B7280]">
                Artisan: <strong className="text-[#111827]">{statement.artisan?.name}</strong> (
                {statement.artisan?.artisanId}) • {statement.artisan?.village}
              </p>
            </div>
            <div className="space-y-1.5 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-[#4B5563]">
              <p>
                <strong>Work:</strong> {statement.workDescription}
              </p>
              <p>
                <strong>Units Completed:</strong> {statement.completedUnits} × ₹{statement.ratePerUnit}
              </p>
              <p>
                <strong>Bonus:</strong> ₹{statement.bonusAmount || 0}
              </p>
              <p>
                <strong>Method:</strong> {statement.paymentMethod?.toUpperCase()}
              </p>
              <p className="pt-2 text-base font-bold text-[#0F766E]">
                Net Payable: ₹{statement.amount.toLocaleString('en-IN')} ({statement.status.toUpperCase()})
              </p>
            </div>
            <div className="no-print flex justify-end">
              <button type="button" onClick={() => window.print()} className="btn-primary">
                <Printer className="h-4 w-4" /> Print Statement
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
