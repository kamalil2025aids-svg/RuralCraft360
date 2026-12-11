import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ShoppingBag,
  CheckCircle2,
  Clock,
  Users,
  Package,
  Boxes,
  AlertTriangle,
  IndianRupee,
  Factory,
  Activity,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { apiRequest } from '../services/api';
import StatCard from '../components/StatCard';
import { useAuth } from '../context/AuthContext';

export default function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="py-12 text-center text-sm text-[#6B7280]">Loading live ERP dashboard...</div>;
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#B91C1C]">
        Failed to load dashboard: {error}
      </div>
    );
  }

  const { kpis, productionStats, revenueTrend, productBreakdown, lowStockItems, recentActivities } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Vanakkam, {user?.name?.split(' ')[0]} — Cluster Overview
          </h1>
          <p className="text-sm text-[#6B7280]">
            Real-time orders, production batches, inventory health, and cluster revenue
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {['admin', 'production_manager'].includes(user?.role) && (
            <Link to="/orders" className="btn-primary">
              + Manage Orders
            </Link>
          )}
          <Link to="/ai-insights" className="btn-secondary">
            View AI Demand & Stock Alerts
          </Link>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Total Orders" value={kpis.totalOrders} subtitle="All customer orders" icon={ShoppingBag} tone="clay" />
        <StatCard title="Completed Orders" value={kpis.completedOrders} subtitle="Delivered & fulfilled" icon={CheckCircle2} tone="forest" />
        <StatCard title="Pending Orders" value={kpis.pendingOrders} subtitle="Active queue" icon={Clock} tone="amber" />
        <StatCard title="Active Artisans" value={kpis.totalArtisans} subtitle="Village craftspeople" icon={Users} tone="forest" />
        <StatCard title="Bag Products" value={kpis.totalProducts} subtitle="Eco-friendly catalog" icon={Package} tone="clay" />
        <StatCard
          title="Raw Materials"
          value={kpis.availableRawMaterials}
          subtitle={`${kpis.lowStockCount} low-stock alert(s)`}
          icon={Boxes}
          tone={kpis.lowStockCount > 0 ? 'terracotta' : 'forest'}
        />
      </div>

      {/* Revenue & Production Stats */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="earthy-card p-5 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="font-editorial text-base font-bold text-[#111827]">
                Revenue Overview (From Orders)
              </h2>
              <p className="text-xs text-[#6B7280]">
                Total Order Value: ₹{kpis.totalRevenue.toLocaleString('en-IN')} • Paid: ₹
                {kpis.paidRevenue.toLocaleString('en-IN')}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
              <IndianRupee className="h-3.5 w-3.5" />
              ₹{kpis.totalRevenue.toLocaleString('en-IN')}
            </span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis dataKey="month" stroke="#6B7280" fontSize={12} />
                <YAxis stroke="#6B7280" fontSize={12} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 12, color: '#111827' }}
                  formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#0F766E"
                  fill="#CCFBF1"
                  strokeWidth={2.5}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="earthy-card flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center gap-2">
              <Factory className="h-5 w-5 text-[#0F766E]" />
              <h2 className="font-editorial text-base font-bold text-[#111827]">Production Statistics</h2>
            </div>
            <p className="mt-1 text-xs text-[#6B7280]">
              {productionStats.totalCompletedUnits} of {productionStats.totalTargetUnits} batch units completed
            </p>

            <div className="mt-4 space-y-2.5">
              {[
                { label: 'In Progress', val: productionStats.inProgress, color: 'bg-[#0F766E]' },
                { label: 'Quality Check', val: productionStats.qualityCheck, color: 'bg-[#D97706]' },
                { label: 'Planned', val: productionStats.planned, color: 'bg-[#2563EB]' },
                { label: 'Completed', val: productionStats.completed, color: 'bg-[#10B981]' },
              ].map((row) => (
                <div
                  key={row.label}
                  className="flex items-center justify-between rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-2 text-sm"
                >
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${row.color}`} />
                    <span className="text-[#374151]">{row.label}</span>
                  </div>
                  <span className="font-bold text-[#111827]">{row.val} batches</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs">
            <span className="font-semibold text-[#991B1B]">Pending Artisan Payouts: </span>
            <span className="font-bold text-[#DC2626]">
              ₹{kpis.pendingPaymentsAmount.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Product Sales + Low Stock + Recent Activities */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="earthy-card p-5">
          <h2 className="mb-3 font-editorial text-base font-bold text-[#111827]">Product Revenue Breakdown</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={productBreakdown} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                <XAxis type="number" stroke="#6B7280" fontSize={11} />
                <YAxis type="category" dataKey="name" width={110} stroke="#374151" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 12, color: '#111827' }}
                  formatter={(val) => `₹${Number(val).toLocaleString('en-IN')}`}
                />
                <Bar dataKey="revenue" fill="#0F766E" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="earthy-card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-editorial text-base font-bold text-[#111827]">
              <AlertTriangle className="h-4 w-4 text-[#DC2626]" />
              Low-Stock Notifications
            </h2>
            <Link to="/inventory" className="text-xs font-semibold text-[#0F766E] hover:underline">
              Restock →
            </Link>
          </div>
          <div className="space-y-2.5">
            {lowStockItems.length === 0 ? (
              <p className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-xs text-[#047857]">
                All raw materials are above reorder thresholds.
              </p>
            ) : (
              lowStockItems.map((item) => (
                <div
                  key={item.materialId}
                  className="flex items-center justify-between rounded-xl border border-[#FECACA] bg-[#FEF2F2] px-3 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-[#111827]">{item.name}</p>
                    <p className="text-[#991B1B]">
                      Reorder threshold: {item.reorderLevel} {item.unit}
                    </p>
                  </div>
                  <span className="rounded-lg bg-[#DC2626] px-2 py-1 font-bold text-white">
                    {item.currentStock} {item.unit}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="earthy-card p-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0F766E]" />
            <h2 className="font-editorial text-base font-bold text-[#111827]">Recent Activities</h2>
          </div>
          <div className="space-y-2.5">
            {recentActivities.map((act) => (
              <div key={act.id} className="rounded-xl border border-[#F3F4F6] bg-[#F9FAFB] px-3 py-2 text-xs">
                <p className="font-semibold text-[#111827]">{act.title}</p>
                <p className="text-[#6B7280]">{act.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
