import React, { useEffect, useState } from 'react';
import { Plus, MapPin, Clock, IndianRupee } from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';
import DemoBadge from '../components/DemoBadge';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';

export default function ProductsPage() {
  const { user } = useAuth();
  const [products, setProducts] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openAdd, setOpenAdd] = useState(false);
  const [form, setForm] = useState({
    name: '',
    unitPrice: 220,
    laborRatePerUnit: 50,
    craftTimeHours: 1.5,
    manufacturingVillage: 'Chettinad',
    description: '',
    materialId: '',
    quantityPerUnit: 0.5,
  });

  const load = async () => {
    setLoading(true);
    try {
      const [prods, mats] = await Promise.all([apiRequest('/products'), apiRequest('/materials')]);
      setProducts(prods);
      setMaterials(mats);
      if (mats.length && !form.materialId) {
        setForm((f) => ({ ...f, materialId: mats[0]._id }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    await apiRequest('/products', {
      method: 'POST',
      body: JSON.stringify({
        ...form,
        materialsRequired: form.materialId
          ? [{ material: form.materialId, quantityPerUnit: Number(form.quantityPerUnit) }]
          : [],
      }),
    });
    setOpenAdd(false);
    setForm({ ...form, name: '', description: '' });
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Handmade Eco-Friendly Bags Catalog
          </h1>
          <p className="text-sm text-[#6B7280]">
            Studio product portfolio with per-unit raw material recipes & fair artisan wage rates
          </p>
        </div>
        {['admin', 'production_manager'].includes(user?.role) && (
          <button type="button" onClick={() => setOpenAdd(true)} className="btn-primary">
            <Plus className="h-4 w-4" /> Add Bag Product
          </button>
        )}
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-[#6B7280]">Loading product catalog...</div>
      ) : (
        <StaggerGrid className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((prod) => (
            <StaggerItem key={prod._id}>
              <div className="earthy-card h-full overflow-hidden">
                <div className="relative h-56 bg-[#F3F4F6]">
                  <img
                    src={prod.imageUrl || '/products/jute-shopping-bag.jpg'}
                    alt={prod.name}
                    className="h-full w-full object-cover transition duration-500 hover:scale-105"
                  />
                  <div className="absolute left-3 top-3">
                    <DemoBadge label={prod.productCode} />
                  </div>
                  <div className="absolute right-3 top-3 rounded-xl bg-[#0F766E] px-3 py-1 text-sm font-bold text-white shadow">
                    ₹{prod.unitPrice}
                  </div>
                </div>

                <div className="space-y-3 p-5">
                  <div>
                    <h3 className="font-editorial text-lg font-bold text-[#111827]">{prod.name}</h3>
                    <p className="mt-1 text-xs text-[#6B7280]">{prod.description}</p>
                  </div>

                  <div className="flex flex-wrap gap-3 text-xs text-[#4B5563]">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-[#0F766E]" />
                      {prod.manufacturingVillage}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#2563EB]" />
                      {prod.craftTimeHours} hrs
                    </span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#047857]">
                      <IndianRupee className="h-3.5 w-3.5" />
                      Artisan Pay: ₹{prod.laborRatePerUnit}/unit
                    </span>
                  </div>

                  <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs">
                    <p className="font-semibold text-[#374151]">Materials per Bag:</p>
                    <ul className="mt-1 space-y-0.5 text-[#6B7280]">
                      {prod.materialsRequired?.map((m, idx) => (
                        <li key={idx}>
                          • {m.materialName}: {m.quantityPerUnit} {m.unit}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </StaggerItem>
          ))}
        </StaggerGrid>
      )}

      <Modal open={openAdd} onClose={() => setOpenAdd(false)} title="Add Eco-Friendly Bag Product">
        <form onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Product Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="earthy-input"
              placeholder="e.g. Kalamkari Sling Bag"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Price (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={form.unitPrice}
                onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Artisan Pay (₹)</label>
              <input
                type="number"
                required
                min={1}
                value={form.laborRatePerUnit}
                onChange={(e) => setForm({ ...form, laborRatePerUnit: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Village</label>
              <input
                value={form.manufacturingVillage}
                onChange={(e) => setForm({ ...form, manufacturingVillage: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Primary Material</label>
              <select
                value={form.materialId}
                onChange={(e) => setForm({ ...form, materialId: e.target.value })}
                className="earthy-input"
              >
                {materials.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.unit})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Qty per Unit</label>
              <input
                type="number"
                step="0.05"
                min="0.05"
                value={form.quantityPerUnit}
                onChange={(e) => setForm({ ...form, quantityPerUnit: e.target.value })}
                className="earthy-input"
              />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="earthy-input"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpenAdd(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Product
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
