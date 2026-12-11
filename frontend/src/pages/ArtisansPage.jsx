import React, { useEffect, useState } from 'react';
import { Plus, Phone, MapPin, Award, Wallet, ClipboardList } from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';

export default function ArtisansPage() {
  const [artisans, setArtisans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    phone: '',
    village: '',
    craftGroup: '',
    skills: 'Jute Weaving, Bag Stitching',
    dailyRate: 460,
  });

  const load = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/artisans');
      setArtisans(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await apiRequest('/artisans', {
      method: 'POST',
      body: JSON.stringify(form),
    });
    setOpenAdd(false);
    setForm({
      name: '',
      phone: '',
      village: '',
      craftGroup: '',
      skills: 'Jute Weaving, Bag Stitching',
      dailyRate: 460,
    });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">Rural Artisans Directory</h1>
          <p className="text-sm text-[#6B7280]">
            Manage village craftspeople, skills, assigned production tasks, attendance, and earnings
          </p>
        </div>
        <button type="button" onClick={() => setOpenAdd(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> Register Artisan
        </button>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#6B7280]">Loading artisan profiles...</div>
      ) : (
        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {artisans.map((art) => (
            <StaggerItem key={art._id}>
              <div className="earthy-card flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex items-center gap-3.5">
                    <img
                      src={art.profilePhoto || '/artisans/art-101.jpg'}
                      alt={art.name}
                      className="h-16 w-16 rounded-2xl border border-[#E5E7EB] object-cover shadow-xs"
                    />
                    <div>
                      <span className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-bold text-[#047857]">
                        {art.artisanId}
                      </span>
                      <h3 className="mt-1 font-editorial text-base font-bold text-[#111827]">{art.name}</h3>
                      <p className="text-xs text-[#6B7280]">{art.craftGroup}</p>
                    </div>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-[#4B5563]">
                    <p className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                      {art.village}
                    </p>
                    <p className="flex items-center gap-2">
                      <Phone className="h-3.5 w-3.5 text-[#2563EB]" />
                      {art.phone}
                    </p>
                    <p className="flex items-center gap-2">
                      <Award className="h-3.5 w-3.5 text-[#D97706]" />
                      {art.skills?.join(', ')}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] p-2.5 text-center text-xs">
                    <div>
                      <p className="text-[#6B7280]">Present</p>
                      <p className="font-bold text-[#111827]">{art.attendanceSummary?.presentDays || 0}d</p>
                    </div>
                    <div>
                      <p className="text-[#6B7280]">Completed</p>
                      <p className="font-bold text-[#111827]">{art.completedUnits || 0} bags</p>
                    </div>
                    <div>
                      <p className="text-[#6B7280]">Earnings</p>
                      <p className="font-bold text-[#047857]">
                        ₹{(art.earningsSummary?.totalEarnings || 0).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setSelected(art)}
                  className="btn-secondary mt-4 w-full text-xs"
                >
                  View Tasks & Payment History
                </button>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={`${selected?.name || ''} (${selected?.artisanId || ''})`}
        maxWidth="max-w-2xl"
      >
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="flex flex-wrap gap-4 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <div>
                <span className="text-[#6B7280]">Village:</span>{' '}
                <strong className="text-[#111827]">{selected.village}</strong>
              </div>
              <div>
                <span className="text-[#6B7280]">Paid Total:</span>{' '}
                <strong className="text-[#047857]">
                  ₹{selected.earningsSummary?.totalPaid?.toLocaleString('en-IN')}
                </strong>
              </div>
              <div>
                <span className="text-[#6B7280]">Pending Payout:</span>{' '}
                <strong className="text-[#DC2626]">
                  ₹{selected.earningsSummary?.pendingEarnings?.toLocaleString('en-IN')}
                </strong>
              </div>
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
                <ClipboardList className="h-4 w-4 text-[#0F766E]" /> Assigned & Completed Batches
              </h4>
              {selected.assignedTasks?.length === 0 ? (
                <p className="text-[#6B7280]">No production batches assigned yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.assignedTasks?.map((t) => (
                    <div key={t._id} className="flex justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2.5">
                      <span>
                        <strong>{t.batchNumber}</strong> — {t.productName}
                      </span>
                      <span className="text-[#4B5563]">
                        {t.completedQuantity}/{t.targetQuantity} units ({t.status.replace('_', ' ')})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <h4 className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-[#111827]">
                <Wallet className="h-4 w-4 text-[#047857]" /> Payment History
              </h4>
              {selected.earningsSummary?.paymentHistory?.length === 0 ? (
                <p className="text-[#6B7280]">No payment records yet.</p>
              ) : (
                <div className="space-y-2">
                  {selected.earningsSummary?.paymentHistory?.map((p) => (
                    <div key={p._id} className="flex justify-between rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2.5">
                      <div>
                        <p className="font-semibold text-[#111827]">{p.paymentNumber}</p>
                        <p className="text-[#6B7280]">{p.workDescription}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#047857]">₹{p.amount.toLocaleString('en-IN')}</p>
                        <p className="capitalize text-[#6B7280]">{p.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Register New Rural Artisan">
        <form onSubmit={handleAdd} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Full Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="earthy-input"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Phone</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Village</label>
              <input
                required
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Skills (comma separated)</label>
            <input
              value={form.skills}
              onChange={(e) => setForm({ ...form, skills: e.target.value })}
              className="earthy-input"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpenAdd(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Register Artisan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
