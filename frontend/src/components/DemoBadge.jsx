import React from 'react';
import { Sparkles } from 'lucide-react';

export default function DemoBadge({ label = 'Demo Data • Handmade Eco-Bags' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#BAE6FD] bg-[#F0F9FF] px-2.5 py-0.5 text-xs font-medium text-[#0369A1]">
      <Sparkles className="h-3 w-3 text-[#0284C7]" />
      {label}
    </span>
  );
}
