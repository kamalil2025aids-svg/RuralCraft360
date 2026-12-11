import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plus, QrCode, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

export default function ProductionPage() {
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [products, setProducts] = useState([]);
  const [artisans, setArtisans] = useState([]);
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [openCreate, setOpenCreate] = useState(false);
  const [editBatch, setEditBatch] = useState(null);
  const [warnings, setWarnings] = useState([]);
  const [form, setForm] = useState({
    productId: '',
    targetQuantity: 25,
    targetDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    assignedArtisans: [],
    status: 'in_progress',
    notes: '',
  });

  const load = async () => {
    setLoading(true);
    try {
      const [b, p, a] = await Promise.all([
        apiRequest(`/production?status=${statusFilter}`),
        apiRequest('/products'),
        apiRequest('/artisans'),
      ]);
      setBatches(b);
      setProducts(p);
      setArtisans(a);
      if (p.length && !form.productId) {
        setForm((f) => ({ ...f, productId: p[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, [statusFilter]);

  const handleCreate = async (e) => {
    e.preventDefault();
    const res = await apiRequest('/production', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setWarnings(res.materialWarnings || []);
    setOpenCreate(false);
    load();
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    const res = await apiRequest(`/production/${editBatch._id}`, {
      method: 'PUT',
      body: JSON.stringify({
        status: editBatch.status,
        completedQuantity: Number(editBatch.completedQuantity),
        notes: editBatch.notes,
      }),
    });
    setWarnings(res.materialWarnings || []);
    setEditBatch(null);
    load();
  };

  const canManage = ['admin', 'production_manager'].includes(user?.role);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Production Planning & Batches
          </h1>
          <p className="text-sm text-[#6B7280]">
            Assign batches to artisans, monitor progress, and auto-deduct raw materials
          </p>
        </div>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="earthy-input w-auto"
          >
            <option value="all">All Batches</option>
            <option value="planned">Planned</option>
            <option value="in_progress">In Progress</option>
            <option value="quality_check">Quality Check</option>
            <option value="completed">Completed</option>
          </select>
          {canManage && (
            <button type="button" onClick={() => setOpenCreate(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> New Production Plan
            </button>
          )}
        </div>
      </div>

      {warnings.length > 0 && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#B91C1C]">
          <p className="flex items-center gap-1.5 font-bold">
            <AlertTriangle className="h-4 w-4" /> Material Deduction Warnings:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {warnings.map((w, i) => (
              <li key={i}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#6B7280]">Loading production batches...</div>
      ) : (
        <StaggerGrid className="grid gap-4 md:grid-cols-2">
          {batches.map((b) => {
            const pct = Math.min(100, Math.round((b.completedQuantity / Math.max(1, b.targetQuantity)) * 100));
            return (
              <StaggerItem key={b._id}>
                <div className="earthy-card h-full space-y-3 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-semibold text-[#0F766E]">{b.batchNumber}</span>
                      <h3 className="font-editorial text-lg font-bold text-[#111827]">{b.product?.name}</h3>
                      <p className="text-xs text-[#6B7280]">
                        {b.manufacturingVillage} • {b.artisanGroupName}
                      </p>
                    </div>
                    <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold capitalize text-[#047857]">
                      {b.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div>
                    <div className="mb-1 flex justify-between text-xs font-medium text-[#4B5563]">
                      <span>
                        Progress: {b.completedQuantity} / {b.targetQuantity} units
                      </span>
                      <span className="font-semibold text-[#111827]">{pct}%</span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#E5E7EB]">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                        className="h-full rounded-full bg-gradient-to-r from-[#0F766E] to-[#10B981]"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {b.assignedArtisans?.map((a) => (
                      <span
                        key={a._id}
                        className="rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] px-2.5 py-1 text-[#374151]"
                      >
                        {a.name} ({a.artisanId})
                      </span>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#F3F4F6] pt-3 text-xs">
                    <div className="flex items-center gap-2 text-[#6B7280]">
                      {b.materialsDeducted && (
                        <span className="inline-flex items-center gap-1 font-medium text-[#047857]">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Materials deducted
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Link
                        to={`/qr-tracking?code=${encodeURIComponent(b.qrCodeId)}`}
                        className="btn-secondary px-2.5 py-1.5 text-xs"
                      >
                        <QrCode className="h-3.5 w-3.5" /> QR Code
                      </Link>
                      <button
                        type="button"
                        onClick={() => setEditBatch({ ...b })}
                        className="btn-primary px-3 py-1.5 text-xs"
                      >
                        Update Progress
                      </button>
                    </div>
                  </div>
                </div>
              </StaggerItem>
            );
          })}
        </StaggerGrid>
      )}

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Create Production Plan">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Bag Product</label>
            <select
              value={form.productId}
              onChange={(e) => setForm({ ...form, productId: e.target.value })}
              className="earthy-input"
            >
              {products.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} (₹{p.unitPrice})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Target Units</label>
              <input
                type="number"
                min={1}
                required
                value={form.targetQuantity}
                onChange={(e) => setForm({ ...form, targetQuantity: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Initial Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="earthy-input"
              >
                <option value="planned">Planned</option>
                <option value="in_progress">In Progress (Deduct Stock)</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Target Date</label>
              <input
                type="date"
                required
                value={form.targetDate}
                onChange={(e) => setForm({ ...form, targetDate: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Assign Artisans</label>
            <div className="max-h-36 space-y-1 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2.5">
              {artisans.map((a) => (
                <label key={a._id} className="flex items-center gap-2 text-xs text-[#111827]">
                  <input
                    type="checkbox"
                    checked={form.assignedArtisans.includes(a._id)}
                    onChange={(e) => {
                      if (e.target.checked)
                        setForm({ ...form, assignedArtisans: [...form.assignedArtisans, a._id] });
                      else
                        setForm({
                          ...form,
                          assignedArtisans: form.assignedArtisans.filter((id) => id !== a._id),
                        });
                    }}
                  />
                  {a.name} ({a.artisanId}) — {a.village}
                </label>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenCreate(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Batch
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={!!editBatch}
        onClose={() => setEditBatch(null)}
        title={`Update Batch ${editBatch?.batchNumber || ''}`}
      >
        {editBatch && (
          <form onSubmit={handleUpdate} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#374151]">
                  Completed Units (Max {editBatch.targetQuantity})
                </label>
                <input
                  type="number"
                  min={0}
                  max={editBatch.targetQuantity}
                  value={editBatch.completedQuantity}
                  onChange={(e) => setEditBatch({ ...editBatch, completedQuantity: e.target.value })}
                  className="earthy-input"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#374151]">Status</label>
                <select
                  value={editBatch.status}
                  onChange={(e) => setEditBatch({ ...editBatch, status: e.target.value })}
                  className="earthy-input"
                >
                  <option value="planned">Planned</option>
                  <option value="in_progress">In Progress</option>
                  <option value="quality_check">Quality Check</option>
                  <option value="completed">Completed</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Notes</label>
              <textarea
                rows={2}
                value={editBatch.notes || ''}
                onChange={(e) => setEditBatch({ ...editBatch, notes: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditBatch(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Save Progress
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
