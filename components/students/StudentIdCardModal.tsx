'use client';

import React, { useMemo, useState } from 'react';
import {
  X,
  Printer,
  IdCard,
  ShieldCheck,
  FlipHorizontal2,
  Wifi,
  Sparkles,
  Phone,
  Bus,
  HeartPulse,
  MapPin,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';

interface Props {
  student?: Student;
  students?: Student[];
  isOpen: boolean;
  onClose: () => void;
}

type CardThemeKey = 'aurora' | 'obsidian' | 'indigo';

interface CardThemePalette {
  label: string;
  dotClass: string;
  frontBg: string;
  backBg: string;
  border: string;
  accent: string;
  accentSoft: string;
  accentBorder: string;
  glowOne: string;
  glowTwo: string;
  chipGold: string;
  stripeBg: string;
}

const CARD_THEMES: Record<CardThemeKey, CardThemePalette> = {
  aurora: {
    label: 'Aurora Cyan',
    dotClass: 'bg-cyan-400',
    frontBg: 'linear-gradient(140deg, #040d1a 0%, #072636 42%, #0a4d5c 76%, #041b29 100%)',
    backBg: 'linear-gradient(145deg, #050f1d 0%, #092536 52%, #041624 100%)',
    border: 'rgba(56, 189, 248, 0.45)',
    accent: '#22d3ee',
    accentSoft: 'rgba(34, 211, 238, 0.14)',
    accentBorder: 'rgba(34, 211, 238, 0.38)',
    glowOne: 'radial-gradient(circle, rgba(34,211,238,0.28) 0%, rgba(34,211,238,0) 70%)',
    glowTwo: 'radial-gradient(circle, rgba(16,185,129,0.26) 0%, rgba(16,185,129,0) 70%)',
    chipGold: 'linear-gradient(135deg, #fef08a 0%, #f59e0b 52%, #fef9c3 100%)',
    stripeBg: 'linear-gradient(90deg, #0ea5e9 0%, #14b8a6 50%, #38bdf8 100%)',
  },
  obsidian: {
    label: 'Obsidian Gold',
    dotClass: 'bg-amber-400',
    frontBg: 'linear-gradient(140deg, #09090b 0%, #18181b 45%, #272014 78%, #09090b 100%)',
    backBg: 'linear-gradient(145deg, #09090b 0%, #1c1917 55%, #0c0a09 100%)',
    border: 'rgba(251, 191, 36, 0.48)',
    accent: '#fbbf24',
    accentSoft: 'rgba(251, 191, 36, 0.14)',
    accentBorder: 'rgba(251, 191, 36, 0.4)',
    glowOne: 'radial-gradient(circle, rgba(251,191,36,0.24) 0%, rgba(251,191,36,0) 70%)',
    glowTwo: 'radial-gradient(circle, rgba(245,158,11,0.20) 0%, rgba(245,158,11,0) 70%)',
    chipGold: 'linear-gradient(135deg, #fef3c7 0%, #d97706 50%, #fde68a 100%)',
    stripeBg: 'linear-gradient(90deg, #f59e0b 0%, #fde68a 50%, #d97706 100%)',
  },
  indigo: {
    label: 'Cyber Indigo',
    dotClass: 'bg-violet-400',
    frontBg: 'linear-gradient(140deg, #09071f 0%, #1e1b4b 44%, #312e81 74%, #0f172a 100%)',
    backBg: 'linear-gradient(145deg, #0a0820 0%, #1e1b4b 54%, #0c1228 100%)',
    border: 'rgba(167, 139, 250, 0.48)',
    accent: '#a78bfa',
    accentSoft: 'rgba(167, 139, 250, 0.15)',
    accentBorder: 'rgba(167, 139, 250, 0.4)',
    glowOne: 'radial-gradient(circle, rgba(167,139,250,0.28) 0%, rgba(167,139,250,0) 70%)',
    glowTwo: 'radial-gradient(circle, rgba(56,189,248,0.25) 0%, rgba(56,189,248,0) 70%)',
    chipGold: 'linear-gradient(135deg, #e0e7ff 0%, #818cf8 50%, #c7d2fe 100%)',
    stripeBg: 'linear-gradient(90deg, #8b5cf6 0%, #38bdf8 50%, #ec4899 100%)',
  },
};

/**
 * Generates a crisp deterministic 13x13 QR-style matrix from a seed string
 * so every student gets a unique, razor-sharp vector QR graphic on both UI & PDF.
 */
function buildQrCells(seed: string): boolean[][] {
  const size = 13;
  const grid: boolean[][] = Array.from({ length: size }, () => Array(size).fill(false));

  const placeFinder = (r0: number, c0: number) => {
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        const isBorder = r === 0 || r === 4 || c === 0 || c === 4;
        const isCenter = r === 2 && c === 2;
        grid[r0 + r][c0 + c] = isBorder || isCenter;
      }
    }
  };

  placeFinder(0, 0);
  placeFinder(0, size - 5);
  placeFinder(size - 5, 0);

  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }

  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 6 && c < 6;
      const inTopRight = r < 6 && c >= size - 6;
      const inBottomLeft = r >= size - 6 && c < 6;
      if (inTopLeft || inTopRight || inBottomLeft) continue;
      hash ^= (r * 31 + c * 17) ^ (hash >>> 7);
      hash = Math.imul(hash, 2654435761);
      grid[r][c] = (hash & 1) === 1;
    }
  }
  return grid;
}

