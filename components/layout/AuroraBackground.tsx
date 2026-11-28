'use client';

import React from 'react';
import { useTheme } from '@/lib/theme-context';

export const AuroraBackground: React.FC = () => {
  const { theme } = useTheme();

  if (theme === 'white') {
    return null;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Aurora Ambient Glow Blobs */}
      <div
        className="absolute -top-[25%] -left-[10%] w-[60vw] h-[60vw] rounded-full blur-[130px] opacity-25 transition-all duration-700 animate-pulse"
        style={{
          background:
            theme === 'aurora'
              ? 'radial-gradient(circle, #0F969C 0%, #163832 70%, transparent 100%)'
              : 'radial-gradient(circle, #0284C7 0%, #082F49 70%, transparent 100%)',
        }}
      />
      <div
        className="absolute -bottom-[20%] -right-[10%] w-[70vw] h-[70vw] rounded-full blur-[150px] opacity-20 transition-all duration-700"
        style={{
          background:
            theme === 'aurora'
              ? 'radial-gradient(circle, #235347 0%, #051F20 70%, transparent 100%)'
              : 'radial-gradient(circle, #0369A1 0%, #041014 70%, transparent 100%)',
        }}
      />
      {/* Subtle Aurora Beam */}
      <div
        className="absolute top-1/4 left-1/3 w-[800px] h-[350px] -rotate-12 blur-[100px] opacity-15 pointer-events-none"
        style={{
          background:
            theme === 'aurora'
              ? 'linear-gradient(90deg, #8EB69B 0%, #0F969C 50%, #235347 100%)'
              : 'linear-gradient(90deg, #38BDF8 0%, #0284C7 50%, #075985 100%)',
        }}
      />
    </div>
  );
};
