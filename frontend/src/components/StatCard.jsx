import React from 'react';
import { motion } from 'framer-motion';
import { AnimatedNumber } from './MotionPrimitives';

export default function StatCard({ title, value, subtitle, icon: Icon, tone = 'forest' }) {
  const tones = {
    forest: 'bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]',
    clay: 'bg-[#EFF6FF] text-[#1D4ED8] border border-[#BFDBFE]',
    terracotta: 'bg-[#FEF2F2] text-[#DC2626] border border-[#FECACA]',
    amber: 'bg-[#FFFBEB] text-[#B45309] border border-[#FDE68A]',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12, scale: 0.985 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      whileHover={{ y: -3, transition: { duration: 0.16 } }}
      transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
      className="earthy-card p-4"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#6B7280]">{title}</p>
          <p className="mt-1.5 font-editorial text-2xl font-bold text-[#111827]">
            {typeof value === 'number' ? <AnimatedNumber value={value} /> : value}
          </p>
          {subtitle && <p className="mt-1 text-xs text-[#6B7280]">{subtitle}</p>}
        </div>
        {Icon && (
          <motion.div
            whileHover={{ scale: 1.08 }}
            className={`rounded-xl p-2.5 ${tones[tone] || tones.forest}`}
          >
            <Icon className="h-5 w-5" />
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
