'use client';

import React from 'react';
import { useTheme } from '@/lib/theme-context';

/**
 * Ultra-lightweight GPU-friendly Aurora ambient backdrop.
 * Uses pure layered CSS radial gradients with ZERO heavy `filter: blur(140px)`
 * and ZERO infinite pulse repaints — identical rich aurora depth at locked 60fps
 * on both Android/iOS mobile GPUs and laptops.
 */
export const AuroraBackground: React.FC = React.memo(() => {
  const { theme } = useTheme();

  if (theme === 'white') {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 pointer-events-none z-0"
        style={{
          background:
            'radial-gradient(ellipse 70% 55% at 10% 4%, rgba(191, 219, 254, 0.55), transparent 64%), radial-gradient(ellipse 65% 55% at 92% 8%, rgba(224, 231, 255, 0.45), transparent 62%), radial-gradient(ellipse 60% 50% at 88% 96%, rgba(167, 243, 208, 0.34), transparent 65%), linear-gradient(180deg, #E8F0FA 0%, #EEF4FC 50%, #E7EFF9 100%)',
          contain: 'strict',
        }}
      />
    );
  }

  const darkBackdrop =
    theme === 'aurora'
      ? 'radial-gradient(ellipse 70% 55% at 38% 0%, rgba(15, 150, 156, 0.28), transparent 68%), radial-gradient(circle 48vmax at 6% 96%, rgba(16, 185, 129, 0.26), rgba(6, 78, 59, 0.14) 45%, transparent 72%), radial-gradient(circle 52vmax at 96% 88%, rgba(14, 116, 144, 0.24), transparent 70%), linear-gradient(155deg, rgba(15, 150, 156, 0.08) 0%, transparent 45%, rgba(16, 185, 129, 0.08) 100%)'
      : 'radial-gradient(ellipse 70% 55% at 38% 0%, rgba(2, 132, 199, 0.30), transparent 68%), radial-gradient(circle 48vmax at 6% 96%, rgba(56, 189, 248, 0.24), rgba(3, 105, 161, 0.14) 45%, transparent 72%), radial-gradient(circle 52vmax at 96% 88%, rgba(12, 112, 117, 0.22), transparent 70%), linear-gradient(155deg, rgba(56, 189, 248, 0.08) 0%, transparent 45%, rgba(14, 165, 233, 0.08) 100%)';

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0"
      style={{
        background: darkBackdrop,
        contain: 'strict',
      }}
    />
  );
});

AuroraBackground.displayName = 'AuroraBackground';
