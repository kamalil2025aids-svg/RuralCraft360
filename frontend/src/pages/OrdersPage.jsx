import React, { useEffect, useState } from 'react';
import {
  Plus,
  Search,
  Trash2,
  Factory,
  FileText,
  Edit3,
  Printer,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest } from '../services/api';
import Modal from '../components/Modal';
import DemoBadge from '../components/DemoBadge';

const STATUS_BADGE = {
  pending: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
  in_production: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
  quality_check: 'bg-[#F5F3FF] text-[#6D28D9] border border-[#DDD6FE]',
  completed: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
  cancelled: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
};

export default function OrdersPage() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [artisans, setArtisans] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [editOrder, setEditOrder] = useState(null);
  const [invoiceOrder, setInvoiceOrder] = useState(null);
  const [assignOrder, setAssignOrder] = useState(null);
  const [selectedArtisans, setSelectedArtisans] = useState([]);

  const [form, setForm] = useState({
    customerId: '',
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    priority: 'normal',
    notes: '',
    items: [{ productId: '', quantity: 10 }],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ordData, custData, prodData, artData] = await Promise.all([
        apiRequest(`/orders?status=${statusFilter}&search=${encodeURIComponent(search)}`),
        apiRequest('/customers'),
        apiRequest('/products'),
        apiRequest('/artisans'),
      ]);
      setOrders(ordData);
      setCustomers(custData);
      setProducts(prodData);
      setArtisans(artData);
      if (!form.customerId && custData.length) {
        setForm((f) => ({
          ...f,
          customerId: custData[0]._id,
          items: [{ productId: prodData[0]?._id || '', quantity: 10 }],
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleCreateOrder = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/orders', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setCreateOpen(false);
      showToast('Customer order created successfully.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateOrder = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/orders/${editOrder._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: editOrder.status,
          paymentStatus: editOrder.paymentStatus,
          priority: editOrder.priority,
          notes: editOrder.notes,
        }),
      });
      setEditOrder(null);
      showToast('Order updated.');
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteOrder = async (id, orderNum) => {
    if (!window.confirm(`Delete order ${orderNum}?`)) return;
    try {
      await apiRequest(`/orders/${id}`, { method: 'DELETE' });
      showToast(`Deleted order ${orderNum}`);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAssignProduction = async (e) => {
    e.preventDefault();
    try {
      const res = await apiRequest(`/orders/${assignOrder._id}/assign-production`, {
        method: 'POST',
        body: JSON.stringify({
          assignedArtisans: selectedArtisans,
          targetDate: assignOrder.dueDate,
        }),
      });
      setAssignOrder(null);
      setSelectedArtisans([]);
      showToast(res.message);
      loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">Customer Order Management</h1>
          <p className="text-sm text-[#6B7280]">
            Create orders, assign production batches, track fulfillment, and print invoices
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="btn-primary">
          <Plus className="h-4 w-4" /> New Customer Order
        </button>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          <CheckCircle2 className="h-4 w-4" />
          {toast}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      <div className="earthy-card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9CA3AF]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && loadData()}
            placeholder="Search order #, customer, or bag..."
            className="earthy-input pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="earthy-input w-auto"
        >
          <option value="all">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="in_production">In Production</option>
          <option value="quality_check">Quality Check</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
        <button type="button" onClick={loadData} className="btn-secondary">
          Apply
        </button>
      </div>

      <div className="earthy-card overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] text-xs font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Items</th>
              <th className="px-4 py-3">Total (₹)</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Due Date</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#6B7280]">
                  Loading orders...
                </td>
              </tr>
            ) : orders.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[#6B7280]">
                  No orders found.
                </td>
              </tr>
            ) : (
              orders.map((ord) => (
                <tr key={ord._id} className="hover:bg-[#F9FAFB]">
                  <td className="px-4 py-3 font-semibold text-[#111827]">
                    <div>{ord.orderNumber}</div>
                    <span className="text-[11px] font-normal text-[#6B7280]">{ord.invoiceNumber}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-[#111827]">{ord.customer?.name}</div>
                    <div className="text-xs text-[#6B7280]">
                      {ord.customer?.city} • {ord.customer?.phone}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">
                    {ord.items.map((it, idx) => (
                      <div key={idx}>
                        {it.quantity}× {it.productName}
                      </div>
                    ))}
                  </td>
                  <td className="px-4 py-3 font-semibold text-[#111827]">
                    ₹{ord.totalAmount.toLocaleString('en-IN')}
                    <div className="text-[11px] font-normal capitalize text-[#6B7280]">
                      {ord.paymentStatus}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${
                        STATUS_BADGE[ord.status] || ''
                      }`}
                    >
                      {ord.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#4B5563]">
                    {new Date(ord.dueDate).toLocaleDateString('en-IN')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAssignOrder(ord)}
                        title="Assign to Production"
                        className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#0F766E] hover:bg-[#F0FDFA]"
                      >
                        <Factory className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInvoiceOrder(ord)}
                        title="View Invoice"
                        className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#2563EB] hover:bg-[#EFF6FF]"
                      >
                        <FileText className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditOrder({ ...ord })}
                        title="Edit Order"
                        className="rounded-lg border border-[#E5E7EB] bg-white p-1.5 text-[#4B5563] hover:bg-[#F3F4F6]"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteOrder(ord._id, ord.orderNumber)}
                        title="Delete Order"
                        className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] p-1.5 text-[#DC2626] hover:bg-[#FEE2E2]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Create New Customer Order">
        <form onSubmit={handleCreateOrder} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Customer</label>
            <select
              required
              value={form.customerId}
              onChange={(e) => setForm({ ...form, customerId: e.target.value })}
              className="earthy-input"
            >
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.city})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#374151]">Order Items</label>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    items: [...form.items, { productId: products[0]?._id || '', quantity: 5 }],
                  })
                }
                className="text-xs font-semibold text-[#0F766E] hover:underline"
              >
                + Add Product Row
              </button>
            </div>
            {form.items.map((item, idx) => (
              <div key={idx} className="flex gap-2">
                <select
                  value={item.productId}
                  onChange={(e) => {
                    const next = [...form.items];
                    next[idx].productId = e.target.value;
                    setForm({ ...form, items: next });
                  }}
                  className="earthy-input flex-1"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — ₹{p.unitPrice}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  min={1}
                  required
                  value={item.quantity}
                  onChange={(e) => {
                    const next = [...form.items];
                    next[idx].quantity = Number(e.target.value);
                    setForm({ ...form, items: next });
                  }}
                  className="earthy-input w-24"
                />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Due Date</label>
              <input
                type="date"
                required
                value={form.dueDate}
                onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="earthy-input"
              >
                <option value="normal">Normal</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Order Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="earthy-input"
              placeholder="Packaging or delivery instructions..."
            />
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Save Order
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={!!editOrder} onClose={() => setEditOrder(null)} title={`Edit Order ${editOrder?.orderNumber || ''}`}>
        {editOrder && (
          <form onSubmit={handleUpdateOrder} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#374151]">Order Status</label>
                <select
                  value={editOrder.status}
                  onChange={(e) => setEditOrder({ ...editOrder, status: e.target.value })}
                  className="earthy-input"
                >
                  <option value="pending">Pending</option>
                  <option value="in_production">In Production</option>
                  <option value="quality_check">Quality Check</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#374151]">Payment Status</label>
                <select
                  value={editOrder.paymentStatus}
                  onChange={(e) => setEditOrder({ ...editOrder, paymentStatus: e.target.value })}
                  className="earthy-input"
                >
                  <option value="unpaid">Unpaid</option>
                  <option value="partial">Partial</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Notes</label>
              <textarea
                rows={2}
                value={editOrder.notes || ''}
                onChange={(e) => setEditOrder({ ...editOrder, notes: e.target.value })}
                className="earthy-input"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditOrder(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Update Order
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={!!assignOrder}
        onClose={() => setAssignOrder(null)}
        title={`Assign ${assignOrder?.orderNumber || ''} to Production`}
      >
        {assignOrder && (
          <form onSubmit={handleAssignProduction} className="space-y-4">
            <p className="text-xs text-[#4B5563]">
              This will create production batches with unique QR tracking IDs for each product item in{' '}
              <strong className="text-[#111827]">{assignOrder.orderNumber}</strong>.
            </p>
            <div>
              <label className="mb-2 block text-xs font-semibold text-[#374151]">
                Select Artisans to Assign
              </label>
              <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                {artisans.map((art) => (
                  <label key={art._id} className="flex items-center gap-2 text-xs text-[#111827]">
                    <input
                      type="checkbox"
                      checked={selectedArtisans.includes(art._id)}
                      onChange={(e) => {
                        if (e.target.checked) setSelectedArtisans([...selectedArtisans, art._id]);
                        else setSelectedArtisans(selectedArtisans.filter((id) => id !== art._id));
                      }}
                    />
                    <span>
                      {art.name} ({art.artisanId}) — {art.village}
                    </span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setAssignOrder(null)} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Create Production Batch(es)
              </button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={!!invoiceOrder}
        onClose={() => setInvoiceOrder(null)}
        title={`Tax Invoice — ${invoiceOrder?.invoiceNumber || ''}`}
        maxWidth="max-w-2xl"
      >
        {invoiceOrder && (
          <div className="space-y-4">
            <div className="flex items-start justify-between border-b border-[#E5E7EB] pb-4">
              <div>
                <h2 className="font-editorial text-lg font-bold text-[#111827]">
                  RuralCraft 360 Eco-Bags Collective
                </h2>
                <p className="text-xs text-[#6B7280]">Chettinad & Erode Artisan Cluster, Tamil Nadu</p>
                <div className="mt-1">
                  <DemoBadge label="Sample Invoice" />
                </div>
              </div>
              <div className="text-right text-xs">
                <p className="font-bold text-[#111827]">{invoiceOrder.invoiceNumber}</p>
                <p className="text-[#6B7280]">Order: {invoiceOrder.orderNumber}</p>
                <p className="text-[#6B7280]">
                  Date: {new Date(invoiceOrder.orderDate).toLocaleDateString('en-IN')}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3 text-xs">
              <p className="font-semibold text-[#0F766E]">Billed To:</p>
              <p className="font-bold text-[#111827]">{invoiceOrder.customer?.name}</p>
              <p className="text-[#6B7280]">
                {invoiceOrder.customer?.address}, {invoiceOrder.customer?.city}, {invoiceOrder.customer?.state}
              </p>
              <p className="text-[#6B7280]">Phone: {invoiceOrder.customer?.phone}</p>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5E7EB] text-[#6B7280]">
                <tr>
                  <th className="py-2">Product</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Rate (₹)</th>
                  <th className="py-2 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F3F4F6]">
                {invoiceOrder.items.map((it, idx) => (
                  <tr key={idx}>
                    <td className="py-2 font-medium text-[#111827]">{it.productName}</td>
                    <td className="py-2 text-right">{it.quantity}</td>
                    <td className="py-2 text-right">₹{it.unitPrice}</td>
                    <td className="py-2 text-right font-semibold">₹{it.lineTotal.toLocaleString('en-IN')}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex items-center justify-between border-t border-[#E5E7EB] pt-3">
              <span className="text-xs text-[#6B7280]">Payment Status: {invoiceOrder.paymentStatus.toUpperCase()}</span>
              <span className="text-lg font-bold text-[#0F766E]">
                Total: ₹{invoiceOrder.totalAmount.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button type="button" onClick={() => window.print()} className="btn-primary">
                <Printer className="h-4 w-4" /> Print Invoice
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
