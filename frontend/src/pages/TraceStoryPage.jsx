import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion, useScroll, useSpring, useMotionValueEvent } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft,
  MapPin,
  Users,
  Calendar,
  ShieldCheck,
  Layers,
  Search,
  Sparkles,
} from 'lucide-react';
import { apiRequest } from '../services/api';

const PRODUCT_IMAGE_MAP = {
  'PRD-001': '/products/jute-shopping-bag.jpg',
  'PRD-002': '/products/cotton-tote-bag.jpg',
  'PRD-003': '/products/printed-hand-bag.jpg',
  'PRD-004': '/products/embroidered-bag.jpg',
  'PRD-005': '/products/small-gift-bag.jpg',
  'PRD-006': '/products/woven-sling-bag.jpg',
};

function TraceStoryContent({ batch }) {
  const stageRef = useRef(null);
  const [activeStep, setActiveStep] = useState(0);

  const { scrollYProgress } = useScroll({
    target: stageRef,
    offset: ['start start', 'end end'],
  });
  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24 });

  useMotionValueEvent(smooth, 'change', (v) => {
    if (v < 0.25) setActiveStep(0);
    else if (v < 0.55) setActiveStep(1);
    else if (v < 0.8) setActiveStep(2);
    else setActiveStep(3);
  });

  const finishedImg = PRODUCT_IMAGE_MAP[batch.productId] || '/products/cotton-tote-bag.jpg';
  const stagePhotos = [
    { src: '/craft-3d/step-1-fibers.jpg', label: '01 • Raw Village Fibers' },
    { src: '/craft-3d/step-2-blockprint.jpg', label: '02 • Dye & Material Prep' },
    { src: '/craft-3d/step-3-stitching.jpg', label: '03 • Artisan Stitching' },
    { src: finishedImg, label: `04 • Verified ${batch.productName}` },
  ];

  const steps = [
    {
      title: '01. Origin Village & Product ID',
      icon: MapPin,
      color: 'text-[#0F766E]',
      content: `${batch.manufacturingVillage} • ${batch.productId} (${batch.artisanGroup})`,
    },
    {
      title: '02. Natural Materials Used',
      icon: Layers,
      color: 'text-[#2563EB]',
      content:
        batch.materialsUsed?.map((m) => `${m.materialName} (${m.quantity} ${m.unit})`).join(' • ') ||
        'Organic Natural Fibers',
    },
    {
      title: '03. Batch Production Record',
      icon: Calendar,
      color: 'text-[#B45309]',
      content: `Started ${new Date(batch.manufacturingDate).toLocaleDateString('en-IN')} • ${
        batch.completedQuantity
      }/${batch.targetQuantity} units crafted (${batch.batchStatus.replace('_', ' ')})`,
    },
  ];

  return (
    <>
      <section className="mx-auto max-w-4xl px-4 pb-6 pt-10 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-xs font-semibold text-[#047857]">
          <Sparkles className="h-3.5 w-3.5" /> Consumer QR Traceability Passport • {batch.batchNumber}
        </span>
        <h1 className="mt-3 font-editorial text-3xl font-extrabold text-[#111827] sm:text-5xl">
          {batch.productName}
        </h1>
        <p className="mt-2 text-sm text-[#6B7280]">
          Scroll or click any step below to trace this batch from {batch.manufacturingVillage} to quality sign-off.
        </p>
      </section>

      <section ref={stageRef} className="relative min-h-[200vh] bg-[#EFF4F2] py-6">
        <div className="sticky top-20 flex min-h-[calc(100vh-6rem)] items-center px-4 sm:px-6">
          <div className="mx-auto grid w-full max-w-5xl items-center gap-8 md:grid-cols-2">
            {/* Left: Animated 3D Studio Photo Switcher */}
            <div className="relative h-[380px] overflow-hidden rounded-3xl border border-[#E5E7EB] bg-white shadow-xl sm:h-[440px]">
              {stagePhotos.map((photo, idx) => (
                <motion.img
                  key={photo.label}
                  src={photo.src}
                  alt={photo.label}
                  initial={false}
                  animate={{
                    opacity: activeStep === idx ? 1 : 0,
                    scale: activeStep === idx ? 1 : 1.05,
                  }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ))}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />
              <div className="absolute left-4 top-4 rounded-full border border-white/25 bg-black/55 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                {stagePhotos[activeStep].label}
              </div>
              <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-[#E5E7EB] bg-white/95 px-3 py-1 text-xs font-semibold text-[#111827] shadow">
                <Users className="h-3.5 w-3.5 text-[#0F766E]" /> {batch.artisanGroup}
              </div>
            </div>

            {/* Right: Interactive + Scroll-Synced Traceability Cards (All Visible!) */}
            <div className="space-y-3">
              {steps.map((st, idx) => {
                const Icon = st.icon;
                const isActive = activeStep === idx;
                return (
                  <motion.button
                    key={st.title}
                    type="button"
                    onClick={() => setActiveStep(idx)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{
                      opacity: isActive ? 1 : 0.78,
                      y: 0,
                      scale: isActive ? 1.01 : 1,
                    }}
                    transition={{ duration: 0.25 }}
                    className={`earthy-card block w-full p-4 text-left transition ${
                      isActive ? 'border-[#0F766E] ring-2 ring-[#0F766E]/20' : ''
                    }`}
                  >
                    <p className={`flex items-center gap-1.5 text-xs font-bold ${st.color}`}>
                      <Icon className="h-4 w-4" /> {st.title}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[#111827]">{st.content}</p>
                  </motion.button>
                );
              })}

              {/* Step 4: Quality Verification & QR Card */}
              <motion.button
                type="button"
                onClick={() => setActiveStep(3)}
                initial={{ opacity: 0, y: 12 }}
                animate={{
                  opacity: activeStep === 3 ? 1 : 0.85,
                  y: 0,
                  scale: activeStep === 3 ? 1.01 : 1,
                }}
                transition={{ duration: 0.25 }}
                className={`flex w-full items-center justify-between rounded-2xl border p-4 text-left shadow-md transition ${
                  activeStep === 3
                    ? 'border-[#0F766E] bg-[#ECFDF5] ring-2 ring-[#0F766E]/25'
                    : 'border-[#A7F3D0] bg-[#ECFDF5]/90'
                }`}
              >
                <div>
                  <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-[#047857]">
                    <ShieldCheck className="h-4 w-4" /> 04. Quality Verification
                  </p>
                  <p className="mt-0.5 text-sm font-extrabold capitalize text-[#111827]">
                    {batch.qualityVerificationStatus.replace('_', ' ')}
                  </p>
                  <p className="text-[11px] text-[#4B5563]">{batch.qrCodeId}</p>
                </div>
                <QRCodeSVG value={batch.qrCodeId} size={64} bgColor="#FFFFFF" fgColor="#111827" />
              </motion.button>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function TraceStoryPage() {
  const { code } = useParams();
  const navigate = useNavigate();
  const [batch, setBatch] = useState(null);
  const [searchCode, setSearchCode] = useState(code || '');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    const endpoint = code ? `/qr/public/${encodeURIComponent(code)}` : '/qr/public-latest';
    apiRequest(endpoint)
      .then((data) => {
        setBatch(data);
        setSearchCode(data.qrCodeId);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [code]);

  const handleLookup = (e) => {
    e.preventDefault();
    if (!searchCode.trim()) return;
    navigate(`/trace/${encodeURIComponent(searchCode.trim())}`);
  };

  return (
    <div className="min-h-screen bg-[#F6F8FA] text-[#111827]">
      <header className="sticky top-0 z-40 border-b border-[#0B5B55] bg-gradient-to-r from-[#0F766E] to-[#115E59] px-4 py-3 text-white shadow-sm sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-[#E6FFFA] hover:text-white">
            <ArrowLeft className="h-4 w-4" /> Back to ERP / Showcase
          </Link>

          <form onSubmit={handleLookup} className="flex gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#CCFBF1]" />
              <input
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                placeholder="Batch or QR code..."
                className="w-56 rounded-xl border border-white/25 bg-white/10 py-1.5 pl-8 pr-3 text-xs text-white placeholder-[#CCFBF1]/80 focus:border-white/50 focus:outline-none sm:w-72"
              />
            </div>
            <button type="submit" className="rounded-xl bg-white px-3.5 py-1.5 text-xs font-bold text-[#0F766E] hover:bg-[#ECFDF5]">
              Trace
            </button>
          </form>
        </div>
      </header>

      {loading ? (
        <div className="py-24 text-center text-sm text-[#6B7280]">Loading batch traceability story...</div>
      ) : error ? (
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="rounded-2xl border border-[#FECACA] bg-[#FEF2F2] p-5 text-sm text-[#B91C1C]">{error}</p>
        </div>
      ) : (
        batch && <TraceStoryContent key={batch.qrCodeId} batch={batch} />
      )}
    </div>
  );
}
