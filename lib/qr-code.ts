import QRCode from 'qrcode';

export type VerifyQrType = 'receipt' | 'student';

export function buildVerifyUrl(params: {
  type: VerifyQrType;
  schoolCode?: string;
  ref: string;
  origin?: string;
}): string {
  const fallbackOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://aurora-pathshala.vercel.app';
  const base = (params.origin || fallbackOrigin).replace(/\/+$/, '');
  const code = (params.schoolCode || 'DVPS').trim().toUpperCase();
  const ref = params.ref.trim();
  return `${base}/verify?type=${params.type}&code=${encodeURIComponent(
    code
  )}&ref=${encodeURIComponent(ref)}`;
}

/**
 * Synchronously generates an ISO-18004 scannable QR code matrix.
 */
export function buildRealQrMatrix(text: string): boolean[][] {
  try {
    const qr = QRCode.create(text || 'https://aurora-pathshala.vercel.app/verify', {
      errorCorrectionLevel: 'M',
    });
    const size = qr.modules.size;
    const matrix: boolean[][] = [];
    for (let r = 0; r < size; r += 1) {
      const row: boolean[] = [];
      for (let c = 0; c < size; c += 1) {
        row.push(Boolean(qr.modules.get(r, c)));
      }
      matrix.push(row);
    }
    return matrix;
  } catch {
    return [[true]];
  }
}

/**
 * Generates a crisp, compact single-path ISO-18004 SVG QR code string
 * with proper quiet-zone margin for fast scanning on screen and printed A4 PDFs.
 */
export function buildRealQrSvgString(
  text: string,
  sizePx = 76,
  fg = '#0f172a',
  bg = '#ffffff'
): string {
  const matrix = buildRealQrMatrix(text);
  const n = matrix.length;
  const margin = 2;
  const total = n + margin * 2;

  const pathParts: string[] = [];
  for (let r = 0; r < n; r += 1) {
    for (let c = 0; c < n; c += 1) {
      if (matrix[r][c]) {
        pathParts.push(`M${c + margin},${r + margin}h1v1h-1z`);
      }
    }
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" style="display:block;background:${bg};border-radius:6px;"><rect width="${total}" height="${total}" fill="${bg}"/><path d="${pathParts.join('')}" fill="${fg}"/></svg>`;
}
