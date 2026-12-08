'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Printer, ShieldCheck, Wifi, Sparkles } from 'lucide-react';
import { SchoolSettings, Student } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { loadAdminConfig } from '@/components/settings/admin-store';

interface StudentSmartIdPreviewProps {
  student: Student;
  schoolSettings: SchoolSettings;
}

type IdThemeKey = 'crimson' | 'navy' | 'emerald' | 'violet' | 'ocean' | 'obsidian';

interface IdCardTheme {
  key: IdThemeKey;
  label: string;
  primary: string;
  primaryDark: string;
  accent: string;
  tintBg: string;
  tintBorder: string;
}

const ID_CARD_THEMES: IdCardTheme[] = [
  {
    key: 'crimson',
    label: 'Imperial Crimson',
    primary: '#7D1234',
    primaryDark: '#4D0920',
    accent: '#E8A838',
    tintBg: '#FDF2F4',
    tintBorder: '#F5C2CE',
  },
  {
    key: 'navy',
    label: 'Midnight Navy',
    primary: '#102A63',
    primaryDark: '#09193D',
    accent: '#E8A838',
    tintBg: '#EFF6FF',
    tintBorder: '#BFDBFE',
  },
  {
    key: 'emerald',
    label: 'Royal Emerald',
    primary: '#063D3A',
    primaryDark: '#032624',
    accent: '#F59E0B',
    tintBg: '#ECFDF5',
    tintBorder: '#A7F3D0',
  },
  {
    key: 'violet',
    label: 'Royal Violet',
    primary: '#4C1D95',
    primaryDark: '#2E1065',
    accent: '#F59E0B',
    tintBg: '#F5F3FF',
    tintBorder: '#DDD6FE',
  },
  {
    key: 'ocean',
    label: 'Cyber Ocean',
    primary: '#0B5269',
    primaryDark: '#063342',
    accent: '#22D3EE',
    tintBg: '#ECFEFF',
    tintBorder: '#A5F3FC',
  },
  {
    key: 'obsidian',
    label: 'Obsidian Gold',
    primary: '#18181B',
    primaryDark: '#09090B',
    accent: '#F59E0B',
    tintBg: '#F4F4F5',
    tintBorder: '#D4D4D8',
  },
];

const THEME_STORAGE_KEY = 'aurora-smart-id-theme-v2';

