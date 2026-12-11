import React, { useEffect, useState } from 'react';
import { Plus, AlertTriangle, ArrowDownCircle, ArrowUpCircle, PackagePlus } from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';

export default function InventoryPage() {
  const [items, setItems] = useState([]);
  const [predictions, setPredictions] = useState(null);
  const [loading, setLoading] = useState(true);
  const [purchaseModal, setPurchaseModal] = useState(null);
  const [newMatOpen, setNewMatOpen] = useState(false);
  const [purchaseForm, setPurchaseForm] = useState({ quantity: 20, supplier: '', note: '' });
  const [matForm, setMatForm] = useState({
    name: '',
    category: 'fabric',
    unit: 'kg',
    unitCost: 120,
    reorderLevel: 15,
    initialStock: 25,
    supplierName: '',
  });
  const [message, setMessage] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [invData, predData] = await Promise.all([
        apiRequest('/inventory'),
        apiRequest('/inventory/predictions'),
      ]);
      setItems(invData);
      setPredictions(predData);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handlePurchase = async (e) => {
    e.preventDefault();
    await apiRequest('/inventory/purchase', {
      method: 'POST',
      body: JSON.stringify({
        materialId: purchaseModal.material._id,
        quantity: Number(purchaseForm.quantity),
        supplier: purchaseForm.supplier || purchaseModal.material.supplierName,
        note: purchaseForm.note,
      }),
    });
    setMessage(`Recorded purchase of ${purchaseForm.quantity} ${purchaseModal.material.unit} ${purchaseModal.material.name}.`);
    setPurchaseModal(null);
    load();
  };

  const handleCreateMaterial = async (e) => {
    e.preventDefault();
    await apiRequest('/materials', {
      method: 'POST',
      body: JSON.stringify(matForm),
    });
    setNewMatOpen(false);
    setMessage(`Added new raw material: ${matForm.name}.`);
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">Raw Material Inventory</h1>
          <p className="text-sm text-[#6B7280]">
            Track stock levels, record purchases, auto-deduct on production, and view upcoming order shortages
          </p>
        </div>
        <button type="button" onClick={() => setNewMatOpen(true)} className="btn-primary">
          <PackagePlus className="h-4 w-4" /> Add Raw Material
        </button>
      </div>

      {message && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          {message}
        </div>
      )}

      {predictions && predictions.items.some((p) => p.shortage > 0) && (
        <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#B91C1C]">
            <AlertTriangle className="h-5 w-5" />
            Smart Shortage Suggestions Based on Upcoming Orders
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {predictions.items
              .filter((p) => p.shortage > 0)
              .map((p) => (
                <div key={p.materialId} className="rounded-xl border border-[#FECACA] bg-white p-3 text-xs shadow-xs">
                  <p className="font-bold text-[#111827]">{p.materialName}</p>
                  <p className="mt-1 text-[#4B5563]">
                    Current stock: <strong>{p.currentStock} {p.unit}</strong> • Required:{' '}
                    <strong>{p.requiredStock} {p.unit}</strong>
                  </p>
                  <p className="mt-1 font-bold text-[#DC2626]">
                    Recommend ordering additional {p.shortage} {p.unit} (~₹
                    {p.estimatedRestockCost.toLocaleString('en-IN')})
                  </p>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="earthy-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Current Stock</th>
              <th className="px-4 py-3">Required (Orders)</th>
              <th className="px-4 py-3">Reorder Level</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#6B7280]">
                  Loading inventory...
                </td>
              </tr>
            ) : (
              items.map((inv) => {
                const mat = inv.material;
                if (!mat) return null;
                const req = inv.upcomingRequirement;
                return (
                  <tr key={inv._id} className="hover:bg-[#F9FAFB]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#111827]">{mat.name}</div>
                      <div className="text-xs text-[#6B7280]">
                        {mat.materialCode} • ₹{mat.unitCost}/{mat.unit}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-[#111827]">
                      {inv.currentStock} {mat.unit}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">
                      {req ? `${req.requiredStock} ${mat.unit}` : '0'}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6B7280]">
                      {mat.reorderLevel} {mat.unit}
                    </td>
                    <td className="px-4 py-3">
                      {req?.shortage > 0 ? (
                        <span className="rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-xs font-semibold text-[#DC2626]">
                          Shortage ({req.shortage} {mat.unit})
                        </span>
                      ) : inv.isLowStock ? (
                        <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-xs font-semibold text-[#B45309]">
                          Low Stock
                        </span>
                      ) : (
                        <span className="rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-semibold text-[#047857]">
                          Healthy
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#4B5563]">{mat.supplierName}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setPurchaseModal(inv);
                          setPurchaseForm({
                            quantity: req?.shortage > 0 ? Math.ceil(req.shortage + 10) : 20,
                            supplier: mat.supplierName,
                            note: 'Cooperative restock purchase',
                          });
                        }}
                        className="btn-secondary px-3 py-1.5 text-xs"
                      >
                        <Plus className="h-3.5 w-3.5" /> Record Purchase
                      </button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="earthy-card p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <ArrowUpCircle className="h-4 w-4 text-[#0F766E]" /> Recent Material Purchases
          </h3>
          <div className="space-y-2 text-xs">
            {items
              .flatMap((i) =>
                (i.purchaseHistory || []).map((p) => ({
                  ...p,
                  matName: i.material?.name,
                  unit: i.material?.unit,
                }))
              )
              .sort((a, b) => new Date(b.purchasedAt) - new Date(a.purchasedAt))
              .slice(0, 5)
              .map((p, idx) => (
                <div key={idx} className="flex justify-between rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-2">
                  <div>
                    <p className="font-semibold text-[#111827]">
                      +{p.quantity} {p.unit} {p.matName}
                    </p>
                    <p className="text-[#6B7280]">{p.supplier}</p>
                  </div>
                  <span className="font-semibold text-[#047857]">₹{p.totalCost?.toLocaleString('en-IN')}</span>
                </div>
              ))}
          </div>
        </div>

        <div className="earthy-card p-4">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#111827]">
            <ArrowDownCircle className="h-4 w-4 text-[#2563EB]" /> Recent Production Consumption
          </h3>
          <div className="space-y-2 text-xs">
            {items
              .flatMap((i) =>
                (i.consumptionHistory || []).map((c) => ({
                  ...c,
                  matName: i.material?.name,
                  unit: i.material?.unit,
                }))
              )
              .sort((a, b) => new Date(b.consumedAt) - new Date(a.consumedAt))
              .slice(0, 5)
              .map((c, idx) => (
                <div key={idx} className="flex justify-between rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-2">
                  <div>
                    <p className="font-semibold text-[#111827]">
                      -{c.quantity} {c.unit} {c.matName}
                    </p>
                    <p className="text-[#6B7280]">{c.note}</p>
                  </div>
                  <span className="font-medium text-[#2563EB]">{c.productionBatch}</span>
                </div>
              ))}
          </div>
        </div>
      </div>

      <Modal
        open={!!purchaseModal}
        onClose={() => setPurchaseModal(null)}
        title={`Record Purchase: ${purchaseModal?.material?.name || ''}`}
      >
        {purchaseModal && (
          <form onSubmit={handlePurchase} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Quantity ({purchaseModal.material.unit})
              </label>
              <input
                type="number"
                step="0.1"
                min="0.1"
                required
                value={purchaseForm.quantity}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Supplier</label>
              <input
                value={purchaseForm.supplier}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Note</label>
              <input
                value={purchaseForm.note}
                onChange={(e) => setPurchaseForm({ ...purchaseForm, note: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setPurchaseModal(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Add Stock
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={newMatOpen} onClose={() => setNewMatOpen(false)} title="Add New Raw Material">
        <form onSubmit={handleCreateMaterial} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Material Name</label>
            <input
              required
              value={matForm.name}
              onChange={(e) => setMatForm({ ...matForm, name: e.target.value })}
              className="earthy-input"
              placeholder="e.g. Organic Hemp Canvas"
            />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Unit</label>
              <select
                value={matForm.unit}
                onChange={(e) => setMatForm({ ...matForm, unit: e.target.value })}
                className="earthy-input"
              >
                <option value="kg">kg</option>
                <option value="meters">meters</option>
                <option value="pieces">pieces</option>
                <option value="liters">liters</option>
                <option value="spools">spools</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Unit Cost (₹)</label>
              <input
                type="number"
                required
                value={matForm.unitCost}
                onChange={(e) => setMatForm({ ...matForm, unitCost: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Reorder Level</label>
              <input
                type="number"
                required
                value={matForm.reorderLevel}
                onChange={(e) => setMatForm({ ...matForm, reorderLevel: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Opening Stock</label>
              <input
                type="number"
                value={matForm.initialStock}
                onChange={(e) => setMatForm({ ...matForm, initialStock: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Supplier</label>
              <input
                value={matForm.supplierName}
                onChange={(e) => setMatForm({ ...matForm, supplierName: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setNewMatOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Material
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
