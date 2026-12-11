import React, { useEffect, useState } from 'react';
import { Printer, Download, FileBarChart2 } from 'lucide-react';
import { apiRequest } from '../services/api';
import StatCard from '../components/StatCard';

export default function ReportsPage() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest('/reports/summary')
      .then(setReport)
      .finally(() => setLoading(false));
  }, []);

  const exportCsv = () => {
    if (!report) return;
    const rows = [
      ['Order Number', 'Customer', 'Total INR', 'Status', 'Payment Status'],
      ...report.orders.map((o) => [
        o.orderNumber,
        `"${o.customer?.name || ''}"`,
        o.totalAmount,
        o.status,
        o.paymentStatus,
      ]),
    ];
    const csv = rows.map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ruralcraft360-report-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <div className="py-12 text-center text-sm text-[#6B7280]">Generating ERP reports...</div>;
  if (!report) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            Operational Reports & Summaries
          </h1>
          <p className="text-sm text-[#6B7280]">
            Consolidated audit summary across orders, production, artisan wages, attendance, and QC
          </p>
        </div>
        <div className="no-print flex gap-2">
          <button type="button" onClick={exportCsv} className="btn-secondary text-xs">
            <Download className="h-4 w-4" /> Export Orders CSV
          </button>
          <button type="button" onClick={() => window.print()} className="btn-primary text-xs">
            <Printer className="h-4 w-4" /> Print Report
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard
          title="Order Revenue"
          value={`₹${report.orderSummary.totalRevenue.toLocaleString('en-IN')}`}
          subtitle={`${report.orderSummary.completed}/${report.orderSummary.total} completed`}
          icon={FileBarChart2}
        />
        <StatCard
          title="Units Produced"
          value={report.productionSummary.totalCompletedUnits}
          subtitle={`of ${report.productionSummary.totalTargetUnits} target`}
        />
        <StatCard
          title="Artisan Paid"
          value={`₹${report.paymentSummary.totalDisbursed.toLocaleString('en-IN')}`}
          subtitle={`Pending: ₹${report.paymentSummary.totalPending.toLocaleString('en-IN')}`}
        />
        <StatCard
          title="QC Pass Rate"
          value={`${report.qualitySummary.approved}/${report.qualitySummary.totalInspections}`}
          subtitle={`${report.qualitySummary.rejected} rejected`}
        />
        <StatCard
          title="Logged Hours"
          value={`${report.attendanceSummary.totalHours}h`}
          subtitle={`${report.attendanceSummary.present} present shifts`}
        />
      </div>

      <div className="earthy-card overflow-x-auto">
        <div className="border-b border-[#E5E7EB] bg-[#F9FAFB] px-5 py-3">
          <h2 className="text-sm font-semibold text-[#111827]">Order Ledger</h2>
        </div>
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#E5E7EB] bg-[#F9FAFB] font-semibold uppercase text-[#6B7280]">
            <tr>
              <th className="px-4 py-2.5">Order #</th>
              <th className="px-4 py-2.5">Customer</th>
              <th className="px-4 py-2.5">Amount</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Payment</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F3F4F6]">
            {report.orders.map((o) => (
              <tr key={o._id}>
                <td className="px-4 py-2.5 font-semibold text-[#111827]">{o.orderNumber}</td>
                <td className="px-4 py-2.5 text-[#4B5563]">{o.customer?.name}</td>
                <td className="px-4 py-2.5 font-semibold text-[#047857]">
                  ₹{o.totalAmount.toLocaleString('en-IN')}
                </td>
                <td className="px-4 py-2.5 capitalize text-[#4B5563]">{o.status.replace('_', ' ')}</td>
                <td className="px-4 py-2.5 capitalize text-[#4B5563]">{o.paymentStatus}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