function escapeHtml(val?: string | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const StudentSmartIdPreview: React.FC<StudentSmartIdPreviewProps> = ({
  student,
  schoolSettings,
}) => {
  const { activeSchool } = useAuth();
  const [selectedThemeKey, setSelectedThemeKey] = useState<IdThemeKey>('crimson');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY) as IdThemeKey | null;
      if (saved && ID_CARD_THEMES.some((t) => t.key === saved)) {
        setSelectedThemeKey(saved);
      }
    } catch {
      // ignore
    }
  }, []);

  const handleSelectTheme = (key: IdThemeKey) => {
    setSelectedThemeKey(key);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, key);
    } catch {
      // ignore
    }
  };

  const activeTheme = useMemo(
    () => ID_CARD_THEMES.find((t) => t.key === selectedThemeKey) || ID_CARD_THEMES[0],
    [selectedThemeKey]
  );

  const adminConfig = useMemo(() => loadAdminConfig(), []);
  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const schoolName = schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';
  const schoolSub =
    schoolSettings.address || `EIIN: ${schoolSettings.eiin || '134521'} • ${schoolSettings.board || 'Dhaka Board'}`;

  const verifyUrl = useMemo(
    () =>
      buildVerifyUrl({
        type: 'student',
        schoolCode,
        ref: student.admissionNo,
      }),
    [schoolCode, student.admissionNo]
  );

  const classBadgeText =
    student.class && student.class !== '—'
      ? `Class ${student.class}${student.section && student.section !== '—' ? ` • Section ${student.section}` : ''}`
      : `Session ${student.academicSession}`;

  const emergencyLine = `${student.guardianName || student.fatherName} — ${
    student.emergencyContact || student.contact || 'School Office'
  }`;

  // Clean high-DPI standalone print sheet (Front + Back side-by-side, zero app UI clutter)
  const handlePrintFrontBack = () => {
    if (typeof window === 'undefined') return;
    const t = activeTheme;
    const qrSvg = buildRealQrSvgString(verifyUrl, 96, '#0f172a', '#ffffff');
    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<img src="${escapeHtml(schoolSettings.schoolLogoUrl)}" alt="Logo" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.9);background:#fff;flex-shrink:0;" />`
      : `<div style="width:42px;height:42px;border-radius:50%;background:#fff;color:${t.primary};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;flex-shrink:0;">${escapeHtml(
          schoolName.charAt(0).toUpperCase()
        )}</div>`;

    const signatureHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${escapeHtml(
            adminConfig.printBranding.signatureUrl
          )}" alt="Principal Signature" style="height:22px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="font-family:Georgia,serif;font-style:italic;font-size:11px;color:#334155;margin-bottom:2px;">${escapeHtml(
            adminConfig.printBranding.principalName || 'Principal'
          )}</div>`;

    const printHtml = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(student.name)} — Smart ID Card (Front + Back)</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0; padding: 28px;
      background: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      display: flex; flex-direction: column; align-items: center; gap: 20px;
    }
    .pair { display: flex; flex-wrap: wrap; gap: 26px; justify-content: center; }
    .card {
      width: 312px; height: 496px; border-radius: 20px; overflow: hidden;
      background: #ffffff; color: #0f172a;
      box-shadow: 0 18px 42px rgba(15,23,42,0.18);
      border: 1px solid #e2e8f0;
      display: flex; flex-direction: column; justify-content: space-between;
      position: relative;
    }
    .front-header {
      height: 128px; padding: 16px 18px 0; position: relative; color: #ffffff;
      background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0 8px, transparent 8px 16px),
                  linear-gradient(135deg, ${t.primary} 0%, ${t.primaryDark} 100%);
    }
    .header-row { display: flex; align-items: center; gap: 11px; position: relative; z-index: 2; }
    .school-title { font-size: 13px; font-weight: 900; letter-spacing: 0.3px; text-transform: uppercase; line-height: 1.2; }
    .school-sub { font-size: 9.5px; opacity: 0.85; margin-top: 2px; }
    .curve { position: absolute; bottom: -1px; left: 0; width: 100%; height: 28px; display: block; }
    .photo-wrap {
      width: 106px; height: 116px; margin: -56px auto 0; position: relative; z-index: 3;
      border-radius: 16px; padding: 3px;
      background: linear-gradient(135deg, ${t.accent}, #fde68a, ${t.accent});
      box-shadow: 0 10px 24px rgba(15,23,42,0.22);
    }
    .photo-wrap img { width: 100%; height: 100%; object-fit: cover; border-radius: 13px; display: block; border: 2px solid #fff; }
    .name-block { text-align: center; padding: 10px 18px 4px; }
    .stu-name { font-size: 17px; font-weight: 900; letter-spacing: 0.4px; text-transform: uppercase; color: #0f172a; margin: 0; }
    .cls-pill {
      display: inline-block; margin-top: 6px; padding: 4px 16px; border-radius: 999px;
      background: ${t.primary}; color: #fff; font-size: 10.5px; font-weight: 800; letter-spacing: 0.3px;
    }
    .kv-table { padding: 10px 22px 0; font-size: 10.5px; line-height: 1.75; }
    .kv-row { display: grid; grid-template-columns: 74px 10px 1fr; align-items: baseline; }
    .kv-label { font-size: 9px; font-weight: 800; color: #64748b; text-transform: uppercase; letter-spacing: 0.5px; }
    .kv-val { font-weight: 800; color: #0f172a; word-break: break-word; }
    .front-footer { padding: 10px 20px 12px; display: flex; align-items: flex-end; justify-content: space-between; }
    .session-box { border: 1.5px solid #cbd5e1; border-radius: 10px; padding: 4px 10px; text-align: center; }
    .session-k { font-size: 7px; font-weight: 800; letter-spacing: 0.8px; color: #64748b; text-transform: uppercase; }
    .session-v { font-size: 11px; font-weight: 900; color: #0f172a; font-family: ui-monospace, monospace; }
    .sig-box { text-align: center; min-width: 96px; }
    .sig-line { border-top: 1px solid #94a3b8; padding-top: 3px; font-size: 9px; font-weight: 700; color: #475569; }
    .bottom-trim { height: 7px; background: ${t.primary}; border-top: 2.5px solid ${t.accent}; }
    .back-header {
      padding: 15px 18px 13px; text-align: center; color: #ffffff;
      background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0 8px, transparent 8px 16px),
                  linear-gradient(135deg, ${t.primary} 0%, ${t.primaryDark} 100%);
      border-bottom: 3.5px solid ${t.accent};
    }
    .back-body { padding: 16px 20px; flex: 1; display: flex; flex-direction: column; gap: 12px; }
    .emergency {
      background: ${t.tintBg}; border: 1px solid ${t.tintBorder}; border-left: 4px solid ${t.primary};
      border-radius: 10px; padding: 8px 12px;
    }
    .qr-row { display: flex; align-items: center; gap: 14px; padding: 4px 0; }
    .qr-frame { padding: 6px; border: 1.5px solid #cbd5e1; border-radius: 12px; background: #fff; flex-shrink: 0; }
    .back-footer-strip {
      background: ${t.primary}; color: #fff; text-align: center;
      padding: 8px 12px; font-size: 8.5px; font-weight: 900; letter-spacing: 0.8px; text-transform: uppercase;
    }
    @media print {
      body { background: #ffffff; padding: 12mm; }
      .card { box-shadow: none; break-inside: avoid; }
    }
  </style>
</head>
<body>
  <div class="pair">
    <!-- FRONT -->
    <div class="card">
      <div>
        <div class="front-header">
          <div class="header-row">
            ${logoHtml}
            <div style="min-width:0;">
              <div class="school-title">${escapeHtml(schoolName)}</div>
              <div class="school-sub">${escapeHtml(schoolSub)}</div>
            </div>
          </div>
          <svg class="curve" viewBox="0 0 312 28" preserveAspectRatio="none">
            <path d="M0,18 Q156,-6 312,18 L312,28 L0,28 Z" fill="${t.accent}" />
            <path d="M0,22 Q156,-1 312,22 L312,28 L0,28 Z" fill="#ffffff" />
          </svg>
        </div>

        <div class="photo-wrap">
          <img src="${escapeHtml(student.photoUrl)}" alt="${escapeHtml(student.name)}" />
        </div>

        <div class="name-block">
          <h1 class="stu-name">${escapeHtml(student.name)}</h1>
          <div class="cls-pill">${escapeHtml(classBadgeText)}</div>
        </div>

        <div class="kv-table">
          <div class="kv-row"><span class="kv-label">ADM NO</span><span>:</span><span class="kv-val">${escapeHtml(student.admissionNo)}</span></div>
          <div class="kv-row"><span class="kv-label">ROLL NO</span><span>:</span><span class="kv-val">#${escapeHtml(student.roll)}</span></div>
          <div class="kv-row"><span class="kv-label">FATHER</span><span>:</span><span class="kv-val">${escapeHtml(student.fatherName)}</span></div>
          <div class="kv-row"><span class="kv-label">D.O.B</span><span>:</span><span class="kv-val">${escapeHtml(student.dateOfBirth)}</span></div>
          <div class="kv-row"><span class="kv-label">BLOOD</span><span>:</span><span class="kv-val" style="color:#be123c;">${escapeHtml(student.bloodGroup || 'On File')}</span></div>
          <div class="kv-row"><span class="kv-label">MOBILE</span><span>:</span><span class="kv-val">${escapeHtml(student.contact)}</span></div>
          <div class="kv-row"><span class="kv-label">ADDRESS</span><span>:</span><span class="kv-val">${escapeHtml(student.address)}</span></div>
        </div>
      </div>

      <div>
        <div class="front-footer">
          <div class="session-box">
            <div class="session-k">SESSION</div>
            <div class="session-v">${escapeHtml(student.academicSession)}</div>
          </div>
          <div class="sig-box">
            ${signatureHtml}
            <div class="sig-line">Principal</div>
          </div>
        </div>
        <div class="bottom-trim"></div>
      </div>
    </div>

    <!-- BACK -->
    <div class="card">
      <div class="back-header">
        <div style="font-size:13px;font-weight:900;text-transform:uppercase;letter-spacing:0.4px;">${escapeHtml(schoolName)}</div>
        <div style="font-size:8.5px;font-weight:700;letter-spacing:1.4px;opacity:0.85;margin-top:2px;">STUDENT IDENTITY CARD</div>
      </div>

      <div class="back-body">
        <div style="font-size:10px;line-height:1.8;">
          <div class="kv-row"><span class="kv-label">MOTHER</span><span>:</span><span class="kv-val">${escapeHtml(student.motherName)}</span></div>
          <div class="kv-row"><span class="kv-label">ADDRESS</span><span>:</span><span class="kv-val">${escapeHtml(student.address)}</span></div>
        </div>

        <div class="emergency">
          <div style="font-size:8.5px;font-weight:900;letter-spacing:0.6px;color:${t.primary};text-transform:uppercase;">Emergency Contact</div>
          <div style="font-size:11px;font-weight:900;color:#0f172a;margin-top:2px;">${escapeHtml(emergencyLine)}</div>
        </div>

        <div class="qr-row">
          <div class="qr-frame">${qrSvg}</div>
          <div style="font-size:10px;line-height:1.5;">
            <div style="font-size:8.5px;font-weight:800;letter-spacing:0.7px;color:#64748b;">SCAN TO VERIFY</div>
            <div style="font-size:13px;font-weight:900;font-family:ui-monospace,monospace;color:#0f172a;margin-top:2px;">${escapeHtml(student.admissionNo)}</div>
            <div style="color:#475569;margin-top:3px;">Valid for session<br/><strong>${escapeHtml(student.academicSession)}</strong></div>
          </div>
        </div>

        <div style="font-size:9.5px;line-height:1.55;color:#334155;border-top:1px dashed #cbd5e1;padding-top:10px;">
          <div style="font-size:8.5px;font-weight:900;letter-spacing:0.6px;color:#64748b;margin-bottom:3px;">IF FOUND, PLEASE RETURN TO</div>
          <div style="font-weight:900;color:#0f172a;">${escapeHtml(schoolName)}</div>
          <div>${escapeHtml(schoolSettings.address || 'Campus Main Office')}</div>
          ${schoolSettings.phone ? `<div>Ph: ${escapeHtml(schoolSettings.phone)}</div>` : ''}
          ${schoolSettings.email ? `<div>${escapeHtml(schoolSettings.email)}</div>` : ''}
        </div>

        <div style="margin-top:auto;font-size:8.5px;color:#64748b;line-height:1.45;">
          <strong>Note:</strong> This card must be carried daily and shown on demand. It is not transferable. Loss of the card must be reported to the school office at once.
        </div>
      </div>

      <div class="back-footer-strip">THIS CARD IS THE PROPERTY OF THE SCHOOL</div>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=860,height=740');
    if (popup) {
      popup.document.open();
      popup.document.write(printHtml);
      popup.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Executive Toolbar: Print Front+Back Button + 6 Dual-Tone Color Theme Swatches */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintFrontBack}
            style={{
              background: `linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
            }}
            className="px-4 py-2.5 rounded-2xl text-xs font-black text-white shadow-lg hover:brightness-110 active:scale-[0.98] flex items-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Print ID Card (Front + Back)</span>
          </button>

          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>QR Verified • {activeTheme.label}</span>
          </span>
        </div>

        {/* 6 Dual-Tone Split Circle Colour Swatches */}
        <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
          <span className="text-[11px] font-black text-[var(--text-muted)] mr-0.5">Colour:</span>
          {ID_CARD_THEMES.map((t) => {
            const isSelected = t.key === activeTheme.key;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => handleSelectTheme(t.key)}
                title={t.label}
                aria-label={`Select ${t.label} ID theme`}
                className={`w-6 h-6 rounded-full p-[2px] transition-transform ${
                  isSelected
                    ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white scale-110'
                    : 'hover:scale-110 opacity-85 hover:opacity-100'
                }`}
              >
                <span
                  className="block w-full h-full rounded-full border border-black/15"
                  style={{
                    background: `linear-gradient(135deg, ${t.primary} 52%, ${t.accent} 52%)`,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* DUAL-SIDED VERTICAL FUTURISTIC PVC SMART ID CARDS (FRONT + BACK) */}
      <div className="p-4 sm:p-6 rounded-[28px] bg-gradient-to-br from-slate-200/75 via-slate-100/70 to-sky-100/60 dark:from-slate-900/70 dark:via-slate-950/75 dark:to-slate-900/80 border border-[var(--border-subtle)] flex flex-wrap items-stretch justify-center gap-6 sm:gap-8">
        {/* ======================== FRONT PVC CARD ======================== */}
        <div
          className="w-full max-w-[312px] min-h-[496px] rounded-[22px] overflow-hidden shadow-[0_22px_48px_-14px_rgba(15,23,42,0.38)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          {/* Top Curved Luxury Header */}
          <div>
            <div
              className="h-[130px] px-4 pt-4 relative overflow-hidden"
              style={{
                background: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
                color: '#ffffff',
              }}
            >
              {/* Subtle Holographic Glow */}
              <div
                className="absolute -top-10 -right-10 w-36 h-36 rounded-full pointer-events-none opacity-35"
                style={{
                  background: `radial-gradient(circle, ${activeTheme.accent} 0%, transparent 70%)`,
                }}
              />

              {/* School Logo + Name + Futuristic NFC Chip */}
              <div className="relative z-10 flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center overflow-hidden border-2 border-white/90 shadow-md flex-shrink-0">
                    {schoolSettings.schoolLogoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={schoolSettings.schoolLogoUrl}
                        alt={schoolName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className="text-base font-black"
                        style={{ color: activeTheme.primary }}
                      >
                        {schoolName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p
                      className="text-[12.5px] font-black uppercase tracking-wide leading-tight truncate"
                      style={{ color: '#ffffff' }}
                    >
                      {schoolName}
                    </p>
                    <p
                      className="text-[9px] font-medium truncate mt-0.5"
                      style={{ color: 'rgba(255,255,255,0.82)' }}
                    >
                      {schoolSub}
                    </p>
                  </div>
                </div>

                {/* Futuristic Smart Contactless Emblem */}
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: activeTheme.accent,
                  }}
                  title="Smart NFC / QR Campus Pass"
                >
                  <Wifi className="w-3 h-3 rotate-90" />
                </span>
              </div>

              {/* Signature Gold Curved Arch Wave */}
              <svg
                className="absolute bottom-[-1px] left-0 w-full h-[30px] block"
                viewBox="0 0 312 30"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0,19 Q156,-6 312,19 L312,30 L0,30 Z" fill={activeTheme.accent} />
                <path d="M0,23 Q156,-1 312,23 L312,30 L0,30 Z" fill="#ffffff" />
              </svg>
            </div>

            {/* Portrait Photo Floating Over the Gold Arch */}
            <div
              className="w-[106px] h-[116px] mx-auto -mt-[56px] relative z-10 rounded-[18px] p-[3.5px] shadow-[0_12px_26px_rgba(15,23,42,0.22)]"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.accent}, #FEF3C7, ${activeTheme.accent})`,
              }}
            >
              <div className="w-full h-full rounded-[14px] overflow-hidden border-2 border-white bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={student.photoUrl}
                  alt={student.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <span
                className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm"
                style={{ backgroundColor: '#10B981', color: '#ffffff' }}
                title={`Status: ${student.status}`}
              >
                <Sparkles className="w-3 h-3" />
              </span>
            </div>

            {/* Student Name + Class Pill */}
            <div className="text-center px-4 pt-3 pb-1">
              <h3
                className="text-[17px] font-black uppercase tracking-wide truncate"
                style={{ color: '#0f172a' }}
              >
                {student.name}
              </h3>
              <span
                className="inline-block mt-1.5 px-4 py-1 rounded-full text-[10.5px] font-extrabold tracking-wide shadow-sm"
                style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}
              >
                {classBadgeText}
              </span>
            </div>

            {/* Structured Executive Details Grid */}
            <div className="px-5 pt-3 space-y-1 text-[10.5px]">
              {[
                { label: 'ADM NO', value: student.admissionNo, mono: true },
                { label: 'ROLL NO', value: `#${student.roll}`, mono: true },
                { label: 'FATHER', value: student.fatherName },
                { label: 'D.O.B', value: student.dateOfBirth, mono: true },
                { label: 'BLOOD', value: student.bloodGroup || 'On File', highlight: true },
                { label: 'MOBILE', value: student.contact, mono: true },
                { label: 'ADDRESS', value: student.address },
              ].map((row) => (
                <div
                  key={row.label}
                  className="grid grid-cols-[68px_10px_1fr] items-baseline leading-snug"
                >
                  <span
                    className="text-[9px] font-extrabold uppercase tracking-wider"
                    style={{ color: '#64748b' }}
                  >
                    {row.label}
                  </span>
                  <span style={{ color: '#94a3b8' }}>:</span>
                  <span
                    className={`font-extrabold truncate ${row.mono ? 'font-mono' : ''}`}
                    style={{ color: row.highlight ? '#be123c' : '#0f172a' }}
                    title={row.value}
                  >
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Front Card Footer: Session Pill + Principal Signature + Gold Trim */}
          <div>
            <div className="px-5 py-3 flex items-end justify-between gap-2">
              <div
                className="px-2.5 py-1 rounded-xl border text-center"
                style={{ borderColor: '#cbd5e1', backgroundColor: '#f8fafc' }}
              >
                <p
                  className="text-[7px] font-black uppercase tracking-widest leading-none"
                  style={{ color: '#64748b' }}
                >
                  SESSION
                </p>
                <p
                  className="text-[11px] font-mono font-black mt-0.5 leading-none"
                  style={{ color: '#0f172a' }}
                >
                  {student.academicSession}
                </p>
              </div>

              <div className="text-center min-w-[96px]">
                {adminConfig.printBranding.autoIncludeSignature &&
                adminConfig.printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={adminConfig.printBranding.signatureUrl}
                    alt="Principal Signature"
                    className="h-5 object-contain mx-auto mb-0.5"
                  />
                ) : (
                  <p
                    className="text-[10.5px] italic font-serif leading-none mb-1"
                    style={{ color: '#334155' }}
                  >
                    {adminConfig.printBranding.principalName || 'Principal'}
                  </p>
                )}
                <div className="border-t pt-0.5" style={{ borderColor: '#94a3b8' }}>
                  <p className="text-[8.5px] font-bold" style={{ color: '#475569' }}>
                    Principal
                  </p>
                </div>
              </div>
            </div>

            <div
              className="h-[8px]"
              style={{
                backgroundColor: activeTheme.primary,
                borderTop: `2.5px solid ${activeTheme.accent}`,
              }}
            />
          </div>
        </div>

        {/* ======================== BACK PVC CARD ======================== */}
        <div
          className="w-full max-w-[312px] min-h-[496px] rounded-[22px] overflow-hidden shadow-[0_22px_48px_-14px_rgba(15,23,42,0.38)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          {/* Back Top Header */}
          <div
            className="px-4 py-3.5 text-center relative overflow-hidden"
            style={{
              background: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
              borderBottom: `3.5px solid ${activeTheme.accent}`,
              color: '#ffffff',
            }}
          >
            <p
              className="text-[12.5px] font-black uppercase tracking-wide truncate"
              style={{ color: '#ffffff' }}
            >
              {schoolName}
            </p>
            <p
              className="text-[8.5px] font-bold uppercase tracking-[0.18em] mt-0.5"
              style={{ color: 'rgba(255,255,255,0.85)' }}
            >
              STUDENT IDENTITY CARD
            </p>
          </div>

          {/* Back Content */}
          <div className="p-5 flex-1 flex flex-col gap-3.5">
            {/* Mother & Address */}
            <div className="space-y-1 text-[10px]">
              <div className="grid grid-cols-[64px_10px_1fr] items-baseline">
                <span
                  className="text-[8.5px] font-extrabold uppercase tracking-wider"
                  style={{ color: '#64748b' }}
                >
                  MOTHER
                </span>
                <span style={{ color: '#94a3b8' }}>:</span>
                <span className="font-extrabold truncate" style={{ color: '#0f172a' }}>
                  {student.motherName}
                </span>
              </div>
              <div className="grid grid-cols-[64px_10px_1fr] items-baseline">
                <span
                  className="text-[8.5px] font-extrabold uppercase tracking-wider"
                  style={{ color: '#64748b' }}
                >
                  ADDRESS
                </span>
                <span style={{ color: '#94a3b8' }}>:</span>
                <span className="font-bold line-clamp-2" style={{ color: '#334155' }}>
                  {student.address}
                </span>
              </div>
            </div>

            {/* Emergency Contact Highlight Banner */}
            <div
              className="rounded-xl px-3 py-2 border"
              style={{
                backgroundColor: activeTheme.tintBg,
                borderColor: activeTheme.tintBorder,
                borderLeft: `4px solid ${activeTheme.primary}`,
              }}
            >
              <p
                className="text-[8px] font-black uppercase tracking-wider"
                style={{ color: activeTheme.primary }}
              >
                EMERGENCY CONTACT
              </p>
              <p className="text-[11px] font-black mt-0.5 break-words" style={{ color: '#0f172a' }}>
                {emergencyLine}
              </p>
            </div>

            {/* Scannable Anti-Forgery QR Code Block */}
            <div className="flex items-center gap-3.5 py-1">
              <a
                href={verifyUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Scan or click to verify Student ID online"
                className="p-1.5 rounded-xl border-2 bg-white shadow-sm hover:scale-[1.03] transition-transform flex-shrink-0"
                style={{ borderColor: '#cbd5e1' }}
              >
                <ScannableQrCode value={verifyUrl} size={90} />
              </a>
              <div className="min-w-0 space-y-1">
                <p
                  className="text-[8.5px] font-extrabold uppercase tracking-wider"
                  style={{ color: '#64748b' }}
                >
                  SCAN TO VERIFY
                </p>
                <p
                  className="text-[13px] font-mono font-black truncate"
                  style={{ color: '#0f172a' }}
                >
                  {student.admissionNo}
                </p>
                <p className="text-[10px] leading-snug" style={{ color: '#475569' }}>
                  Valid for session{' '}
                  <strong className="font-mono block" style={{ color: '#0f172a' }}>
                    {student.academicSession}
                  </strong>
                </p>
                <span
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8.5px] font-black"
                  style={{ backgroundColor: '#dcfce7', color: '#15803d' }}
                >
                  <ShieldCheck className="w-2.5 h-2.5" />
                  VERIFIED PASS
                </span>
              </div>
            </div>

            {/* If Found Return Address */}
            <div
              className="pt-2.5 border-t border-dashed text-[9.5px] leading-relaxed"
              style={{ borderColor: '#cbd5e1', color: '#334155' }}
            >
              <p
                className="text-[8px] font-black uppercase tracking-wider mb-0.5"
                style={{ color: '#64748b' }}
              >
                IF FOUND, PLEASE RETURN TO
              </p>
              <p className="font-black" style={{ color: '#0f172a' }}>
                {schoolName}
              </p>
              <p>{schoolSettings.address || 'Campus Main Office'}</p>
              {schoolSettings.phone && <p>Ph: {schoolSettings.phone}</p>}
              {schoolSettings.email && <p className="truncate">{schoolSettings.email}</p>}
            </div>

            {/* Compliance Note */}
            <p
              className="mt-auto text-[8px] leading-relaxed"
              style={{ color: '#64748b' }}
            >
              <strong style={{ color: '#334155' }}>Note:</strong> This card must be carried daily
              and shown on demand. It is not transferable. Loss of the card must be reported to the
              school office at once.
            </p>
          </div>

          {/* Solid Property Footer Strip */}
          <div
            className="py-2 px-3 text-center text-[8.5px] font-black uppercase tracking-[0.12em]"
            style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}
          >
            THIS CARD IS THE PROPERTY OF THE SCHOOL
          </div>
        </div>
      </div>
    </div>
  );
};
