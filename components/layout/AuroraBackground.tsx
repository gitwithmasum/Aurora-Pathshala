'use client';

import React from 'react';
import { useTheme } from '@/lib/theme-context';

export const AuroraBackground: React.FC = () => {
  const { theme } = useTheme();

  if (theme === 'white') {
    return (
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        {/* Subtle Pearl Glow in White Theme */}
        <div
          className="absolute -top-[20%] -left-[10%] w-[50vw] h-[50vw] rounded-full blur-[140px] opacity-40 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #E0F2FE 0%, #F0FDF4 60%, transparent 100%)' }}
        />
        <div
          className="absolute -bottom-[20%] -right-[10%] w-[55vw] h-[55vw] rounded-full blur-[160px] opacity-40 pointer-events-none"
          style={{ background: 'radial-gradient(circle, #CFFAFE 0%, #DCFCE7 70%, transparent 100%)' }}
        />
      </div>
    );
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* 1. Large Top Ambient Aurora Swirl */}
      <div
        className="absolute -top-[20%] left-[10%] w-[65vw] h-[55vw] rounded-full blur-[140px] opacity-35 transition-all duration-1000 animate-pulse pointer-events-none"
        style={{
          background:
            theme === 'aurora'
              ? 'radial-gradient(ellipse at center, #0F969C 0%, #163832 50%, transparent 80%)'
              : 'radial-gradient(ellipse at center, #0284C7 0%, #082F49 50%, transparent 80%)',
        }}
      />

      {/* 2. Bottom Left Planet / Cosmic Sphere Glow (As seen in Screenshot 2) */}
      <div
        className="absolute -bottom-[15%] -left-[10%] w-[50vw] h-[50vw] rounded-full blur-[110px] opacity-40 transition-all duration-1000 pointer-events-none"
        style={{
          background:
            theme === 'aurora'
              ? 'radial-gradient(circle, #10B981 0%, #064E3B 40%, #051F20 70%, transparent 100%)'
              : 'radial-gradient(circle, #38BDF8 0%, #0369A1 40%, #041014 70%, transparent 100%)',
        }}
      />

      {/* 3. Bottom Right City / High-Tech Horizon Atmospheric Light */}
      <div
        className="absolute -bottom-[10%] -right-[10%] w-[60vw] h-[50vw] rounded-full blur-[130px] opacity-30 transition-all duration-1000 pointer-events-none"
        style={{
          background:
            theme === 'aurora'
              ? 'radial-gradient(circle, #235347 0%, #072E33 50%, transparent 80%)'
              : 'radial-gradient(circle, #0C7075 0%, #05161A 60%, transparent 80%)',
        }}
      />

      {/* 4. Diagonal Aurora Light Ribbon */}
      <div
        className="absolute top-1/4 -left-1/4 w-[150vw] h-[300px] -rotate-12 blur-[100px] opacity-20 pointer-events-none"
        style={{
          background:
            theme === 'aurora'
              ? 'linear-gradient(90deg, transparent 0%, #8EB69B 25%, #0F969C 50%, #10B981 75%, transparent 100%)'
              : 'linear-gradient(90deg, transparent 0%, #38BDF8 25%, #0284C7 50%, #60A5FA 75%, transparent 100%)',
        }}
      />

      {/* 5. Shimmering Starlight Points */}
      <div className="absolute inset-0 opacity-25">
        <div className="absolute top-[12%] left-[25%] w-1.5 h-1.5 rounded-full bg-emerald-200 animate-ping" />
        <div className="absolute top-[28%] left-[78%] w-1.5 h-1.5 rounded-full bg-cyan-200 animate-pulse" />
        <div className="absolute top-[65%] left-[15%] w-1 h-1 rounded-full bg-amber-200 animate-pulse" />
        <div className="absolute top-[82%] left-[62%] w-1.5 h-1.5 rounded-full bg-teal-200 animate-ping" />
      </div>
    </div>
  );
};
