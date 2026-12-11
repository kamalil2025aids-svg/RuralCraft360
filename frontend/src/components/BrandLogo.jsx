import React from 'react';

export default function BrandLogo({ size = 38 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0 drop-shadow-sm"
      aria-label="RuralCraft 360 Logo"
    >
      <defs>
        <linearGradient id="rcTile" x1="2" y1="2" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#14B8A6" />
          <stop offset="50%" stopColor="#0F766E" />
          <stop offset="100%" stopColor="#115E59" />
        </linearGradient>
        <linearGradient id="rcGold" x1="12" y1="8" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FDE68A" />
          <stop offset="55%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>

      {/* Deep Emerald-Teal Enterprise Tile */}
      <rect x="2" y="2" width="44" height="44" rx="12" fill="url(#rcTile)" />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="11.25"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />

      {/* 360-Degree Orbit Ring */}
      <circle
        cx="24"
        cy="24"
        r="15.5"
        stroke="#FFFFFF"
        strokeOpacity="0.28"
        strokeWidth="1.8"
      />

      {/* Golden 360 Craft Orbit Arc & Spark Node */}
      <path
        d="M 14.2 11.9 A 15.5 15.5 0 0 1 39.2 21.2"
        stroke="url(#rcGold)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M 33.8 36.1 A 15.5 15.5 0 0 1 13.0 35.0"
        stroke="url(#rcGold)"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.85"
      />
      <circle cx="38.8" cy="21.0" r="2.2" fill="#FDE68A" />

      {/* Precision Geometric "R" Monogram */}
      <path
        d="M18.2 31.8 V16.2 H24.4 C27.5 16.2 29.6 18.0 29.6 20.6 C29.6 23.2 27.5 24.9 24.4 24.9 H18.2"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24.0 25.0 L29.4 31.8"
        stroke="url(#rcGold)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </svg>
  );
}
