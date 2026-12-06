'use client';

import React, { useMemo } from 'react';
import { buildRealQrMatrix } from '@/lib/qr-code';

interface ScannableQrCodeProps {
  value: string;
  size?: number;
  fgColor?: string;
  bgColor?: string;
  className?: string;
}

/**
 * Renders a razor-sharp ISO-18004 scannable SVG QR code with proper quiet zone.
 */
export const ScannableQrCode: React.FC<ScannableQrCodeProps> = ({
  value,
  size = 76,
  fgColor = '#0f172a',
  bgColor = '#ffffff',
  className = '',
}) => {
  const { total, pathData } = useMemo(() => {
    const matrix = buildRealQrMatrix(value);
    const n = matrix.length;
    const margin = 2;
    const parts: string[] = [];
    for (let r = 0; r < n; r += 1) {
      for (let c = 0; c < n; c += 1) {
        if (matrix[r][c]) {
          parts.push(`M${c + margin},${r + margin}h1v1h-1z`);
        }
      }
    }
    return { total: n + margin * 2, pathData: parts.join('') };
  }, [value]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox={`0 0 ${total} ${total}`}
      shapeRendering="crispEdges"
      className={`block ${className}`}
      role="img"
      aria-label="Scannable Verification QR Code"
    >
      <rect width={total} height={total} fill={bgColor} />
      <path d={pathData} fill={fgColor} />
    </svg>
  );
};
