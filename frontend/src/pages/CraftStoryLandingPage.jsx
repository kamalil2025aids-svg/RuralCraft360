import React, { useRef, useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowRight, QrCode, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import ThreeCraftStage from '../components/ThreeCraftStage';
import BrandLogo from '../components/BrandLogo';

const CHAPTERS = [
  {
    step: '01',
    eyebrow: 'CHETTINAD & ERODE',
    title: 'The hush between weaves.',
    tamil: 'இயற்கை சணல் & பருத்தி',
    detail:
      'Unbleached golden jute and organic handloom cotton rest inside the craft vault—100% biodegradable village fibers.',
    depth: '0.0m • Raw Fiber',
  },
  {
    step: '02',
    eyebrow: 'THE CRAFT VAULT',
    title: 'Opened by village hands.',
    tamil: 'கைவினை திறப்பு',
    detail:
      'The fluted pearl shell opens smoothly in real-time 3D, revealing the handcrafted eco-bag sculpted from natural textiles.',
    depth: '1.4m • Shell Opens',
  },
  {
    step: '03',
    eyebrow: 'HERBAL & ZARI',
    title: 'Embroidered in golden light.',
    tamil: 'மூலிகை சாயம் & தையல்',
    detail:
      'Madder crimson cloth, carved block prints, braided handles, and silk tassels lock into place.',
    depth: '2.8m • Artisan Stitch',
  },
  {
    step: '04',
    eyebrow: 'BENEATH THE WEAVE',
    title: 'Every stitch, traceable.',
    tamil: 'தரச் சோதனை & QR',
    detail:
      'Batch QR passports connect village artisans directly to conscious buyers with verified quality checks.',
    depth: '4.2m • QC Verified',
  },
  {
    step: '05',
    eyebrow: 'MARKET READY',
    title: 'Crafted without waste.',
    tamil: 'சந்தைக்கு தயார்',
    detail:
      'Ready for global retail while leftover cotton and jute trimmings feed our Waste-to-Wealth upcycling line.',
    depth: '100% • Zero Waste',
  },
];

export default function CraftStoryLandingPage({ autoRedirectToLogin = false }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const threeProgressRef = useRef(0);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    const totalMs = 5000;
    const startedAt = performance.now();
    let rafId;

    const tick = (now) => {
      const elapsed = now - startedAt;
      const ratio = Math.min(1, elapsed / totalMs);

      threeProgressRef.current = ratio * 0.92;
      if (ratio < 0.2) setActiveStep(0);
      else if (ratio < 0.42) setActiveStep(1);
      else if (ratio < 0.68) setActiveStep(2);
      else if (ratio < 0.88) setActiveStep(3);
      else setActiveStep(4);

      if (elapsed >= totalMs) {
        if (autoRedirectToLogin && !user) {
          navigate('/login', { replace: true });
        }
        return;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [autoRedirectToLogin, user, navigate]);

  const chapter = CHAPTERS[activeStep];

  return (
    <div className="relative h-screen w-full overflow-hidden bg-gradient-to-br from-[#F8FAFC] via-[#F0FDF9] to-[#F3F4F6] text-[#111827]">
      {/* Emerald Brand Top Nav (Zero Navy Blue) */}
      <header className="fixed left-0 right-0 top-0 z-50 border-b border-[#0B5B55] bg-[#0F766E]/95 text-white backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogo size={34} />
            <span className="font-editorial text-lg font-bold tracking-tight text-white">
              RuralCraft 360
            </span>
            <span className="hidden rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#E6FFFA] sm:inline-block">
              Rural Manufacturing Suite
            </span>
          </div>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/trace"
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
            >
              <QrCode className="h-3.5 w-3.5 text-[#FDE68A]" />
              <span className="hidden sm:inline">QR Story</span>
            </Link>
            <Link
              to={user ? '/' : '/login'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-1.5 text-xs font-bold text-[#0F766E] shadow-sm transition hover:bg-[#ECFDF5]"
            >
              {user ? 'Open ERP' : 'Sign In'} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </nav>
        </div>
      </header>

      {/* Real-Time Three.js 3D WebGL Canvas */}
      <div className="absolute inset-0 z-0">
        <ThreeCraftStage progressRef={threeProgressRef} />
      </div>

      {/* Soft Gradient Readability Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-white/75 via-transparent to-transparent" />

      {/* Clean Editorial Story Overlay */}
      <div className="relative z-20 mx-auto flex h-full max-w-6xl flex-col justify-between px-4 pb-8 pt-24 sm:px-6">
        <div className="my-auto max-w-md">
          <motion.div
            key={chapter.step}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-3"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#0F766E]">
              {chapter.step} — {chapter.eyebrow}
            </p>
            <h1 className="font-editorial text-4xl font-extrabold leading-[1.08] text-[#111827] sm:text-5xl">
              {chapter.title}
            </h1>
            <p className="text-xs font-semibold text-[#047857]">{chapter.tamil}</p>
            <p className="max-w-sm text-sm leading-relaxed text-[#4B5563]">{chapter.detail}</p>
          </motion.div>

          <div className="mt-6">
            <Link
              to={user ? '/' : '/login'}
              className="inline-flex items-center gap-2 rounded-full bg-[#0F766E] px-5 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:bg-[#0D625B]"
            >
              Enter RuralCraft 360 <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#6B7280]">
              Craft Depth
            </p>
            <p className="font-editorial text-lg font-bold text-[#111827]">{chapter.depth}</p>
          </div>

          {activeStep >= 3 && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="hidden items-center gap-2.5 rounded-2xl border border-[#E5E7EB] bg-white/95 p-2.5 shadow-lg backdrop-blur-md sm:flex"
            >
              <QRCodeSVG
                value="QR-BATCH-2026-102-PRD-004"
                size={40}
                bgColor="#FFFFFF"
                fgColor="#111827"
              />
              <div className="pr-1 text-[11px]">
                <p className="flex items-center gap-1 font-bold text-[#047857]">
                  <CheckCircle2 className="h-3 w-3" /> QC Approved
                </p>
                <p className="text-[#4B5563]">Kanchipuram Guild</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