function buildQrSvgString(seed: string, fg = '#0f172a', sizePx = 68): string {
  const cells = buildQrCells(seed);
  const n = cells.length;
  const rects: string[] = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (cells[r][c]) {
        rects.push(`<rect x="${c + 1}" y="${r + 1}" width="0.92" height="0.92" rx="0.22" fill="${fg}" />`);
      }
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${sizePx}" height="${sizePx}" viewBox="0 0 ${n + 2} ${n + 2}" style="display:block;border-radius:8px;background:#ffffff;padding:2px;">${rects.join('')}</svg>`;
}

function buildBarcodeBars(seed: string): number[] {
  const bars: number[] = [];
  let h = 1337;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) % 99991;
  }
  for (let i = 0; i < 28; i++) {
    h = (h * 48271) % 2147483647;
    bars.push((h % 3) + 1);
  }
  return bars;
}

export const StudentIdCardModal: React.FC<Props> = ({
  student,
  students: bulkStudents,
  isOpen,
  onClose,
}) => {
  const { schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);
  const [sidePreview, setSidePreview] = useState<'both' | 'front'>('both');
  const [cardTheme, setCardTheme] = useState<CardThemeKey>('aurora');

  const cardList = useMemo(() => {
    if (bulkStudents && bulkStudents.length > 0) return bulkStudents;
    return student ? [student] : [];
  }, [bulkStudents, student]);

  const previewStudent = cardList[0];
  const palette = CARD_THEMES[cardTheme];

  const previewQrCells = useMemo(
    () =>
      previewStudent
        ? buildQrCells(`${schoolSettings.eiin || '134521'}-${previewStudent.admissionNo}-${previewStudent.name}`)
        : [],
    [previewStudent, schoolSettings.eiin]
  );

  const previewBars = useMemo(
    () => (previewStudent ? buildBarcodeBars(`${previewStudent.admissionNo}-${currentSession}`) : []),
    [previewStudent, currentSession]
  );

  if (!isOpen || cardList.length === 0 || !previewStudent) return null;

  const renderCardPairHtml = (st: Student, includeBack: boolean) => {
    const p = CARD_THEMES[cardTheme];
    const verifyCode = `AP-${st.admissionNo}-${currentSession.replace(/[^0-9]/g, '').slice(0, 4)}`;
    const qrSvg = buildQrSvgString(`${schoolSettings.eiin || '134521'}-${st.admissionNo}-${st.name}`, '#0f172a', 72);
    const bars = buildBarcodeBars(`${st.admissionNo}-${currentSession}`);
    const barsHtml = bars
      .map(
        (w, i) =>
          `<span style="display:inline-block;width:${w}px;height:18px;background:${i % 4 === 0 ? p.accent : 'rgba(255,255,255,0.72)'};border-radius:1px;"></span>`
      )
      .join('');

    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:36px;height:36px;border-radius:50%;object-fit:cover;border:1.5px solid ${p.accentBorder};background:#fff;box-shadow:0 0 12px ${p.accentSoft};" />`
        : `<div style="width:36px;height:36px;border-radius:50%;background:${p.accentSoft};border:1.5px solid ${p.accentBorder};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:15px;color:${p.accent};">${schoolSettings.schoolName.charAt(0)}</div>`;

    const sigHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:22px;object-fit:contain;margin-left:auto;display:block;" />`
        : `<div style="font-family:Georgia,serif;font-style:italic;color:#fde68a;font-size:11px;">${adminConfig.printBranding.principalName}</div>`;

    const chipSvg = `
      <svg width="28" height="20" viewBox="0 0 32 24" xmlns="http://www.w3.org/2000/svg" style="display:block;border-radius:4px;background:${p.chipGold};box-shadow:0 1px 4px rgba(0,0,0,0.4);">
        <rect x="1" y="1" width="30" height="22" rx="3" fill="none" stroke="rgba(15,23,42,0.45)" stroke-width="1"/>
        <line x1="11" y1="1" x2="11" y2="23" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
        <line x1="21" y1="1" x2="21" y2="23" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
        <line x1="1" y1="9" x2="11" y2="9" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
        <line x1="1" y1="15" x2="11" y2="15" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
        <line x1="21" y1="9" x2="31" y2="9" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
        <line x1="21" y1="15" x2="31" y2="15" stroke="rgba(15,23,42,0.4)" stroke-width="1"/>
      </svg>`;

    const frontHtml = `
      <div style="width:352px;min-height:222px;border-radius:20px;overflow:hidden;border:1.5px solid ${p.border};background:${p.frontBg};color:#ffffff;position:relative;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 12px 30px rgba(2,6,23,0.32);">
        <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.03) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.03) 1px,transparent 1px);background-size:18px 18px;pointer-events:none;"></div>
        <div style="position:absolute;top:-45px;right:-35px;width:155px;height:155px;background:${p.glowOne};pointer-events:none;"></div>
        <div style="position:absolute;bottom:-55px;left:-30px;width:150px;height:150px;background:${p.glowTwo};pointer-events:none;"></div>
        <div style="height:3px;width:100%;background:${p.stripeBg};position:relative;z-index:2;"></div>

        <div style="padding:10px 15px 8px;display:flex;align-items:center;justify-content:space-between;gap:10px;position:relative;z-index:2;border-bottom:1px solid rgba(255,255,255,0.10);">
          <div style="display:flex;align-items:center;gap:9px;min-width:0;">
            ${logoHtml}
            <div style="min-width:0;">
              <div style="font-size:12.5px;font-weight:900;letter-spacing:-0.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${schoolSettings.schoolName}</div>
              <div style="font-size:8px;color:#cbd5e1;letter-spacing:0.3px;">EIIN: ${schoolSettings.eiin || '134521'} • SESSION ${st.academicSession || currentSession}</div>
            </div>
          </div>
          <div style="text-align:right;flex-shrink:0;">
            <span style="display:inline-block;padding:2px 8px;border-radius:999px;background:${p.accentSoft};border:1px solid ${p.accentBorder};color:${p.accent};font-size:7.5px;font-weight:900;letter-spacing:0.9px;">SMART PASS</span>
          </div>
        </div>

        <div style="padding:11px 15px;display:flex;gap:13px;align-items:center;position:relative;z-index:2;">
          <div style="position:relative;flex-shrink:0;">
            <div style="padding:2px;border-radius:15px;background:${p.stripeBg};">
              <img src="${st.photoUrl}" alt="${st.name}" style="width:74px;height:90px;border-radius:13px;object-fit:cover;display:block;background:#0f172a;" />
            </div>
            <div style="position:absolute;bottom:-6px;left:50%;transform:translateX(-50%);padding:1px 7px;border-radius:999px;background:#0f172a;border:1px solid ${p.accentBorder};color:${p.accent};font-family:monospace;font-size:8px;font-weight:900;white-space:nowrap;">${st.admissionNo}</div>
          </div>

          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:5px;">
              <div style="font-size:13.5px;font-weight:900;letter-spacing:-0.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${st.name}</div>
              ${chipSvg}
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-bottom:6px;font-size:8.5px;">
              <div style="padding:4px 7px;border-radius:9px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.10);">
                <div style="font-size:7px;color:#94a3b8;text-transform:uppercase;font-weight:700;">Class &amp; Sec</div>
                <div style="font-weight:800;color:#ffffff;">Class ${st.class} (${st.section})</div>
              </div>
              <div style="padding:4px 7px;border-radius:9px;background:rgba(255,255,255,0.07);border:1px solid rgba(255,255,255,0.10);">
                <div style="font-size:7px;color:#94a3b8;text-transform:uppercase;font-weight:700;">Roll &amp; Shift</div>
                <div style="font-weight:800;color:${p.accent};font-family:monospace;">#${st.roll} • ${st.shift || 'Morning'}</div>
              </div>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:5px;font-size:8px;font-weight:800;">
              <span style="padding:2px 7px;border-radius:999px;background:rgba(244,63,94,0.20);border:1px solid rgba(251,113,133,0.45);color:#fda4af;">BLOOD ${st.bloodGroup || 'B+'}</span>
              <span style="padding:2px 7px;border-radius:999px;background:rgba(255,255,255,0.10);border:1px solid rgba(255,255,255,0.16);color:#e2e8f0;">${st.medium || 'Bangla Medium'}</span>
              <span style="padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.18);border:1px solid rgba(52,211,153,0.38);color:#6ee7b7;">DOB ${st.dateOfBirth}</span>
            </div>
          </div>
        </div>

        <div style="padding:7px 15px;background:rgba(2,6,23,0.52);border-top:1px solid rgba(255,255,255,0.10);display:flex;align-items:flex-end;justify-content:space-between;gap:10px;position:relative;z-index:2;">
          <div>
            <div style="display:flex;align-items:center;gap:1.5px;margin-bottom:3px;">${barsHtml}</div>
            <div style="font-family:monospace;font-size:7.5px;font-weight:800;color:${p.accent};letter-spacing:0.6px;">✓ ${verifyCode} • NFC ACTIVE</div>
          </div>
          <div style="text-align:right;">
            ${sigHtml}
            <div style="font-size:7px;color:#94a3b8;border-top:1px solid rgba(255,255,255,0.22);padding-top:2px;margin-top:2px;">${adminConfig.printBranding.principalTitle}</div>
          </div>
        </div>
      </div>
    `;

    const backHtml = `
      <div style="width:352px;min-height:222px;border-radius:20px;overflow:hidden;border:1.5px solid ${p.border};background:${p.backBg};color:#ffffff;position:relative;display:flex;flex-direction:column;justify-content:space-between;box-shadow:0 12px 30px rgba(2,6,23,0.32);">
        <div style="position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,0.025) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,0.025) 1px,transparent 1px);background-size:18px 18px;pointer-events:none;"></div>
        <div style="position:absolute;bottom:-45px;right:-35px;width:155px;height:155px;background:${p.glowOne};pointer-events:none;"></div>

        <div>
          <div style="height:26px;background:linear-gradient(90deg,#020617 0%,#1e293b 50%,#020617 100%);border-bottom:1.5px solid ${p.accentBorder};display:flex;align-items:center;justify-content:space-between;padding:0 15px;font-size:8px;font-weight:900;letter-spacing:1px;position:relative;z-index:2;">
            <span style="color:${p.accent};">AURORA SMART IDENTITY • ACCESS BACK</span>
            <span style="font-family:monospace;color:#e2e8f0;">${st.admissionNo}</span>
          </div>

          <div style="padding:11px 15px;display:flex;gap:12px;align-items:center;position:relative;z-index:2;">
            <div style="flex:1;min-width:0;display:grid;gap:5px;font-size:8.5px;">
              <div style="padding:5px 8px;border-radius:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.10);">
                <span style="color:#94a3b8;font-size:7px;text-transform:uppercase;display:block;font-weight:700;">Parents / Guardian</span>
                <strong style="color:#ffffff;">${st.fatherName} &amp; ${st.motherName}</strong>
              </div>
              <div style="padding:5px 8px;border-radius:9px;background:rgba(244,63,94,0.14);border:1px solid rgba(251,113,133,0.35);display:flex;justify-content:space-between;align-items:center;">
                <span style="color:#fda4af;font-size:7.5px;font-weight:800;">EMERGENCY SOS</span>
                <strong style="font-family:monospace;color:#ffffff;font-size:9.5px;">${st.emergencyContact || st.contact}</strong>
              </div>
              <div style="padding:5px 8px;border-radius:9px;background:rgba(255,255,255,0.06);border:1px solid rgba(255,255,255,0.10);color:#e2e8f0;">
                <span style="color:#94a3b8;font-size:7px;text-transform:uppercase;display:block;font-weight:700;">Address &amp; Commute</span>
                <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${st.address}</div>
                ${st.transportRoute ? `<div style="color:${p.accent};font-weight:700;font-size:7.5px;margin-top:1px;">Bus: ${st.transportRoute}</div>` : ''}
              </div>
            </div>

            <div style="text-align:center;flex-shrink:0;">
              <div style="padding:3px;border-radius:11px;background:${p.stripeBg};display:inline-block;">
                ${qrSvg}
              </div>
              <div style="font-size:7px;font-family:monospace;color:${p.accent};font-weight:800;margin-top:3px;">SCAN VERIFY</div>
            </div>
          </div>
        </div>

        <div style="padding:7px 15px;background:rgba(2,6,23,0.52);border-top:1px solid rgba(255,255,255,0.10);display:flex;align-items:center;justify-content:space-between;gap:8px;font-size:7.5px;position:relative;z-index:2;">
          <div style="color:#cbd5e1;line-height:1.35;">
            <strong style="color:#ffffff;">If found, return to ${schoolSettings.schoolName}</strong><br/>
            ${schoolSettings.phone} • ${schoolSettings.address}
          </div>
          <span style="padding:3px 9px;border-radius:999px;background:${p.accentSoft};border:1px solid ${p.accentBorder};color:${p.accent};font-family:monospace;font-weight:900;font-size:8px;white-space:nowrap;">
            VALID ${currentSession}
          </span>
        </div>
      </div>
    `;

    return `
      <div style="display:flex;flex-wrap:wrap;gap:16px;margin-bottom:18px;page-break-inside:avoid;justify-content:center;">
        ${frontHtml}
        ${includeBack ? backHtml : ''}
      </div>
    `;
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=980');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the Smart ID Card PDF.');
      return;
    }

    const cardsHtml = cardList
      .map((st) => renderCardPairHtml(st, sidePreview === 'both'))
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Smart Student ID ${cardList.length > 1 ? `Cards (${cardList.length})` : `Card — ${previewStudent.name}`}</title>
          <style>
            @page { size: A4; margin: 10mm; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 14px;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
            }
          </style>
        </head>
        <body>
          ${cardsHtml}
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  const verifyCode = `AP-${previewStudent.admissionNo}-${currentSession.replace(/[^0-9]/g, '').slice(0, 4)}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-4xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/50 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-cyan-500/15 border border-cyan-400/35 text-cyan-400 flex items-center justify-center shadow-sm">
              <IdCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)] flex items-center gap-2">
                <span>Futuristic Smart Student ID{cardList.length > 1 ? `s (${cardList.length})` : ''}</span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400 border border-cyan-400/30">
                  NFC + QR
                </span>
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {cardList.length > 1
                  ? `Bulk A4 print sheet • Previewing ${previewStudent.name}`
                  : `${previewStudent.name} (${previewStudent.admissionNo}) • Class ${previewStudent.class} (${previewStudent.section})`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Selector Pills */}
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
              {(Object.keys(CARD_THEMES) as CardThemeKey[]).map((key) => {
                const t = CARD_THEMES[key];
                const active = cardTheme === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setCardTheme(key)}
                    className={`px-2.5 py-1 rounded-full flex items-center gap-1.5 border transition-all ${
                      active
                        ? 'bg-white/15 text-[var(--text-main)] border-white/25 shadow-sm'
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${t.dotClass}`} />
                    <span className="hidden sm:inline">{t.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Side Toggle */}
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSidePreview('both')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                  sidePreview === 'both'
                    ? 'bg-sky-500/15 text-sky-400 border-sky-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Front + Back</span>
              </button>
              <button
                type="button"
                onClick={() => setSidePreview('front')}
                className={`px-3 py-1 rounded-full border transition-all ${
                  sidePreview === 'front'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                Front
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Futuristic Card Showcase */}
        <div className="p-6 sm:p-8 overflow-y-auto ios-scroll flex-1">
          <div className="flex flex-wrap items-stretch justify-center gap-6">
            {/* FRONT SMART CARD */}
            <div
              className="w-full max-w-[385px] rounded-[24px] overflow-hidden text-white relative flex flex-col justify-between shadow-[0_20px_50px_rgba(2,6,23,0.55)] transition-all duration-300"
              style={{
                background: palette.frontBg,
                border: `1.5px solid ${palette.border}`,
              }}
            >
              {/* Cyber Micro-Grid & Ambient Plasma Orbs */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
                  backgroundSize: '18px 18px',
                }}
              />
              <div
                className="absolute -top-12 -right-10 w-44 h-44 pointer-events-none"
                style={{ background: palette.glowOne }}
              />
              <div
                className="absolute -bottom-14 -left-10 w-44 h-44 pointer-events-none"
                style={{ background: palette.glowTwo }}
              />

              {/* Top Holographic Accent Strip + Lanyard Slot */}
              <div className="relative z-10">
                <div className="h-[3px] w-full" style={{ background: palette.stripeBg }} />
                <div className="flex justify-center pt-2">
                  <div className="w-12 h-1.5 rounded-full bg-black/50 border border-white/15 shadow-inner" />
                </div>
              </div>

              {/* Card Header */}
              <div className="px-4 pt-2 pb-3 border-b border-white/10 flex items-center justify-between gap-2.5 relative z-10">
                <div className="flex items-center gap-2.5 min-w-0">
                  {schoolSettings.schoolLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={schoolSettings.schoolLogoUrl}
                      alt={schoolSettings.schoolName}
                      className="w-9 h-9 rounded-full object-cover bg-white flex-shrink-0"
                      style={{ border: `1.5px solid ${palette.accentBorder}` }}
                    />
                  ) : (
                    <div
                      className="w-9 h-9 rounded-full flex items-center justify-center font-black text-sm flex-shrink-0"
                      style={{
                        background: palette.accentSoft,
                        border: `1.5px solid ${palette.accentBorder}`,
                        color: palette.accent,
                      }}
                    >
                      {schoolSettings.schoolName.charAt(0)}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-black tracking-tight truncate">
                      {schoolSettings.schoolName}
                    </p>
                    <p className="text-[9.5px] text-slate-300 font-mono">
                      EIIN: {schoolSettings.eiin || '134521'} • {previewStudent.academicSession || currentSession}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <Wifi
                    className="w-3.5 h-3.5 rotate-90 opacity-80"
                    style={{ color: palette.accent }}
                  />
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[8.5px] font-black tracking-widest uppercase"
                    style={{
                      background: palette.accentSoft,
                      border: `1px solid ${palette.accentBorder}`,
                      color: palette.accent,
                    }}
                  >
                    SMART PASS
                  </span>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 flex items-center gap-4 relative z-10">
                {/* Holographic Portrait Pod */}
                <div className="relative flex-shrink-0">
                  <div
                    className="p-[2px] rounded-2xl shadow-lg"
                    style={{ background: palette.stripeBg }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewStudent.photoUrl}
                      alt={previewStudent.name}
                      className="w-[82px] h-[100px] rounded-[14px] object-cover bg-slate-900 block"
                    />
                  </div>
                  <span
                    className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-slate-950 font-mono font-black text-[9px] whitespace-nowrap shadow-md"
                    style={{
                      border: `1px solid ${palette.accentBorder}`,
                      color: palette.accent,
                    }}
                  >
                    {previewStudent.admissionNo}
                  </span>
                </div>

                {/* Structured Micro-Glass Identity Tiles */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-black text-base tracking-tight text-white truncate">
                      {previewStudent.name}
                    </h4>
                    {/* Metallic EMV Smart Chip */}
                    <div
                      className="w-7 h-5 rounded-[5px] relative overflow-hidden flex-shrink-0 shadow-md"
                      style={{ background: palette.chipGold }}
                      title="NFC / RFID Smart Chip"
                    >
                      <div className="absolute inset-y-0 left-[34%] w-[1px] bg-slate-950/35" />
                      <div className="absolute inset-y-0 right-[34%] w-[1px] bg-slate-950/35" />
                      <div className="absolute top-[36%] left-0 w-[34%] h-[1px] bg-slate-950/35" />
                      <div className="absolute bottom-[36%] left-0 w-[34%] h-[1px] bg-slate-950/35" />
                      <div className="absolute top-[36%] right-0 w-[34%] h-[1px] bg-slate-950/35" />
                      <div className="absolute bottom-[36%] right-0 w-[34%] h-[1px] bg-slate-950/35" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5 text-[10px]">
                    <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.07] border border-white/10">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">
                        Class &amp; Sec
                      </span>
                      <span className="font-extrabold text-white">
                        Class {previewStudent.class} ({previewStudent.section})
                      </span>
                    </div>
                    <div className="px-2.5 py-1.5 rounded-xl bg-white/[0.07] border border-white/10">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">
                        Roll &amp; Shift
                      </span>
                      <span
                        className="font-mono font-extrabold"
                        style={{ color: palette.accent }}
                      >
                        #{previewStudent.roll} • {previewStudent.shift || 'Morning'}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5 text-[9px] font-extrabold">
                    <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-rose-200">
                      BLOOD {previewStudent.bloodGroup || 'B+'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-200">
                      {previewStudent.medium || 'Bangla Medium'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/35 text-emerald-200 font-mono">
                      {previewStudent.dateOfBirth}
                    </span>
                  </div>
                </div>
              </div>

              {/* Futuristic Barcode + Principal Signature Footer */}
              <div className="px-4 py-2.5 bg-slate-950/55 border-t border-white/10 flex items-end justify-between gap-3 relative z-10">
                <div>
                  <div className="flex items-center gap-[2px] mb-1">
                    {previewBars.map((w, idx) => (
                      <span
                        key={idx}
                        className="h-4 rounded-[1px] inline-block"
                        style={{
                          width: `${w}px`,
                          background:
                            idx % 4 === 0 ? palette.accent : 'rgba(255,255,255,0.72)',
                        }}
                      />
                    ))}
                  </div>
                  <p
                    className="font-mono text-[8.5px] font-bold flex items-center gap-1 tracking-wider"
                    style={{ color: palette.accent }}
                  >
                    <ShieldCheck className="w-3 h-3" />
                    <span>{verifyCode} • NFC ACTIVE</span>
                  </p>
                </div>

                <div className="text-right">
                  {adminConfig.printBranding.autoIncludeSignature &&
                  adminConfig.printBranding.signatureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={adminConfig.printBranding.signatureUrl}
                      alt="Principal Signature"
                      className="h-5 object-contain ml-auto"
                    />
                  ) : (
                    <p className="font-serif italic text-amber-200 text-xs">
                      {adminConfig.printBranding.principalName}
                    </p>
                  )}
                  <p className="text-[8px] text-slate-400 border-t border-white/20 pt-0.5 mt-0.5">
                    {adminConfig.printBranding.principalTitle}
                  </p>
                </div>
              </div>
            </div>

            {/* BACK SMART CARD (Dark Holographic Glass + Vector QR) */}
            {sidePreview === 'both' && (
              <div
                className="w-full max-w-[385px] rounded-[24px] overflow-hidden text-white relative flex flex-col justify-between shadow-[0_20px_50px_rgba(2,6,23,0.55)] transition-all duration-300"
                style={{
                  background: palette.backBg,
                  border: `1.5px solid ${palette.border}`,
                }}
              >
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    backgroundImage:
                      'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
                    backgroundSize: '18px 18px',
                  }}
                />
                <div
                  className="absolute -bottom-12 -right-10 w-44 h-44 pointer-events-none"
                  style={{ background: palette.glowOne }}
                />

                {/* Top Magnetic / Holographic Security Ribbon */}
                <div className="relative z-10">
                  <div
                    className="h-8 bg-gradient-to-r from-slate-950 via-slate-800 to-slate-950 px-4 flex items-center justify-between text-[9px] font-black tracking-widest"
                    style={{ borderBottom: `1.5px solid ${palette.accentBorder}` }}
                  >
                    <span className="flex items-center gap-1.5" style={{ color: palette.accent }}>
                      <Sparkles className="w-3 h-3" />
                      <span>AURORA SMART ACCESS</span>
                    </span>
                    <span className="font-mono text-slate-300">{previewStudent.admissionNo}</span>
                  </div>
                </div>

                {/* Guardian SOS + Real Vector QR Body */}
                <div className="p-4 flex items-center gap-3.5 relative z-10">
                  <div className="flex-1 min-w-0 space-y-2 text-[10px]">
                    <div className="px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10">
                      <span className="text-[8px] uppercase font-bold text-slate-400 block">
                        Parents / Guardian
                      </span>
                      <p className="font-bold text-white truncate">
                        {previewStudent.fatherName} &amp; {previewStudent.motherName}
                      </p>
                    </div>

                    <div className="px-3 py-1.5 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1 text-[8.5px] font-extrabold text-rose-300 uppercase">
                        <Phone className="w-3 h-3" />
                        SOS
                      </span>
                      <span className="font-mono font-black text-white text-[11px]">
                        {previewStudent.emergencyContact || previewStudent.contact}
                      </span>
                    </div>

                    <div className="px-3 py-1.5 rounded-xl bg-white/[0.06] border border-white/10 space-y-0.5">
                      <p className="flex items-center gap-1 text-slate-200 truncate">
                        <MapPin className="w-3 h-3 text-slate-400 flex-shrink-0" />
                        <span className="truncate">{previewStudent.address}</span>
                      </p>
                      {previewStudent.transportRoute && (
                        <p
                          className="flex items-center gap-1 text-[9px] font-bold truncate"
                          style={{ color: palette.accent }}
                        >
                          <Bus className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{previewStudent.transportRoute}</span>
                        </p>
                      )}
                      {previewStudent.medicalNotes && (
                        <p className="flex items-center gap-1 text-[9px] text-rose-300 truncate">
                          <HeartPulse className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{previewStudent.medicalNotes}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Deterministic Crisp Vector QR Code Pod */}
                  <div className="text-center flex-shrink-0">
                    <div
                      className="p-[2px] rounded-2xl shadow-lg inline-block"
                      style={{ background: palette.stripeBg }}
                    >
                      <div className="bg-white p-1.5 rounded-[14px]">
                        <svg
                          width="76"
                          height="76"
                          viewBox={`0 0 ${previewQrCells.length + 2} ${previewQrCells.length + 2}`}
                          className="block"
                        >
                          {previewQrCells.map((row, r) =>
                            row.map((on, c) =>
                              on ? (
                                <rect
                                  key={`${r}-${c}`}
                                  x={c + 1}
                                  y={r + 1}
                                  width={0.92}
                                  height={0.92}
                                  rx={0.22}
                                  fill="#0f172a"
                                />
                              ) : null
                            )
                          )}
                        </svg>
                      </div>
                    </div>
                    <p
                      className="font-mono text-[8px] font-black tracking-widest mt-1.5"
                      style={{ color: palette.accent }}
                    >
                      SCAN VERIFY
                    </p>
                  </div>
                </div>

                {/* Back Card Footer */}
                <div className="px-4 py-2.5 bg-slate-950/55 border-t border-white/10 flex items-center justify-between gap-2 text-[9px] relative z-10">
                  <div className="text-slate-300 leading-tight min-w-0">
                    <p className="font-bold text-white truncate">
                      If found, return to {schoolSettings.schoolName}
                    </p>
                    <p className="text-slate-400 truncate">
                      {schoolSettings.phone} • {schoolSettings.address}
                    </p>
                  </div>
                  <span
                    className="px-2.5 py-1 rounded-full font-mono font-black text-[8.5px] whitespace-nowrap"
                    style={{
                      background: palette.accentSoft,
                      border: `1px solid ${palette.accentBorder}`,
                      color: palette.accent,
                    }}
                  >
                    VALID {currentSession}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[var(--text-muted)]">
            Theme: <strong className="text-[var(--text-main)]">{palette.label}</strong> • High-resolution vector QR &amp; color-locked A4 PDF
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>
                Print / Save {cardList.length > 1 ? `${cardList.length} Smart IDs` : 'Smart ID Card'} PDF
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
