import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { QrCode, Search, MapPin, Users, Calendar, ShieldCheck, Layers, Sparkles } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { apiRequest } from '../services/api';
import { StaggerGrid, StaggerItem } from '../components/MotionPrimitives';

export default function QRTrackingPage() {
  const [searchParams] = useSearchParams();
  const [batches, setBatches] = useState([]);
  const [lookupCode, setLookupCode] = useState(searchParams.get('code') || '');
  const [scannedResult, setScannedResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/qr/batches').then((data) => {
      setBatches(data);
      if (!lookupCode && data.length > 0) {
        lookupBatch(data[0].qrCodeId);
      } else if (lookupCode) {
        lookupBatch(lookupCode);
      }
    });
  }, []);

  const lookupBatch = async (code) => {
    if (!code.trim()) return;
    setError('');
    try {
      const res = await apiRequest(`/qr/${encodeURIComponent(code.trim())}`);
      setScannedResult(res);
      setLookupCode(res.qrCodeId);
    } catch (err) {
      setError(err.message);
      setScannedResult(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl font-bold text-[#111827]">
          QR-Based Product Traceability
        </h1>
        <p className="text-sm text-[#6B7280]">
          Scan or look up any batch QR code to verify village origin, artisan group, materials, and QC status
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          lookupBatch(lookupCode);
        }}
        className="earthy-card flex flex-wrap gap-3 p-4"
      >
        <div className="relative min-w-[260px] flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#9CA3AF]" />
          <input
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Enter QR Code ID or Batch # (e.g. QR-BATCH-2026-101-PRD-002)"
            className="earthy-input pl-9"
          />
        </div>
        <button type="submit" className="btn-primary">
          <QrCode className="h-4 w-4" /> Verify QR Traceability
        </button>
      </form>

      {error && (
        <div className="rounded-xl border border-[#FECACA] bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
          {error}
        </div>
      )}

      {scannedResult && (
        <div className="earthy-card grid gap-6 p-6 md:grid-cols-3">
          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#E5E7EB] bg-[#F9FAFB] p-5 text-center">
            <QRCodeSVG value={scannedResult.qrCodeId} size={170} bgColor="#F9FAFB" fgColor="#111827" />
            <p className="mt-3 break-all text-xs font-bold text-[#111827]">{scannedResult.qrCodeId}</p>
            <p className="mt-1 text-[11px] text-[#6B7280]">Batch: {scannedResult.batchNumber}</p>
            <Link
              to={`/trace/${encodeURIComponent(scannedResult.qrCodeId)}`}
              className="btn-secondary mt-3 px-3 py-1.5 text-xs"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#0F766E]" /> Open Scroll Story View
            </Link>
          </div>

          <div className="space-y-4 md:col-span-2">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <span className="rounded-md border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-xs font-bold text-[#047857]">
                  {scannedResult.productId}
                </span>
                <h2 className="mt-1.5 font-editorial text-xl font-bold text-[#111827]">
                  {scannedResult.productName}
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold capitalize ${
                  scannedResult.qualityVerificationStatus === 'approved'
                    ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                    : 'border border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                QC: {scannedResult.qualityVerificationStatus.replace('_', ' ')}
              </span>
            </div>

            <div className="grid gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-[#0F766E]">
                  <MapPin className="h-3.5 w-3.5" /> Manufacturing Village
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{scannedResult.manufacturingVillage}</p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-[#2563EB]">
                  <Users className="h-3.5 w-3.5" /> Artisan Group
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">{scannedResult.artisanGroup}</p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-[#B45309]">
                  <Calendar className="h-3.5 w-3.5" /> Manufacturing Date
                </p>
                <p className="mt-1 text-sm font-bold text-[#111827]">
                  {new Date(scannedResult.manufacturingDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                <p className="flex items-center gap-1.5 font-semibold text-[#374151]">
                  <Layers className="h-3.5 w-3.5" /> Materials Used
                </p>
                <p className="mt-1 text-xs font-medium text-[#4B5563]">
                  {scannedResult.materialsUsed
                    ?.map((m) => `${m.materialName} (${m.quantity} ${m.unit})`)
                    .join(', ')}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-3 text-base font-semibold text-[#111827]">Generated Batch QR Codes</h3>
        <StaggerGrid className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {batches.map((b) => (
            <StaggerItem key={b._id}>
              <button
                type="button"
                onClick={() => lookupBatch(b.qrCodeId)}
                className="earthy-card flex w-full flex-col items-center p-4 text-center transition hover:border-[#0F766E]"
              >
                <div className="rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-2.5">
                  <QRCodeSVG value={b.qrCodeId} size={104} bgColor="#F9FAFB" fgColor="#111827" />
                </div>
                <p className="mt-2.5 text-xs font-bold text-[#111827]">{b.batchNumber}</p>
                <p className="text-xs text-[#6B7280]">{b.productName}</p>
                <p className="mt-1 text-[11px] font-semibold text-[#0F766E]">{b.manufacturingVillage}</p>
              </button>
            </StaggerItem>
          ))}
        </StaggerGrid>
      </div>
    </div>
  );
}
