'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Printer,
  ShieldCheck,
  Wifi,
  Sparkles,
  Users,
  Briefcase,
  CreditCard,
  Clock,
  Settings,
  BookOpen,
  Copy,
  Check,
  Share2,
  QrCode,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Search,
  Download,
  FileWarning,
  Activity,
} from 'lucide-react';
import { SchoolSettings, Student } from '@/types';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildRealQrSvgString } from '@/lib/qr-code';
import {
  AuditLogEntry,
  loadAdminConfig,
  saveAdminConfig,
  STAFF_ID_THEMES,
  StaffIdThemeKey,
} from '@/components/settings/admin-store';
import {
  FacultyLeaveRequest,
  loadAcademicsBundle,
  saveAcademicsBundle,
} from '@/components/academics/academics-store';
import { flushPendingCloudSnapshots, onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { AnnexActivityItem, AnnexCorrectionRequest } from './profile-store';

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================================
// 1. CAMPUS COMMAND PULSE STRIP (LIVE SCHOOL METRICS + 1-CLICK ADMIN DOCK)
// ============================================================================
export const AdminCampusCommandStrip: React.FC<{
  students: Student[];
  staffCount: number;
  pendingCount: number;
  correctionCount: number;
  onNavigate: (view: string) => void;
}> = ({ students, staffCount, pendingCount, correctionCount, onNavigate }) => {
  const { totalBilled, totalPaid, collectionPct } = useMemo(() => {
    const billed = students.reduce((sum, s) => sum + Number(s.fees?.totalFee || 0), 0);
    const paid = students.reduce((sum, s) => sum + Number(s.fees?.paidAmount || 0), 0);
    const pct = billed > 0 ? Math.min(100, Math.round((paid / billed) * 100)) : 0;
    return { totalBilled: billed, totalPaid: paid, collectionPct: pct };
  }, [students]);

  return (
    <div className="space-y-3 no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('all-students')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-sky-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Enrolled Students</span>
            <Users className="w-4 h-4 text-sky-500" />
          </div>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">{students.length}</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Active campus directory</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('staff-directory')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-violet-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Faculty &amp; Staff</span>
            <Briefcase className="w-4 h-4 text-violet-500" />
          </div>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">{staffCount}</p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">Campus team members</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('fee-collection')}
          className="glass-panel rounded-3xl p-4 text-left hover:border-emerald-400/60 transition-colors"
        >
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Fee Collection</span>
            <CreditCard className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            {totalBilled > 0 ? `${collectionPct}%` : '—'}
          </p>
          <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5 truncate">
            ৳{totalPaid.toLocaleString()} / ৳{totalBilled.toLocaleString()}
          </p>
        </button>

        <div className="glass-panel rounded-3xl p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10.5px] font-bold text-[var(--text-muted)]">Pending Queue</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            {pendingCount + correctionCount}
          </p>
          <p className="text-[10px] text-[var(--text-muted)] mt-0.5">
            {pendingCount} joins • {correctionCount} corrections
          </p>
        </div>
      </div>

      {/* 1-Click Quick Admin Actions */}
      <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[10.5px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Quick Command Dock
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Students', view: 'all-students', icon: Users },
            { label: 'Academics', view: 'attendance', icon: BookOpen },
            { label: 'Fee Desk', view: 'fee-collection', icon: CreditCard },
            { label: 'Backup & Settings', view: 'school-settings', icon: Settings },
          ].map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.view}
                type="button"
                onClick={() => onNavigate(btn.view)}
                className="px-3 py-1.5 rounded-full glass-pill text-[11px] font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5 transition-colors"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>{btn.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. EXECUTIVE ADMIN / PRINCIPAL SMART ID CARD (FRONT + BACK, 6 THEMES, PRINT)
// ============================================================================
type ExecIdThemeKey = 'emerald' | 'crimson' | 'navy' | 'violet' | 'ocean' | 'obsidian';

const EXEC_ID_THEMES: {
  key: ExecIdThemeKey;
  label: string;
  primary: string;
  primaryDark: string;
  accent: string;
  tintBg: string;
  tintBorder: string;
}[] = [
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

const EXEC_ID_THEME_KEY = 'aurora-admin-id-theme-v1';

export const AdminExecutiveIdCard: React.FC<{
  fullName: string;
  roleLabel: string;
  designation: string;
  department: string;
  phone: string;
  email: string;
  avatarUrl: string;
  initials: string;
  signatureUrl: string;
  schoolCode: string;
  schoolName: string;
  schoolSettings: SchoolSettings;
  currentSession: string;
  canCustomizeTheme?: boolean;
}> = ({
  fullName,
  roleLabel,
  designation,
  department,
  phone,
  email,
  avatarUrl,
  initials,
  signatureUrl,
  schoolCode,
  schoolName,
  schoolSettings,
  currentSession,
  canCustomizeTheme = true,
}) => {
  const [themeKey, setThemeKey] = useState<ExecIdThemeKey>('emerald');

  useEffect(() => {
    const syncTheme = () => {
      const cfgTheme = loadAdminConfig().printBranding?.staffIdTheme;
      if (cfgTheme && STAFF_ID_THEMES.some((t) => t.key === cfgTheme)) {
        setThemeKey(cfgTheme);
        return;
      }
      try {
        const saved = localStorage.getItem(EXEC_ID_THEME_KEY) as ExecIdThemeKey | null;
        if (saved && EXEC_ID_THEMES.some((t) => t.key === saved)) {
          setThemeKey(saved);
        }
      } catch {
        // ignore
      }
    };
    syncTheme();
    return onCloudModuleSync('admin_config', syncTheme);
  }, []);

  const selectTheme = (k: ExecIdThemeKey) => {
    if (!canCustomizeTheme) return;
    setThemeKey(k);
    try {
      localStorage.setItem(EXEC_ID_THEME_KEY, k);
    } catch {
      // ignore
    }
    const cfg = loadAdminConfig();
    saveAdminConfig({
      ...cfg,
      printBranding: {
        ...cfg.printBranding,
        staffIdTheme: k as StaffIdThemeKey,
      },
    });
    void flushPendingCloudSnapshots();
  };

  const activeTheme = useMemo(
    () => EXEC_ID_THEMES.find((t) => t.key === themeKey) || EXEC_ID_THEMES[0],
    [themeKey]
  );

  const portalOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://aurora-pathshala.vercel.app';
  const qrPayload = `${portalOrigin}/student?code=${encodeURIComponent(schoolCode)}`;
  const staffCode = `EXE-${schoolCode.replace(/[^A-Z0-9]/gi, '').slice(0, 6).toUpperCase()}`;

  const handlePrintExecId = () => {
    if (typeof window === 'undefined') return;
    const t = activeTheme;
    const qrSvg = buildRealQrSvgString(qrPayload, 92, '#0f172a', '#ffffff');
    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<img src="${escHtml(schoolSettings.schoolLogoUrl)}" alt="Logo" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;background:#fff;flex-shrink:0;" />`
      : `<div style="width:42px;height:42px;border-radius:50%;background:#fff;color:${t.primary};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px;flex-shrink:0;">${escHtml(
          schoolName.charAt(0).toUpperCase()
        )}</div>`;

    const avatarHtml = avatarUrl
      ? `<img src="${escHtml(avatarUrl)}" alt="${escHtml(fullName)}" style="width:100%;height:100%;object-fit:cover;border-radius:13px;display:block;border:2px solid #fff;" />`
      : `<div style="width:100%;height:100%;border-radius:13px;border:2px solid #fff;background:${t.primary};color:#fff;display:flex;align-items:center;justify-content:center;font-size:32px;font-weight:900;">${escHtml(
          initials
        )}</div>`;

    const sigHtml = signatureUrl
      ? `<img src="${escHtml(signatureUrl)}" alt="Signature" style="height:22px;object-fit:contain;margin:0 auto 2px;display:block;" />`
      : `<div style="font-family:Georgia,serif;font-style:italic;font-size:11px;color:#334155;margin-bottom:2px;">${escHtml(
          fullName
        )}</div>`;

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Executive ID Card (${escHtml(fullName)})</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 18mm; background: #ffffff; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; justify-content: center; }
    .pair { display: flex; flex-wrap: wrap; gap: 26px; justify-content: center; }
    .card { width: 312px; height: 496px; border-radius: 20px; overflow: hidden; background: #fff; color: #0f172a; border: 1px solid #cbd5e1; display: flex; flex-direction: column; justify-content: space-between; }
  </style>
</head>
<body>
  <div class="pair">
    <!-- FRONT -->
    <div class="card">
      <div>
        <div style="height:128px;padding:16px 18px 0;position:relative;color:#fff;background:repeating-linear-gradient(-45deg,rgba(255,255,255,0.04) 0 8px,transparent 8px 16px),linear-gradient(135deg,${t.primary} 0%,${t.primaryDark} 100%);">
          <div style="display:flex;align-items:center;gap:11px;position:relative;z-index:2;">
            ${logoHtml}
            <div style="min-width:0;">
              <div style="font-size:12.5px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</div>
              <div style="font-size:9px;opacity:0.85;margin-top:2px;">EIIN: ${escHtml(
                schoolSettings.eiin || '—'
              )} • ${escHtml(schoolSettings.board || 'Campus Authority')}</div>
            </div>
          </div>
          <svg style="position:absolute;bottom:-1px;left:0;width:100%;height:28px;display:block;" viewBox="0 0 312 28" preserveAspectRatio="none">
            <path d="M0,18 Q156,-6 312,18 L312,28 L0,28 Z" fill="${t.accent}" />
            <path d="M0,22 Q156,-1 312,22 L312,28 L0,28 Z" fill="#ffffff" />
          </svg>
        </div>

        <div style="width:106px;height:116px;margin:-56px auto 0;position:relative;z-index:3;border-radius:16px;padding:3px;background:linear-gradient(135deg,${t.accent},#fde68a,${t.accent});">
          ${avatarHtml}
        </div>

        <div style="text-align:center;padding:10px 18px 4px;">
          <h1 style="margin:0;font-size:17px;font-weight:900;text-transform:uppercase;color:#0f172a;">${escHtml(fullName)}</h1>
          <div style="display:inline-block;margin-top:6px;padding:4px 16px;border-radius:999px;background:${t.primary};color:#fff;font-size:10px;font-weight:800;letter-spacing:0.4px;text-transform:uppercase;">${escHtml(roleLabel)}</div>
        </div>

        <div style="padding:12px 22px 0;font-size:10.5px;line-height:1.8;">
          <div style="display:grid;grid-template-columns:76px 10px 1fr;"><span style="font-size:9px;font-weight:800;color:#64748b;">STAFF CODE</span><span>:</span><strong style="font-family:ui-monospace,monospace;">${escHtml(staffCode)}</strong></div>
          <div style="display:grid;grid-template-columns:76px 10px 1fr;"><span style="font-size:9px;font-weight:800;color:#64748b;">POSITION</span><span>:</span><strong>${escHtml(designation)}</strong></div>
          <div style="display:grid;grid-template-columns:76px 10px 1fr;"><span style="font-size:9px;font-weight:800;color:#64748b;">DEPT</span><span>:</span><strong>${escHtml(department)}</strong></div>
          <div style="display:grid;grid-template-columns:76px 10px 1fr;"><span style="font-size:9px;font-weight:800;color:#64748b;">MOBILE</span><span>:</span><strong style="font-family:ui-monospace,monospace;">${escHtml(phone)}</strong></div>
          <div style="display:grid;grid-template-columns:76px 10px 1fr;"><span style="font-size:9px;font-weight:800;color:#64748b;">EMAIL</span><span>:</span><strong style="word-break:break-all;font-size:9.5px;">${escHtml(email)}</strong></div>
        </div>
      </div>

      <div>
        <div style="padding:10px 20px 12px;display:flex;align-items:flex-end;justify-content:space-between;">
          <div style="border:1.5px solid #cbd5e1;border-radius:10px;padding:4px 10px;text-align:center;">
            <div style="font-size:7px;font-weight:800;color:#64748b;">SESSION</div>
            <div style="font-size:11px;font-weight:900;font-family:ui-monospace,monospace;">${escHtml(currentSession)}</div>
          </div>
          <div style="text-align:center;min-width:96px;">
            ${sigHtml}
            <div style="border-top:1px solid #94a3b8;padding-top:3px;font-size:8.5px;font-weight:700;color:#475569;">Authorized Signature</div>
          </div>
        </div>
        <div style="height:8px;background:${t.primary};border-top:2.5px solid ${t.accent};"></div>
      </div>
    </div>

    <!-- BACK -->
    <div class="card">
      <div style="padding:15px 18px 13px;text-align:center;color:#fff;background:repeating-linear-gradient(-45deg,rgba(255,255,255,0.04) 0 8px,transparent 8px 16px),linear-gradient(135deg,${t.primary} 0%,${t.primaryDark} 100%);border-bottom:3.5px solid ${t.accent};">
        <div style="font-size:12.5px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</div>
        <div style="font-size:8.5px;font-weight:700;letter-spacing:1.5px;opacity:0.85;margin-top:2px;">EXECUTIVE STAFF IDENTITY CARD</div>
      </div>

      <div style="padding:16px 20px;flex:1;display:flex;flex-direction:column;gap:12px;">
        <div style="background:${t.tintBg};border:1px solid ${t.tintBorder};border-left:4px solid ${t.primary};border-radius:10px;padding:9px 12px;">
          <div style="font-size:8.5px;font-weight:900;color:${t.primary};text-transform:uppercase;">OFFICIAL AUTHORITY</div>
          <div style="font-size:10.5px;font-weight:700;color:#0f172a;margin-top:3px;line-height:1.45;">
            The bearer of this credential is an authorized ${escHtml(roleLabel)} of ${escHtml(schoolName)}.
          </div>
        </div>

        <div style="display:flex;align-items:center;gap:14px;padding:4px 0;">
          <div style="padding:6px;border:1.5px solid #cbd5e1;border-radius:12px;background:#fff;flex-shrink:0;">${qrSvg}</div>
          <div style="font-size:10px;line-height:1.5;">
            <div style="font-size:8.5px;font-weight:800;color:#64748b;">CAMPUS PORTAL QR</div>
            <div style="font-size:13px;font-weight:900;font-family:ui-monospace,monospace;">${escHtml(schoolCode)}</div>
            <div style="color:#475569;margin-top:3px;">Valid Session:<br/><strong>${escHtml(currentSession)}</strong></div>
          </div>
        </div>

        <div style="font-size:9.5px;line-height:1.55;color:#334155;border-top:1px dashed #cbd5e1;padding-top:10px;">
          <div style="font-size:8.5px;font-weight:900;color:#64748b;margin-bottom:3px;">IF FOUND, PLEASE RETURN TO</div>
          <div style="font-weight:900;color:#0f172a;">${escHtml(schoolName)}</div>
          <div>${escHtml(schoolSettings.address || 'Campus Main Office')}</div>
          ${schoolSettings.phone ? `<div>Ph: ${escHtml(schoolSettings.phone)}</div>` : ''}
          ${schoolSettings.email ? `<div>${escHtml(schoolSettings.email)}</div>` : ''}
        </div>

        <div style="margin-top:auto;font-size:8.5px;color:#64748b;line-height:1.45;">
          <strong>Note:</strong> This executive pass is non-transferable and remains official institutional property.
        </div>
      </div>

      <div style="background:${t.primary};color:#fff;text-align:center;padding:8px 12px;font-size:8.5px;font-weight:900;letter-spacing:0.8px;text-transform:uppercase;">
        OFFICIAL EXECUTIVE CREDENTIAL • ${escHtml(schoolCode)}
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=860,height=740');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handlePrintExecId}
            style={{
              background: `linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
            }}
            className="px-4 py-2.5 rounded-2xl text-xs font-black text-white shadow-lg hover:brightness-110 active:scale-[0.98] flex items-center gap-2 transition-all"
          >
            <Printer className="w-4 h-4 text-amber-300" />
            <span>Print Executive ID (Front + Back)</span>
          </button>
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-400/30">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{roleLabel} Pass • {activeTheme.label}</span>
          </span>
        </div>

        {canCustomizeTheme && (
          <div className="flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
            <span className="text-[11px] font-black text-[var(--text-muted)] mr-0.5">
              Campus ID Theme:
            </span>
            {EXEC_ID_THEMES.map((t) => {
              const isSelected = t.key === activeTheme.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => selectTheme(t.key)}
                  title={`${t.label} (Applies to all Executive, Faculty & Staff ID Cards)`}
                  aria-label={`Select ${t.label} Executive ID theme`}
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
        )}
      </div>

      {/* Dual-Sided Vertical Executive PVC Cards */}
      <div className="p-4 sm:p-6 rounded-[28px] bg-gradient-to-br from-slate-200/75 via-slate-100/70 to-emerald-100/50 dark:from-slate-900/70 dark:via-slate-950/75 dark:to-slate-900/80 border border-[var(--border-subtle)] flex flex-wrap items-stretch justify-center gap-6 sm:gap-8">
        {/* FRONT */}
        <div
          className="w-full max-w-[312px] min-h-[496px] rounded-[22px] overflow-hidden shadow-[0_22px_48px_-14px_rgba(15,23,42,0.38)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <div>
            <div
              className="h-[130px] px-4 pt-4 relative overflow-hidden"
              style={{
                background: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
                color: '#ffffff',
              }}
            >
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
                      <span className="text-base font-black" style={{ color: activeTheme.primary }}>
                        {schoolName.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-black uppercase tracking-wide leading-tight truncate" style={{ color: '#ffffff' }}>
                      {schoolName}
                    </p>
                    <p className="text-[9px] font-medium truncate mt-0.5" style={{ color: 'rgba(255,255,255,0.82)' }}>
                      EIIN: {schoolSettings.eiin || '—'} • {schoolSettings.board || 'Campus Authority'}
                    </p>
                  </div>
                </div>
                <span
                  className="w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border"
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    borderColor: 'rgba(255,255,255,0.28)',
                    color: activeTheme.accent,
                  }}
                >
                  <Wifi className="w-3 h-3 rotate-90" />
                </span>
              </div>

              <svg className="absolute bottom-[-1px] left-0 w-full h-[30px] block" viewBox="0 0 312 30" preserveAspectRatio="none">
                <path d="M0,19 Q156,-6 312,19 L312,30 L0,30 Z" fill={activeTheme.accent} />
                <path d="M0,23 Q156,-1 312,23 L312,30 L0,30 Z" fill="#ffffff" />
              </svg>
            </div>

            <div
              className="w-[106px] h-[116px] mx-auto -mt-[56px] relative z-10 rounded-[18px] p-[3.5px] shadow-[0_12px_26px_rgba(15,23,42,0.22)]"
              style={{
                background: `linear-gradient(135deg, ${activeTheme.accent}, #FEF3C7, ${activeTheme.accent})`,
              }}
            >
              <div className="w-full h-full rounded-[14px] overflow-hidden border-2 border-white flex items-center justify-center" style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}>
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt={fullName} className="w-full h-full object-cover" />
                ) : (
                  <span className="text-3xl font-black">{initials}</span>
                )}
              </div>
              <span
                className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm"
                style={{ backgroundColor: '#10B981', color: '#ffffff' }}
              >
                <Sparkles className="w-3 h-3" />
              </span>
            </div>

            <div className="text-center px-4 pt-3 pb-1">
              <h3 className="text-[17px] font-black uppercase tracking-wide truncate" style={{ color: '#0f172a' }}>
                {fullName}
              </h3>
              <span
                className="inline-block mt-1.5 px-4 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider shadow-sm"
                style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}
              >
                {roleLabel}
              </span>
            </div>

            <div className="px-5 pt-3 space-y-1.5 text-[10.5px]">
              {[
                { label: 'STAFF CODE', value: staffCode, mono: true },
                { label: 'POSITION', value: designation },
                { label: 'DEPT', value: department },
                { label: 'MOBILE', value: phone, mono: true },
                { label: 'EMAIL', value: email, mono: true },
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-[72px_10px_1fr] items-baseline leading-snug">
                  <span className="text-[9px] font-extrabold uppercase tracking-wider" style={{ color: '#64748b' }}>
                    {row.label}
                  </span>
                  <span style={{ color: '#94a3b8' }}>:</span>
                  <span className={`font-extrabold truncate ${row.mono ? 'font-mono' : ''}`} style={{ color: '#0f172a' }} title={row.value}>
                    {row.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="px-5 py-3 flex items-end justify-between gap-2">
              <div className="px-2.5 py-1 rounded-xl border text-center" style={{ borderColor: '#cbd5e1', backgroundColor: '#f8fafc' }}>
                <p className="text-[7px] font-black uppercase tracking-widest leading-none" style={{ color: '#64748b' }}>
                  SESSION
                </p>
                <p className="text-[11px] font-mono font-black mt-0.5 leading-none" style={{ color: '#0f172a' }}>
                  {currentSession}
                </p>
              </div>
              <div className="text-center min-w-[96px]">
                {signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={signatureUrl} alt="Signature" className="h-5 object-contain mx-auto mb-0.5" />
                ) : (
                  <p className="text-[10.5px] italic font-serif leading-none mb-1" style={{ color: '#334155' }}>
                    {fullName}
                  </p>
                )}
                <div className="border-t pt-0.5" style={{ borderColor: '#94a3b8' }}>
                  <p className="text-[8px] font-bold" style={{ color: '#475569' }}>
                    Authorized Signature
                  </p>
                </div>
              </div>
            </div>
            <div className="h-[8px]" style={{ backgroundColor: activeTheme.primary, borderTop: `2.5px solid ${activeTheme.accent}` }} />
          </div>
        </div>

        {/* BACK */}
        <div
          className="w-full max-w-[312px] min-h-[496px] rounded-[22px] overflow-hidden shadow-[0_22px_48px_-14px_rgba(15,23,42,0.38)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
          style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
        >
          <div
            className="px-4 py-3.5 text-center"
            style={{
              background: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
              borderBottom: `3.5px solid ${activeTheme.accent}`,
              color: '#ffffff',
            }}
          >
            <p className="text-[12.5px] font-black uppercase tracking-wide truncate" style={{ color: '#ffffff' }}>
              {schoolName}
            </p>
            <p className="text-[8.5px] font-bold uppercase tracking-[0.18em] mt-0.5" style={{ color: 'rgba(255,255,255,0.85)' }}>
              EXECUTIVE STAFF IDENTITY CARD
            </p>
          </div>

          <div className="p-5 flex-1 flex flex-col gap-3.5">
            <div
              className="rounded-xl px-3 py-2.5 border"
              style={{
                backgroundColor: activeTheme.tintBg,
                borderColor: activeTheme.tintBorder,
                borderLeft: `4px solid ${activeTheme.primary}`,
              }}
            >
              <p className="text-[8px] font-black uppercase tracking-wider" style={{ color: activeTheme.primary }}>
                OFFICIAL AUTHORITY
              </p>
              <p className="text-[10.5px] font-bold mt-1 leading-snug" style={{ color: '#0f172a' }}>
                The bearer is an authorized {roleLabel} of {schoolName} with verified institutional
                credentials.
              </p>
            </div>

            <div className="flex items-center gap-3.5 py-1">
              <div className="p-1.5 rounded-xl border-2 bg-white shadow-sm flex-shrink-0" style={{ borderColor: '#cbd5e1' }}>
                <ScannableQrCode value={qrPayload} size={86} />
              </div>
              <div className="min-w-0 space-y-1">
                <p className="text-[8.5px] font-extrabold uppercase tracking-wider" style={{ color: '#64748b' }}>
                  CAMPUS PORTAL QR
                </p>
                <p className="text-[13px] font-mono font-black truncate" style={{ color: '#0f172a' }}>
                  {schoolCode}
                </p>
                <p className="text-[10px] leading-snug" style={{ color: '#475569' }}>
                  Valid Session{' '}
                  <strong className="font-mono block" style={{ color: '#0f172a' }}>
                    {currentSession}
                  </strong>
                </p>
              </div>
            </div>

            <div className="pt-2.5 border-t border-dashed text-[9.5px] leading-relaxed" style={{ borderColor: '#cbd5e1', color: '#334155' }}>
              <p className="text-[8px] font-black uppercase tracking-wider mb-0.5" style={{ color: '#64748b' }}>
                IF FOUND, PLEASE RETURN TO
              </p>
              <p className="font-black" style={{ color: '#0f172a' }}>
                {schoolName}
              </p>
              <p>{schoolSettings.address || 'Campus Main Office'}</p>
              {schoolSettings.phone && <p>Ph: {schoolSettings.phone}</p>}
              {schoolSettings.email && <p className="truncate">{schoolSettings.email}</p>}
            </div>

            <p className="mt-auto text-[8px] leading-relaxed" style={{ color: '#64748b' }}>
              <strong style={{ color: '#334155' }}>Note:</strong> This executive credential is
              non-transferable and remains official property of the school administration.
            </p>
          </div>

          <div
            className="py-2 px-3 text-center text-[8.5px] font-black uppercase tracking-[0.12em]"
            style={{ backgroundColor: activeTheme.primary, color: '#ffffff' }}
          >
            OFFICIAL EXECUTIVE CREDENTIAL • {schoolCode}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 3. STUDENT PORTAL LAUNCH KIT & PRINTABLE CAMPUS QR LOGIN POSTER
// ============================================================================
export const StudentPortalLaunchKit: React.FC<{
  schoolCode: string;
  schoolName: string;
  schoolSettings: SchoolSettings;
}> = ({ schoolCode, schoolName, schoolSettings }) => {
  const [copiedLink, setCopiedLink] = useState(false);

  const portalUrl = useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location?.origin
        ? window.location.origin
        : 'https://aurora-pathshala.vercel.app';
    return `${origin}/student?code=${encodeURIComponent(schoolCode)}`;
  }, [schoolCode]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(portalUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppShare = () => {
    const msg = `🎓 *${schoolName} — Student & Parent Portal*\n\nSign in anytime to view Attendance, Exam Routine, QR Admit Card, NCTB Report Card & Fee Receipts!\n\n🏫 School Code: *${schoolCode}*\n🔗 Direct Login Link: ${portalUrl}\n\nUse your Student Admission ID & Portal PIN provided by the school office.`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener,noreferrer');
  };

  const handlePrintQrPoster = () => {
    if (typeof window === 'undefined') return;
    const qrSvg = buildRealQrSvgString(portalUrl, 210, '#063D3A', '#ffffff');
    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<div style="width:76px;height:76px;border-radius:18px;overflow:hidden;border:3px solid #f59e0b;margin:0 auto 12px;background:#fff;"><img src="${escHtml(
          schoolSettings.schoolLogoUrl
        )}" alt="${escHtml(schoolName)}" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
      : '';

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Student Portal QR Poster</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
  </style>
</head>
<body>
  <div style="max-width:680px;margin:0 auto;border:3px solid #063D3A;border-radius:26px;overflow:hidden;">
    <div style="background:#063D3A;color:#ffffff;padding:28px 24px 24px;text-align:center;border-bottom:6px solid #f59e0b;">
      ${logoHtml}
      <h1 style="margin:0;font-size:26px;font-weight:900;text-transform:uppercase;letter-spacing:0.5px;">${escHtml(
        schoolName
      )}</h1>
      <p style="margin:6px 0 0;font-size:13px;font-weight:800;color:#fcd34d;letter-spacing:1.2px;text-transform:uppercase;">OFFICIAL STUDENT &amp; GUARDIAN DIGITAL PORTAL</p>
    </div>

    <div style="padding:28px 30px;text-align:center;">
      <p style="margin:0 0 18px;font-size:14px;color:#334155;font-weight:600;">Scan this QR code with any smartphone camera to access Attendance, Exam Admit Cards, NCTB Report Cards &amp; QR Fee Receipts</p>

      <div style="display:inline-block;padding:16px;border-radius:24px;border:3px solid #063D3A;background:#ffffff;box-shadow:0 12px 30px rgba(6,61,58,0.12);margin-bottom:18px;">
        ${qrSvg}
      </div>

      <div style="display:inline-block;padding:10px 26px;border-radius:999px;background:#fef3c7;border:2px solid #f59e0b;margin-bottom:22px;">
        <span style="font-size:12px;font-weight:800;color:#92400e;margin-right:8px;">SCHOOL CODE:</span>
        <span style="font-size:20px;font-family:ui-monospace,monospace;font-weight:900;color:#063D3A;letter-spacing:1.5px;">${escHtml(
          schoolCode
        )}</span>
      </div>

      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;text-align:left;margin-bottom:18px;">
        <div style="padding:14px;border-radius:14px;background:#f0fdf9;border:1px solid #99f6e4;">
          <div style="font-size:11px;font-weight:900;color:#063D3A;">STEP 1</div>
          <div style="font-size:12px;color:#334155;margin-top:4px;">Scan QR code or visit the Student Portal link.</div>
        </div>
        <div style="padding:14px;border-radius:14px;background:#f0fdf9;border:1px solid #99f6e4;">
          <div style="font-size:11px;font-weight:900;color:#063D3A;">STEP 2</div>
          <div style="font-size:12px;color:#334155;margin-top:4px;">Enter your <strong>Admission ID</strong> &amp; <strong>Portal PIN</strong>.</div>
        </div>
        <div style="padding:14px;border-radius:14px;background:#f0fdf9;border:1px solid #99f6e4;">
          <div style="font-size:11px;font-weight:900;color:#063D3A;">STEP 3</div>
          <div style="font-size:12px;color:#334155;margin-top:4px;">View real-time Attendance, Results, Fees &amp; Smart ID!</div>
        </div>
      </div>

      <div style="font-size:11px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:12px;">
        ${escHtml(schoolSettings.address || '')}${
      schoolSettings.phone ? ` • Helpdesk: ${escHtml(schoolSettings.phone)}` : ''
    }
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=840,height=980');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <QrCode className="w-4 h-4 text-emerald-500" />
            <span>Student Portal Launch Kit &amp; Notice-Board QR Poster</span>
          </h3>
          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
            Share direct student login link or print an A4 QR poster for your campus notice board
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrintQrPoster}
          className="px-4 py-2 rounded-full bg-gradient-to-r from-[#063D3A] to-emerald-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
        >
          <Printer className="w-3.5 h-3.5 text-amber-300" />
          <span>Print A4 QR Poster</span>
        </button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)]">
        <div className="p-2 rounded-2xl bg-white border border-slate-200 flex-shrink-0 shadow-sm">
          <ScannableQrCode value={portalUrl} size={86} />
        </div>

        <div className="flex-1 min-w-0 space-y-2.5 w-full">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Direct Student Portal Link (Pre-fills School Code {schoolCode})
            </p>
            <p className="text-xs font-mono font-bold text-[var(--text-main)] truncate mt-0.5">
              {portalUrl}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="px-3.5 py-1.5 rounded-full bg-[var(--primary)] text-white text-xs font-bold flex items-center gap-1.5"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Copied Link!' : 'Copy Portal Link'}</span>
            </button>
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="px-3.5 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Share on WhatsApp</span>
            </button>
            <a
              href={portalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1"
            >
              <span>Open</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 4. STUDENT RECORD CORRECTION REQUESTS INBOX
// ============================================================================
export const AdminCorrectionInbox: React.FC<{
  requests: AnnexCorrectionRequest[];
  onResolve: (id: string) => void;
  onDismiss: (id: string) => void;
}> = ({ requests, onResolve, onDismiss }) => {
  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div>
        <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
          <FileWarning className="w-4 h-4 text-amber-500" />
          <span>Student Record Correction Inbox ({requests.length})</span>
        </h3>
        <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
          Review name, roll, blood group, or DOB correction requests submitted from Student Annex
        </p>
      </div>

      {requests.length === 0 ? (
        <div className="p-6 rounded-2xl border border-dashed border-[var(--border-strong)] text-center space-y-1">
          <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
          <p className="text-xs font-bold text-[var(--text-main)]">Zero Pending Corrections</p>
          <p className="text-[11px] text-[var(--text-muted)]">
            Any student correction requests will appear here for one-click review.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5 text-xs">
          {requests.map((req) => (
            <div
              key={req.id}
              className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-black text-[var(--text-main)]">{req.studentName}</p>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${
                      req.status === 'Reviewed'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    }`}
                  >
                    {req.status}
                  </span>
                </div>
                <p className="text-[11px] text-[var(--text-main)]">
                  <strong>{req.field}</strong> → <span className="text-sky-600 dark:text-sky-300 font-bold">{req.requestedValue}</span>
                </p>
                {req.note && <p className="text-[10.5px] text-[var(--text-muted)]">Note: {req.note}</p>}
                <p className="text-[10px] font-mono text-[var(--text-muted)]">{req.submittedAt}</p>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                {req.status !== 'Reviewed' && (
                  <button
                    type="button"
                    onClick={() => onResolve(req.id)}
                    className="px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Mark Reviewed</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onDismiss(req.id)}
                  className="px-3 py-1.5 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/35 hover:bg-rose-600 hover:text-white text-[11px] font-bold flex items-center gap-1 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Dismiss</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 5. LIVE INSTITUTIONAL AUDIT TRAIL & ACTIVITY EXPORT
// ============================================================================
export const AdminLiveAuditLogPanel: React.FC<{
  auditLogs: AuditLogEntry[];
  recentActivity: AnnexActivityItem[];
  schoolCode: string;
}> = ({ auditLogs, recentActivity, schoolCode }) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<string>('All');

  const combined = useMemo(() => {
    const mappedAudit = (auditLogs || []).map((a) => ({
      id: a.id,
      title: a.action,
      detail: `${a.detail} (${a.actor} • ${a.role})`,
      category: a.category,
      severity: a.severity,
      timestamp: a.timestamp,
    }));
    const mappedLocal = (recentActivity || []).map((r) => ({
      id: r.id,
      title: r.title,
      detail: r.detail,
      category: 'Security' as const,
      severity: 'info' as const,
      timestamp: r.timestamp,
    }));
    return [...mappedAudit, ...mappedLocal];
  }, [auditLogs, recentActivity]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return combined.filter((item) => {
      if (catFilter !== 'All' && item.category !== catFilter) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.detail.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    });
  }, [combined, search, catFilter]);

  const handleExportCsv = () => {
    const rows = [
      ['Timestamp', 'Category', 'Severity', 'Action', 'Detail'].join(','),
      ...filtered.map((r) =>
        [r.timestamp, r.category, r.severity, r.title, r.detail]
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Admin_Audit_Trail_${schoolCode}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Activity className="w-4 h-4 text-[var(--primary)]" />
            <span>Live Institutional Audit &amp; Activity Trail ({filtered.length})</span>
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Real-time security, settings, academic, and financial actions across your campus
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
        >
          <Download className="w-3.5 h-3.5 text-sky-500" />
          <span>Export Audit CSV</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap gap-1.5">
          {['All', 'Security', 'Finance', 'Academic', 'Settings'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                catFilter === c
                  ? 'bg-[var(--primary)] text-white border-transparent'
                  : 'glass-pill text-[var(--text-main)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search audit events..."
            className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)]"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs max-h-72 overflow-y-auto ios-scroll pr-1">
        {filtered.length === 0 ? (
          <p className="col-span-2 text-center text-[var(--text-muted)] py-6">
            No matching audit events found.
          </p>
        ) : (
          filtered.slice(0, 24).map((act) => (
            <div
              key={act.id}
              className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                      act.severity === 'critical'
                        ? 'bg-rose-500'
                        : act.severity === 'warning'
                        ? 'bg-amber-500'
                        : act.severity === 'success'
                        ? 'bg-emerald-500'
                        : 'bg-sky-500'
                    }`}
                  />
                  <p className="font-bold text-[var(--text-main)] truncate">{act.title}</p>
                </div>
                <p className="text-[10.5px] text-[var(--text-muted)] line-clamp-2 mt-0.5">
                  {act.detail}
                </p>
              </div>
              <span className="text-[9.5px] font-mono text-[var(--text-muted)] flex-shrink-0">
                {act.timestamp}
              </span>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 6. PRINCIPAL / ADMIN FACULTY LEAVE APPROVAL INBOX (Real-Time Sync with Teachers)
// ============================================================================
export const AdminFacultyLeaveInbox: React.FC<{
  reviewerName: string;
}> = ({ reviewerName }) => {
  const [leaves, setLeaves] = useState<FacultyLeaveRequest[]>([]);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    const sync = () => {
      setLeaves(loadAcademicsBundle().facultyLeaves || []);
    };
    sync();
    return onCloudModuleSync('academics', sync);
  }, []);

  const handleResolve = (id: string, status: 'Approved' | 'Declined') => {
    const bundle = loadAcademicsBundle();
    const nextLeaves = (bundle.facultyLeaves || []).map((lv) =>
      lv.id === id
        ? {
            ...lv,
            status,
            reviewedBy: reviewerName || 'Principal',
            reviewedAt: new Date().toLocaleDateString('en-GB', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
            }),
          }
        : lv
    );
    setLeaves(nextLeaves);
    saveAcademicsBundle({ ...bundle, facultyLeaves: nextLeaves });
    void flushPendingCloudSnapshots();
    setFeedback(`Leave request ${status.toLowerCase()} & synced live to teacher portal.`);
    window.setTimeout(() => setFeedback(null), 2800);
  };

  const pendingCount = leaves.filter((l) => l.status === 'Pending').length;

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Clock className="w-4 h-4 text-amber-500" />
            <span>Faculty Leave Requests ({leaves.length})</span>
          </h3>
          <p className="text-[11px] text-[var(--text-muted)]">
            Approve or decline leave applications submitted by teachers from Aurora Annex
          </p>
        </div>
        <span className="px-2.5 py-1 rounded-full text-[10.5px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35">
          {pendingCount} Pending
        </span>
      </div>

      {feedback && (
        <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
          <Check className="w-3.5 h-3.5" />
          <span>{feedback}</span>
        </div>
      )}

      {leaves.length === 0 ? (
        <p className="text-xs text-[var(--text-muted)] py-5 text-center">
          No faculty leave applications submitted yet.
        </p>
      ) : (
        <div className="space-y-2.5 max-h-64 overflow-y-auto ios-scroll pr-1 text-xs">
          {leaves.map((lv) => (
            <div
              key={lv.id}
              className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-black text-[var(--text-main)]">{lv.teacherName}</span>
                  <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                    {lv.leaveType}
                  </span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border ${
                      lv.status === 'Approved'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/35'
                        : lv.status === 'Declined'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-400/35'
                        : 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-400/35'
                    }`}
                  >
                    {lv.status}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)]">
                  {lv.fromDate} → {lv.toDate} • Submitted {lv.submittedAt}
                </p>
                <p className="text-[11.5px] text-[var(--text-main)]">{lv.reason}</p>
              </div>

              {lv.status === 'Pending' && (
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  <button
                    type="button"
                    onClick={() => handleResolve(lv.id, 'Approved')}
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleResolve(lv.id, 'Declined')}
                    className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-300 border border-rose-400/35 hover:bg-rose-600 hover:text-white"
                  >
                    Decline
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
