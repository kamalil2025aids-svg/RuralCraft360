import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  TrendingUp,
  AlertTriangle,
  Recycle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { apiRequest } from '../services/api';
import DemoBadge from '../components/DemoBadge';

export default function AIInsightsPage() {
  const [months, setMonths] = useState(3);
  const [forecast, setForecast] = useState(null);
  const [selectedCode, setSelectedCode] = useState('PRD-001');
  const [invPrediction, setInvPrediction] = useState(null);
  const [waste, setWaste] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAll = async (horizon = months) => {
    setLoading(true);
    setError('');
    try {
      const [fRes, iRes, wRes] = await Promise.all([
        apiRequest(`/ai/demand-forecast?months=${horizon}`),
        apiRequest('/ai/inventory-prediction'),
        apiRequest('/ai/waste-to-wealth'),
      ]);
      setForecast(fRes);
      setInvPrediction(iRes);
      setWaste(wRes);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(months);
  }, [months]);

  const selectedProduct =
    forecast?.products?.find((p) => p.productCode === selectedCode) || forecast?.products?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl font-bold text-[#111827]">
            AI Insights & Sustainability Engine
          </h1>
          <p className="text-sm text-[#6B7280]">
            Seasonal demand forecasting, smart raw material shortage alerts, and Waste-to-Wealth upcycling
          </p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={months}
            onChange={(e) => setMonths(Number(e.target.value))}
            className="earthy-input w-auto text-xs"
          >
            <option value={2}>Forecast: Next 2 Months</option>
            <option value={3}>Forecast: Next 3 Months</option>
            <option value={6}>Forecast: Next 6 Months</option>
          </select>
          <button type="button" onClick={() => loadAll(months)} className="btn-secondary text-xs">
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="py-12 text-center text-sm text-[#6B7280]">
          Generating demand forecasts & inventory insights...
        </div>
      ) : (
        <>
          {forecast && (
            <div className="earthy-card space-y-5 p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <BrainCircuit className="h-5 w-5 text-[#0F766E]" />
                    <h2 className="font-editorial text-lg font-bold text-[#111827]">
                      AI Demand Forecasting
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-[#6B7280]">
                    Seasonal trend forecast across {forecast.modelInfo?.trainingMonths} months of sample sales history
                  </p>
                </div>
                <DemoBadge label="Sample Sales Forecast" />
              </div>

              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={forecast.trendChart}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                    <XAxis dataKey="month" stroke="#6B7280" fontSize={11} />
                    <YAxis stroke="#6B7280" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 12, color: '#111827' }}
                    />
                    <Legend />
                    <Bar
                      dataKey="totalUnits"
                      name="Total Bag Units (Historical + Forecast)"
                      fill="#0F766E"
                      radius={[4, 4, 0, 0]}
                    />
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="grid gap-4 lg:grid-cols-3">
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">
                    Product-Wise Forecast
                  </p>
                  {forecast.products.map((p) => (
                    <button
                      key={p.productCode}
                      type="button"
                      onClick={() => setSelectedCode(p.productCode)}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                        selectedProduct?.productCode === p.productCode
                          ? 'border-[#0F766E] bg-[#F0FDFA]'
                          : 'border-[#E5E7EB] bg-[#F9FAFB] hover:border-[#9CA3AF]'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-[#111827]">{p.productName}</p>
                        <p className="text-[#6B7280]">
                          Last month: {p.lastMonthActual} • R²={p.modelMetrics.r2Score}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-bold text-[#0F766E]">{p.nextMonthPredicted} units</p>
                        <p className="text-[11px] text-[#6B7280]">Next month pred.</p>
                      </div>
                    </button>
                  ))}
                </div>

                {selectedProduct && (
                  <div className="rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-4 lg:col-span-2">
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="flex items-center gap-1.5 text-sm font-bold text-[#111827]">
                          <TrendingUp className="h-4 w-4 text-[#0F766E]" />
                          {selectedProduct.productName} — Historical vs Predicted Demand
                        </h3>
                        <p className="text-xs text-[#6B7280]">
                          {selectedProduct.modelMetrics.algorithm} • MAE: {selectedProduct.modelMetrics.maeUnits}{' '}
                          units • R²: {selectedProduct.modelMetrics.r2Score}
                        </p>
                      </div>
                      <span className="rounded-xl bg-[#0F766E] px-3 py-1 text-xs font-bold text-white">
                        Horizon Total: {selectedProduct.totalPredictedHorizon} bags
                      </span>
                    </div>

                    <div className="h-56">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={selectedProduct.series}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                          <XAxis dataKey="month" stroke="#6B7280" fontSize={11} />
                          <YAxis stroke="#6B7280" fontSize={11} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#E5E7EB', borderRadius: 12, color: '#111827' }}
                          />
                          <Legend />
                          <Line
                            type="monotone"
                            dataKey="actualUnits"
                            name="Previous Sales"
                            stroke="#2563EB"
                            strokeWidth={2.5}
                            dot={{ r: 3 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="predictedUnits"
                            name="Predicted Demand"
                            stroke="#0F766E"
                            strokeWidth={3}
                            strokeDasharray="5 5"
                            dot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {invPrediction && (
            <div className="earthy-card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-[#DC2626]" />
                  <h2 className="font-editorial text-lg font-bold text-[#111827]">
                    Smart Inventory Shortage Prediction
                  </h2>
                </div>
                <span className="text-xs text-[#6B7280]">{invPrediction.source}</span>
              </div>

              {invPrediction.alerts?.length === 0 ? (
                <p className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] p-3 text-sm text-[#047857]">
                  No raw material shortages predicted for upcoming orders.
                </p>
              ) : (
                <div className="grid gap-3 md:grid-cols-2">
                  {invPrediction.alerts.map((al, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-4 text-xs ${
                        al.riskLevel === 'critical'
                          ? 'border-[#FECACA] bg-[#FEF2F2]'
                          : 'border-[#FDE68A] bg-[#FFFBEB]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-[#111827]">{al.materialName}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-bold uppercase ${
                            al.riskLevel === 'critical'
                              ? 'bg-[#DC2626] text-white'
                              : 'bg-[#D97706] text-white'
                          }`}
                        >
                          {al.riskLevel}
                        </span>
                      </div>
                      <p className="mt-2 text-[#4B5563]">{al.recommendation}</p>
                      <div className="mt-2 flex gap-4 font-semibold text-[#111827]">
                        <span>Stock: {al.currentStock} {al.unit}</span>
                        <span>Required: {al.requiredStock} {al.unit}</span>
                        {al.shortage > 0 && (
                          <span className="text-[#DC2626]">
                            Shortage: {al.shortage} {al.unit} (Est. ₹{al.estimatedCost?.toLocaleString('en-IN')})
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {waste && (
            <div className="earthy-card space-y-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Recycle className="h-5 w-5 text-[#0F766E]" />
                  <div>
                    <h2 className="font-editorial text-lg font-bold text-[#111827]">
                      Waste-to-Wealth Sustainability Recommendations
                    </h2>
                    <p className="text-xs text-[#6B7280]">
                      Upcycling leftover fabric & thread offcuts into secondary artisan revenue streams
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-xs font-bold text-[#047857]">
                  <Sparkles className="h-3.5 w-3.5" /> Potential Extra Revenue: ₹
                  {waste.estimatedAdditionalMonthlyRevenue?.toLocaleString('en-IN')}/mo
                </span>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                {waste.recommendations?.map((rec, i) => (
                  <div key={i} className="rounded-xl border border-[#A7F3D0] bg-[#F0FDFA] p-4 text-xs">
                    <p className="text-sm font-bold text-[#111827]">{rec.sourceMaterial}</p>
                    <p className="mt-0.5 text-[#374151]">
                      {rec.estimatedScrapRate} • Potential: {rec.potentialUpcycledUnits} units (~₹
                      {rec.estimatedExtraRevenue.toLocaleString('en-IN')})
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {rec.upcycledProducts.map((up) => (
                        <span
                          key={up.name}
                          className="rounded-lg border border-[#A7F3D0] bg-white px-2.5 py-1 font-medium text-[#047857]"
                        >
                          {up.name} (₹{up.sellingPrice})
                        </span>
                      ))}
                    </div>
                    <p className="mt-2.5 text-[11px] text-[#0F766E]">{rec.impactNote}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
