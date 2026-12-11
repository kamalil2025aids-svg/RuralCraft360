import React, { useEffect, useState } from 'react';
import { Upload, ShieldCheck, CheckCircle2, XCircle, Info } from 'lucide-react';
import { apiRequest, resolveAssetUrl } from '../services/api';

export default function QualityControlPage() {
  const [inspections, setInspections] = useState([]);
  const [batches, setBatches] = useState([]);
  const [selectedBatch, setSelectedBatch] = useState('');
  const [status, setStatus] = useState('approved');
  const [defectsFound, setDefectsFound] = useState('');
  const [notes, setNotes] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [uploadedPreview, setUploadedPreview] = useState('');
  const [precheck, setPrecheck] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');

  const load = async () => {
    const [qcList, batchList] = await Promise.all([apiRequest('/quality'), apiRequest('/production')]);
    setInspections(qcList);
    setBatches(batchList);
    if (batchList.length && !selectedBatch) setSelectedBatch(batchList[0]._id);
  };

  useEffect(() => {
    load();
  }, []);

  const handleImageSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setAnalyzing(true);
    setPrecheck(null);

    try {
      const fd = new FormData();
      fd.append('image', file);
      const res = await apiRequest('/quality/analyze-image', {
        method: 'POST',
        body: fd,
      });
      setUploadedPreview(res.imageUrl);
      setPrecheck(res.aiPrecheck);
    } catch (err) {
      setMsg(err.message);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMsg('');
    try {
      await apiRequest('/quality', {
        method: 'POST',
        body: JSON.stringify({
          productionId: selectedBatch,
          status,
          defectsFound,
          notes,
          imageUrl: uploadedPreview,
          aiPrecheck: precheck,
        }),
      });
      setMsg('Quality inspection saved.');
      setDefectsFound('');
      setNotes('');
      setImageFile(null);
      setUploadedPreview('');
      setPrecheck(null);
      load();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-editorial text-2xl font-bold text-[#111827]">Product Quality Inspection</h1>
        <p className="text-sm text-[#6B7280]">
          Upload product photographs, check image clarity, and record supervisor inspection decisions
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-[#BAE6FD] bg-[#F0F9FF] p-4 text-xs text-[#0369A1]">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-[#0284C7]" />
        <div>
          <p className="font-bold text-[#0C4A6E]">
            Quality Inspection Workflow (Automated Photo Pre-Check & Supervisor Approval)
          </p>
          <p className="mt-0.5">
            Uploaded photos are automatically checked for lighting, sharpness, and resolution. Final
            stitching and fabric quality approval is recorded manually by your supervisor.
          </p>
        </div>
      </div>

      {msg && (
        <div className="rounded-xl border border-[#A7F3D0] bg-[#ECFDF5] px-4 py-2.5 text-sm font-medium text-[#047857]">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleSubmit} className="earthy-card space-y-4 p-5">
          <h2 className="flex items-center gap-2 font-editorial text-base font-bold text-[#111827]">
            <ShieldCheck className="h-5 w-5 text-[#0F766E]" /> Record New Quality Check
          </h2>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Production Batch</label>
            <select
              required
              value={selectedBatch}
              onChange={(e) => setSelectedBatch(e.target.value)}
              className="earthy-input"
            >
              {batches.map((b) => (
                <option key={b._id} value={b._id}>
                  {b.batchNumber} — {b.product?.name} ({b.status.replace('_', ' ')})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">
              Upload Product Photo (JPG/PNG/WEBP)
            </label>
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#D1D5DB] bg-[#F9FAFB] p-5 text-center transition hover:border-[#0F766E]">
              <Upload className="h-6 w-6 text-[#0F766E]" />
              <span className="mt-1.5 text-xs font-medium text-[#4B5563]">
                {analyzing
                  ? 'Checking photo clarity...'
                  : imageFile
                  ? imageFile.name
                  : 'Click to upload bag photograph'}
              </span>
              <input type="file" accept="image/*" onChange={handleImageSelect} className="hidden" />
            </label>
          </div>

          {uploadedPreview && (
            <div className="space-y-2 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
              <img
                src={uploadedPreview}
                alt="Uploaded bag preview"
                className="h-44 w-full rounded-lg bg-white object-contain"
              />
              {precheck && (
                <div className="text-xs">
                  <p className="font-semibold text-[#111827]">
                    Automated Image Pre-Check ({precheck.mode}):
                  </p>
                  {precheck.performed ? (
                    <div className="mt-1 grid grid-cols-2 gap-1 text-[#4B5563]">
                      <span>Resolution: {precheck.resolution}</span>
                      <span>Brightness: {precheck.brightness}</span>
                      <span>Sharpness: {precheck.sharpness}</span>
                      <span>
                        Photo Clarity:{' '}
                        <strong className={precheck.automatedPrecheckPassed ? 'text-[#047857]' : 'text-[#DC2626]'}>
                          {precheck.automatedPrecheckPassed ? 'Adequate' : 'Low Clarity'}
                        </strong>
                      </span>
                    </div>
                  ) : null}
                  <p className="mt-1 text-[11px] text-[#6B7280]">{precheck.disclaimer}</p>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">
                Manual Inspector Decision
              </label>
              <select value={status} onChange={(e) => setStatus(e.target.value)} className="earthy-input">
                <option value="approved">Approved</option>
                <option value="rejected">Rejected</option>
                <option value="pending">Pending</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#374151]">Defects (optional)</label>
              <input
                value={defectsFound}
                onChange={(e) => setDefectsFound(e.target.value)}
                className="earthy-input"
                placeholder="e.g. Loose handle stitch"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-[#374151]">Inspector Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="earthy-input"
              placeholder="Seam finish, dye uniformity, handle strength..."
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            Save Quality Inspection
          </button>
        </form>

        <div className="earthy-card space-y-3 p-5">
          <h2 className="font-editorial text-base font-bold text-[#111827]">Inspection History</h2>
          <div className="max-h-[540px] space-y-3 overflow-y-auto pr-1">
            {inspections.map((qc) => (
              <div key={qc._id} className="flex gap-3 rounded-xl border border-[#E5E7EB] bg-[#F9FAFB] p-3">
                {qc.imageUrl && (
                  <img
                    src={resolveAssetUrl(qc.imageUrl)}
                    alt={qc.product?.name}
                    className="h-16 w-16 shrink-0 rounded-lg border border-[#E5E7EB] bg-white object-cover"
                  />
                )}
                <div className="min-w-0 flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[#111827]">
                      {qc.inspectionCode} • {qc.batchNumber}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold capitalize ${
                        qc.status === 'approved'
                          ? 'border border-[#A7F3D0] bg-[#ECFDF5] text-[#047857]'
                          : 'border border-[#FECACA] bg-[#FEF2F2] text-[#DC2626]'
                      }`}
                    >
                      {qc.status === 'approved' ? (
                        <CheckCircle2 className="h-3 w-3" />
                      ) : (
                        <XCircle className="h-3 w-3" />
                      )}
                      {qc.status}
                    </span>
                  </div>
                  <p className="mt-0.5 font-medium text-[#374151]">{qc.product?.name}</p>
                  <p className="mt-1 text-[#6B7280]">{qc.notes}</p>
                  <p className="mt-1 text-[11px] text-[#0F766E]">
                    Mode: {qc.aiPrecheck?.mode || 'manual_demo_inspection'} • Inspector: {qc.inspectorName}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
