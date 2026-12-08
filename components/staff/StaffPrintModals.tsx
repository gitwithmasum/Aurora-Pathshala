'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Printer,
  Share2,
  CheckCircle2,
  Clock,
  Wifi,
  ShieldCheck,
  Sparkles,
  Phone,
  Mail,
  MapPin,
} from 'lucide-react';
import { SchoolSettings, StaffMember } from '@/types';
import { useAuth } from '@/lib/auth-context';
import {
  loadAdminConfig,
  PrintBrandingConfig,
  STAFF_ID_THEMES,
} from '@/components/settings/admin-store';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildRealQrSvgString } from '@/lib/qr-code';
import { MonthlyPayrollRecord, computeNetPayable } from './staff-store';

function esc(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ========================================================================== */
/* 1. OFFICIAL STAFF ID CARD MODAL                                            */
/* ========================================================================== */

interface StaffIdCardModalProps {
  staff: StaffMember | null;
  schoolSettings: SchoolSettings;
  currentSession: string;
  onClose: () => void;
}

export const StaffIdCardModal: React.FC<StaffIdCardModalProps> = ({
  staff,
  schoolSettings,
  currentSession,
  onClose,
}) => {
  const { activeSchool } = useAuth();
  const [printBranding, setPrintBranding] = useState<PrintBrandingConfig>(
    () => loadAdminConfig().printBranding
  );

  useEffect(() => {
    const sync = () => setPrintBranding(loadAdminConfig().printBranding);
    sync();
    return onCloudModuleSync('admin_config', sync);
  }, []);

  const activeTheme = useMemo(
    () =>
      STAFF_ID_THEMES.find((t) => t.key === (printBranding.staffIdTheme || 'emerald')) ||
      STAFF_ID_THEMES[0],
    [printBranding.staffIdTheme]
  );

  if (!staff) return null;

  const schoolName = schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';
  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const portalOrigin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://aurora-pathshala.vercel.app';
  const qrPayload = `${portalOrigin}/verify?type=staff&code=${encodeURIComponent(
    schoolCode
  )}&ref=${encodeURIComponent(staff.employeeId)}`;
  const initials = staff.name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0] || '')
    .join('')
    .toUpperCase();

  const handlePrintId = () => {
    const win = window.open('', '_blank', 'width=940,height=760');
    if (!win) {
      window.print();
      return;
    }
    const t = activeTheme;
    const qrSvg = buildRealQrSvgString(qrPayload, 96, '#0f172a', '#ffffff');
    const logo = schoolSettings.schoolLogoUrl
      ? `<img src="${esc(schoolSettings.schoolLogoUrl)}" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid #fff;background:#fff;flex-shrink:0;" />`
      : `<div style="width:42px;height:42px;border-radius:50%;background:#fff;color:${t.primary};display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;flex-shrink:0;">${esc(
          schoolName.slice(0, 2).toUpperCase()
        )}</div>`;

    const avatarHtml = staff.avatarUrl
      ? `<img src="${esc(staff.avatarUrl)}" style="width:100%;height:100%;object-fit:cover;border-radius:14px;display:block;border:2px solid #fff;" />`
      : `<div style="width:100%;height:100%;border-radius:14px;border:2px solid #fff;background:${t.primary};color:#fff;display:flex;align-items:center;justify-content:center;font-size:30px;font-weight:900;">${esc(
          initials
        )}</div>`;

    const sig =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${esc(printBranding.signatureUrl)}" style="height:24px;max-width:120px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="font-family:Georgia,serif;font-style:italic;font-size:11px;color:#475569;margin-bottom:2px;">Authorized Sign</div>`;

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${esc(schoolName)} — Digital Staff ID (${esc(staff.employeeId)})</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 16mm 10mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #ffffff; color: #0f172a; }
  .sheet { display: flex; justify-content: center; align-items: flex-start; gap: 12mm; flex-wrap: wrap; }
  .card { width: 84mm; min-height: 134mm; border-radius: 18px; overflow: hidden; background: #ffffff; border: 1.4px solid #cbd5e1; display: flex; flex-direction: column; justify-content: space-between; position: relative; }
  .front-top { height: 36mm; padding: 12px 14px 0; background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.04) 0 7px, transparent 7px 14px), linear-gradient(135deg, ${t.primary} 0%, ${t.primaryDark} 100%); color: #fff; position: relative; }
  .brand { display: flex; align-items: center; gap: 9px; position: relative; z-index: 2; }
  .brand h1 { margin: 0; font-size: 11.5px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px; line-height: 1.2; }
  .brand p { margin: 2px 0 0; font-size: 8.5px; color: rgba(255,255,255,0.85); font-family: ui-monospace, monospace; }
  .wave { position: absolute; left: 0; right: 0; bottom: -1px; width: 100%; height: 22px; }
  .photo-row { margin-top: -15mm; padding: 0 14px; display: flex; align-items: flex-end; justify-content: space-between; position: relative; z-index: 3; }
  .chip { width: 26px; height: 20px; border-radius: 5px; background: linear-gradient(135deg, #fde68a, #d97706); border: 1px solid rgba(120,53,15,0.35); }
  .avatar-box { width: 25mm; height: 25mm; border-radius: 16px; padding: 3px; background: linear-gradient(135deg, ${t.accent}, ${t.primary}); box-shadow: 0 8px 18px rgba(15,23,42,0.2); }
  .status-pill { padding: 3px 8px; border-radius: 999px; font-size: 8px; font-weight: 900; background: #ecfdf5; color: #047857; border: 1px solid #a7f3d0; }
  .front-body { padding: 8px 14px 10px; text-align: center; }
  .name { font-size: 15px; font-weight: 900; color: #0f172a; margin: 0; }
  .desig { display: inline-block; margin-top: 3px; padding: 2px 10px; border-radius: 999px; background: ${t.tintBg}; border: 1px solid ${t.tintBorder}; color: ${t.primary}; font-size: 9.5px; font-weight: 800; }
  .grid { margin-top: 10px; text-align: left; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 8px 10px; font-size: 9.5px; }
  .row { display: flex; justify-content: space-between; padding: 2.5px 0; border-bottom: 1px dashed #e2e8f0; }
  .row:last-child { border-bottom: none; }
  .lbl { color: #64748b; font-weight: 600; }
  .val { color: #0f172a; font-weight: 800; font-family: ui-monospace, monospace; }
  .sig-box { margin-top: 8px; padding-top: 6px; border-top: 1px dashed #cbd5e1; text-align: center; }
  .sig-name { font-size: 9.5px; font-weight: 900; color: #0f172a; }
  .sig-title { font-size: 8px; color: #64748b; }
  .foot-bar { padding: 6px 12px; background: linear-gradient(90deg, ${t.primaryDark}, ${t.primary}); color: #fff; font-size: 8px; font-weight: 800; display: flex; justify-content: space-between; letter-spacing: 0.4px; }
  .back-head { padding: 10px 14px; background: linear-gradient(135deg, ${t.primaryDark}, ${t.primary}); color: #fff; display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid ${t.accent}; }
  .mag-strip { height: 7mm; background: linear-gradient(90deg, #0f172a, #1e293b, #0f172a); margin-top: 6px; }
  .back-body { padding: 10px 14px; flex: 1; display: flex; flex-direction: column; justify-content: space-between; font-size: 9.2px; }
  .qr-wrap { display: flex; align-items: center; gap: 10px; padding: 8px; border-radius: 12px; background: ${t.tintBg}; border: 1px solid ${t.tintBorder}; }
  .qr-box { background: #fff; padding: 4px; border-radius: 8px; border: 1px solid #e2e8f0; flex-shrink: 0; }
  .terms { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 8px 10px; color: #334155; font-size: 8.5px; line-height: 1.45; }
</style></head><body>
  <div class="sheet">
    <!-- FRONT -->
    <div class="card">
      <div>
        <div class="front-top">
          <div class="brand">
            ${logo}
            <div>
              <h1>${esc(schoolName)}</h1>
              <p>EIIN: ${esc(schoolSettings.eiin || '134521')} • DIGITAL STAFF ID</p>
            </div>
          </div>
          <svg class="wave" viewBox="0 0 320 26" preserveAspectRatio="none">
            <path d="M0,18 Q160,-6 320,18 L320,26 L0,26 Z" fill="${t.accent}" />
            <path d="M0,22 Q160,0 320,22 L320,26 L0,26 Z" fill="#ffffff" />
          </svg>
        </div>
        <div class="photo-row">
          <div class="chip"></div>
          <div class="avatar-box">${avatarHtml}</div>
          <div class="status-pill">● ACTIVE</div>
        </div>
        <div class="front-body">
          <p class="name">${esc(staff.name)}</p>
          <span class="desig">${esc(staff.designation)}</span>
          <div class="grid">
            <div class="row"><span class="lbl">Employee ID</span><span class="val" style="color:${t.primary};">${esc(staff.employeeId)}</span></div>
            ${staff.staffRole ? `<div class="row"><span class="lbl">Staff Role</span><span class="val">${esc(staff.staffRole)}</span></div>` : ''}
            <div class="row"><span class="lbl">Department</span><span class="val">${esc(staff.department)}</span></div>
            <div class="row"><span class="lbl">Blood Group</span><span class="val" style="color:#e11d48;">${esc(staff.bloodGroup || 'O+')}</span></div>
            <div class="row"><span class="lbl">Phone</span><span class="val">${esc(staff.phone)}</span></div>
            <div class="row"><span class="lbl">Shift / Medium</span><span class="val">${esc(staff.shift || 'Morning')} • ${esc(staff.medium || 'Bangla')}</span></div>
          </div>
          <div class="sig-box">
            ${sig}
            <div class="sig-name">${esc(printBranding.principalName)}</div>
            <div class="sig-title">${esc(printBranding.principalTitle)}</div>
          </div>
        </div>
      </div>
      <div class="foot-bar">
        <span>SESSION ${esc(currentSession)}</span>
        <span>VERIFIED FACULTY PASS</span>
      </div>
    </div>

    <!-- BACK -->
    <div class="card">
      <div>
        <div class="back-head">
          <span style="font-size:9.5px;font-weight:900;letter-spacing:0.6px;">DIGITAL VERIFICATION PASS</span>
          <span style="font-size:8.5px;font-family:ui-monospace,monospace;color:${t.accent};font-weight:900;">${esc(staff.employeeId)}</span>
        </div>
        <div class="mag-strip"></div>
      </div>
      <div class="back-body">
        <div class="qr-wrap">
          <div class="qr-box">${qrSvg}</div>
          <div>
            <div style="font-size:10px;font-weight:900;color:${t.primary};">Scan to Verify Staff</div>
            <div style="font-size:8.2px;color:#475569;margin-top:3px;line-height:1.35;">Scan QR code with any phone camera to confirm active institutional employment &amp; identity.</div>
            <div style="font-size:8.2px;font-family:ui-monospace,monospace;font-weight:800;color:#0f172a;margin-top:4px;">Code: ${esc(schoolCode)}</div>
          </div>
        </div>

        <div class="grid" style="margin-top:6px;">
          <div class="row"><span class="lbl">Email</span><span class="val">${esc(staff.email || '—')}</span></div>
          <div class="row"><span class="lbl">Joined</span><span class="val">${esc(staff.joiningDate || currentSession)}</span></div>
          <div class="row"><span class="lbl">Emergency Blood</span><span class="val" style="color:#e11d48;">${esc(staff.bloodGroup || 'O+')}</span></div>
          <div class="row"><span class="lbl">Campus Desk</span><span class="val">${esc(schoolSettings.phone || '—')}</span></div>
        </div>

        <div class="terms">
          <strong style="color:${t.primary};">Official Notice:</strong> This digital identity card is the property of <strong>${esc(schoolName)}</strong>. It is non-transferable and must be worn while on campus duty. If found, please return to: ${esc(schoolSettings.address || schoolName)}.
        </div>

        <div class="sig-box" style="margin-top:4px;">
          ${sig}
          <div class="sig-name">${esc(printBranding.principalName)}</div>
          <div class="sig-title">${esc(printBranding.principalTitle)}</div>
        </div>
      </div>
      <div class="foot-bar">
        <span>VALID SESSION ${esc(currentSession)}</span>
        <span>${esc(schoolSettings.eiin ? `EIIN ${schoolSettings.eiin}` : 'OFFICIAL ID')}</span>
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/70 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="w-full max-w-4xl glass-floating rounded-[32px] p-5 sm:p-7 space-y-5 border border-[var(--border-strong)] shadow-2xl my-auto">
        {/* Modal Header (Theme & Signatory strictly managed in Admin Profile!) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-black text-[var(--text-main)] flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-500" />
                <span>Digital Smart Staff ID Card (Front + Back)</span>
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/35">
                {activeTheme.label}
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Dual-sided QR verified PVC pass • Card theme &amp; Principal signatory are synced from Admin Profile
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Side-by-Side Futuristic Digital Front + Back PVC Cards */}
        <div className="p-4 sm:p-6 rounded-[28px] bg-gradient-to-br from-slate-200/80 via-slate-100/75 to-emerald-100/55 dark:from-slate-900/75 dark:via-slate-950/80 dark:to-slate-900/85 border border-[var(--border-subtle)] flex flex-wrap items-stretch justify-center gap-6 sm:gap-8">
          {/* ========= FRONT CARD ========= */}
          <div
            className="w-full max-w-[314px] min-h-[502px] rounded-[24px] overflow-hidden shadow-[0_24px_48px_-14px_rgba(15,23,42,0.42)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
            style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
          >
            <div>
              {/* Curved Wave Futuristic Header */}
              <div
                className="h-[132px] px-4 pt-4 relative overflow-hidden"
                style={{
                  background: `repeating-linear-gradient(-45deg, rgba(255,255,255,0.045) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${activeTheme.primary} 0%, ${activeTheme.primaryDark} 100%)`,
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
                        <span className="text-sm font-black" style={{ color: activeTheme.primary }}>
                          {schoolName.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[12.5px] font-black uppercase tracking-wide leading-tight truncate text-white">
                        {schoolName}
                      </h4>
                      <p className="text-[9px] font-mono text-white/85 truncate mt-0.5">
                        EIIN: {schoolSettings.eiin || '134521'} • DIGITAL STAFF ID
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
                    title="NFC Smart Pass"
                  >
                    <Wifi className="w-3 h-3 rotate-90" />
                  </span>
                </div>

                {/* Curved Gold + White Arch */}
                <svg
                  className="absolute left-0 right-0 bottom-0 w-full h-7"
                  viewBox="0 0 320 28"
                  preserveAspectRatio="none"
                >
                  <path d="M0,20 Q160,-6 320,20 L320,28 L0,28 Z" fill={activeTheme.accent} />
                  <path d="M0,24 Q160,0 320,24 L320,28 L0,28 Z" fill="#ffffff" />
                </svg>
              </div>

              {/* EMV Smart Chip + Portrait + Active Badge */}
              <div className="-mt-12 px-4 flex items-end justify-between relative z-10">
                <div
                  className="w-7 h-5 rounded-md border shadow-sm"
                  style={{
                    background: 'linear-gradient(135deg, #fde68a 0%, #f59e0b 55%, #b45309 100%)',
                    borderColor: 'rgba(120,53,15,0.35)',
                  }}
                  title="Smart EMV Chip"
                />
                <div
                  className="w-[88px] h-[88px] rounded-[18px] p-[3px] shadow-xl"
                  style={{
                    background: `linear-gradient(135deg, ${activeTheme.accent}, ${activeTheme.primary})`,
                  }}
                >
                  {staff.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={staff.avatarUrl}
                      alt={staff.name}
                      className="w-full h-full rounded-[15px] object-cover border-2 border-white bg-slate-100"
                    />
                  ) : (
                    <div
                      className="w-full h-full rounded-[15px] border-2 border-white flex items-center justify-center text-2xl font-black text-white"
                      style={{ backgroundColor: activeTheme.primary }}
                    >
                      {initials}
                    </div>
                  )}
                </div>
                <span className="px-2 py-0.5 rounded-full text-[8.5px] font-black bg-emerald-50 text-emerald-700 border border-emerald-200">
                  ● ACTIVE
                </span>
              </div>

              {/* Staff Identity & Digital Metadata */}
              <div className="px-4 pt-3 pb-3 text-center space-y-2.5">
                <div>
                  <h5 className="text-[17px] font-black text-slate-900 leading-tight">
                    {staff.name}
                  </h5>
                  <span
                    className="inline-block mt-1 px-3 py-0.5 rounded-full text-[10px] font-extrabold border"
                    style={{
                      backgroundColor: activeTheme.tintBg,
                      borderColor: activeTheme.tintBorder,
                      color: activeTheme.primary,
                    }}
                  >
                    {staff.designation}
                  </span>
                </div>

                <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 text-[10.5px] space-y-1.5 text-left">
                  <div className="flex justify-between pb-1 border-b border-dashed border-slate-200">
                    <span className="text-slate-500 font-semibold">Employee ID</span>
                    <strong className="font-mono font-black" style={{ color: activeTheme.primary }}>
                      {staff.employeeId}
                    </strong>
                  </div>
                  {staff.staffRole && (
                    <div className="flex justify-between pb-1 border-b border-dashed border-slate-200">
                      <span className="text-slate-500 font-semibold">Staff Role</span>
                      <strong className="text-slate-900">{staff.staffRole}</strong>
                    </div>
                  )}
                  <div className="flex justify-between pb-1 border-b border-dashed border-slate-200">
                    <span className="text-slate-500 font-semibold">Department</span>
                    <strong className="text-slate-900">{staff.department}</strong>
                  </div>
                  <div className="flex justify-between pb-1 border-b border-dashed border-slate-200">
                    <span className="text-slate-500 font-semibold">Blood Group</span>
                    <strong className="text-rose-600 font-black">{staff.bloodGroup || 'O+'}</strong>
                  </div>
                  <div className="flex justify-between pb-1 border-b border-dashed border-slate-200">
                    <span className="text-slate-500 font-semibold">Phone</span>
                    <strong className="font-mono text-slate-900">{staff.phone}</strong>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 font-semibold">Shift / Medium</span>
                    <strong className="text-slate-800">
                      {staff.shift || 'Morning'} • {staff.medium || 'Bangla'}
                    </strong>
                  </div>
                </div>

                {/* Official Principal Digital Signature */}
                <div className="pt-1.5 border-t border-dashed border-slate-200">
                  {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={printBranding.signatureUrl}
                      alt="Principal Signature"
                      className="h-7 mx-auto object-contain mb-0.5"
                    />
                  ) : (
                    <p className="font-serif italic text-[11px] text-slate-400 mb-0.5">
                      Authorized Sign
                    </p>
                  )}
                  <p className="text-[10px] font-black text-slate-900">{printBranding.principalName}</p>
                  <p className="text-[8.5px] text-slate-500">{printBranding.principalTitle}</p>
                </div>
              </div>
            </div>

            <div
              className="px-4 py-2 text-[8.5px] font-black tracking-wider text-white flex items-center justify-between"
              style={{
                background: `linear-gradient(90deg, ${activeTheme.primaryDark}, ${activeTheme.primary})`,
              }}
            >
              <span>SESSION {currentSession}</span>
              <span className="inline-flex items-center gap-1" style={{ color: activeTheme.accent }}>
                <Sparkles className="w-2.5 h-2.5" />
                <span>DIGITAL PASS</span>
              </span>
            </div>
          </div>

          {/* ========= BACK CARD ========= */}
          <div
            className="w-full max-w-[314px] min-h-[502px] rounded-[24px] overflow-hidden shadow-[0_24px_48px_-14px_rgba(15,23,42,0.42)] border border-slate-200/90 flex flex-col justify-between relative transition-transform duration-300 hover:-translate-y-1"
            style={{ backgroundColor: '#ffffff', color: '#0f172a' }}
          >
            <div>
              <div
                className="px-4 py-3 text-white flex items-center justify-between"
                style={{
                  background: `linear-gradient(135deg, ${activeTheme.primaryDark}, ${activeTheme.primary})`,
                  borderBottom: `3px solid ${activeTheme.accent}`,
                }}
              >
                <span className="text-[10px] font-black uppercase tracking-wider">
                  Digital Verification Pass
                </span>
                <span
                  className="text-[9.5px] font-mono font-black"
                  style={{ color: activeTheme.accent }}
                >
                  {staff.employeeId}
                </span>
              </div>
              {/* Magnetic Security Strip */}
              <div className="h-6 bg-gradient-to-r from-slate-950 via-slate-800 to-slate-950 mt-2" />
            </div>

            <div className="px-4 py-3 flex-1 flex flex-col justify-between gap-2.5 text-[10.5px]">
              {/* Real Scannable QR Verification Block */}
              <div
                className="p-3 rounded-2xl border flex items-center gap-3"
                style={{
                  backgroundColor: activeTheme.tintBg,
                  borderColor: activeTheme.tintBorder,
                }}
              >
                <div className="p-1.5 rounded-xl bg-white border border-slate-200 shadow-sm flex-shrink-0">
                  <ScannableQrCode value={qrPayload} size={76} fgColor="#0f172a" bgColor="#ffffff" />
                </div>
                <div className="min-w-0 space-y-1">
                  <p className="text-[11px] font-black" style={{ color: activeTheme.primary }}>
                    Scan to Verify Staff
                  </p>
                  <p className="text-[9.5px] text-slate-600 leading-snug">
                    Scan QR code to verify active campus employment &amp; faculty identity online.
                  </p>
                  <p className="text-[9.5px] font-mono font-black text-slate-900">
                    Code: {schoolCode}
                  </p>
                </div>
              </div>

              {/* Emergency & Contact Metadata */}
              <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Mail className="w-3 h-3 text-sky-600" />
                    Email
                  </span>
                  <strong className="font-mono text-[9.5px] text-slate-900 truncate max-w-[165px]">
                    {staff.email || '—'}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500 inline-flex items-center gap-1">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    Campus Desk
                  </span>
                  <strong className="font-mono text-slate-900">
                    {schoolSettings.phone || '—'}
                  </strong>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-500">Joined</span>
                  <strong className="font-mono text-slate-900">
                    {staff.joiningDate || currentSession}
                  </strong>
                </div>
                <div className="flex items-start justify-between gap-2 pt-1 border-t border-dashed border-slate-200">
                  <span className="text-slate-500 inline-flex items-center gap-1 flex-shrink-0">
                    <MapPin className="w-3 h-3 text-rose-500" />
                    Campus
                  </span>
                  <strong className="text-[9.5px] text-slate-800 text-right leading-tight">
                    {schoolSettings.address || schoolName}
                  </strong>
                </div>
              </div>

              {/* Terms & Return Notice */}
              <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-[9px] text-slate-600 leading-relaxed">
                <strong style={{ color: activeTheme.primary }}>Official Notice:</strong> This
                digital card is property of <strong>{schoolName}</strong>. Must be displayed while
                on campus duty. If found, please return to the Principal&apos;s Office.
              </div>

              {/* Authorized Signatory Mirror */}
              <div className="pt-1 border-t border-dashed border-slate-200 text-center">
                {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={printBranding.signatureUrl}
                    alt="Principal Signature"
                    className="h-6 mx-auto object-contain mb-0.5"
                  />
                ) : (
                  <p className="font-serif italic text-[10.5px] text-slate-400 mb-0.5">
                    Authorized Sign
                  </p>
                )}
                <p className="text-[9.5px] font-black text-slate-900">{printBranding.principalName}</p>
                <p className="text-[8px] text-slate-500">{printBranding.principalTitle}</p>
              </div>
            </div>

            <div
              className="px-4 py-2 text-[8.5px] font-black tracking-wider text-white flex items-center justify-between"
              style={{
                background: `linear-gradient(90deg, ${activeTheme.primaryDark}, ${activeTheme.primary})`,
              }}
            >
              <span>VALID SESSION {currentSession}</span>
              <span style={{ color: activeTheme.accent }}>
                {schoolSettings.eiin ? `EIIN ${schoolSettings.eiin}` : 'OFFICIAL ID'}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-[11px] text-[var(--text-muted)]">
            Tip: Change Campus ID Card colour or Principal signature anytime from{' '}
            <strong className="text-[var(--text-main)]">Admin Profile → Aurora Annex</strong>.
          </span>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrintId}
              className="px-5 py-2 rounded-full bg-gradient-to-r from-[var(--primary)] to-teal-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Front + Back ID</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ========================================================================== */
/* 2. OFFICIAL BRANDED PAYSLIP MODAL                                          */
/* ========================================================================== */

interface StaffPayslipModalProps {
  staff: StaffMember | null;
  record: MonthlyPayrollRecord | null;
  monthLabel: string;
  schoolSettings: SchoolSettings;
  onClose: () => void;
}

export const StaffPayslipModal: React.FC<StaffPayslipModalProps> = ({
  staff,
  record,
  monthLabel,
  schoolSettings,
  onClose,
}) => {
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);
  if (!staff || !record) return null;

  const netPayable = computeNetPayable(staff, record);
  const grossEarnings = staff.basicSalary + staff.allowances + record.bonus;
  const totalDeductions = staff.deductions + record.extraDeduction;

  const handleShareWhatsApp = () => {
    const text = `💼 *${schoolSettings.schoolName}* — Salary Payslip\n📅 Month: *${monthLabel}*\n\n👤 ${staff.name} (${staff.employeeId})\n🏷️ ${staff.designation}\n\n💰 Basic: ৳${staff.basicSalary.toLocaleString()}\n➕ Allowances: ৳${staff.allowances.toLocaleString()}${
      record.bonus > 0 ? `\n🎁 Bonus: ৳${record.bonus.toLocaleString()}` : ''
    }\n➖ Deductions: ৳${totalDeductions.toLocaleString()}\n\n✅ *Net Payable: ৳${netPayable.toLocaleString()}*\n💳 Mode: ${record.paymentMode} • Status: ${record.status}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const handlePrintPayslip = () => {
    const win = window.open('', '_blank', 'width=800,height=950');
    if (!win) {
      window.print();
      return;
    }
    const logo =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:64px;height:64px;border-radius:50%;object-fit:cover;border:2px solid #087e83;" />`
        : `<div style="width:60px;height:60px;border-radius:50%;background:#087e83;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;">${esc(schoolSettings.schoolName.slice(0, 2).toUpperCase())}</div>`;

    const sig =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:48px;max-width:150px;object-fit:contain;margin:0 auto 4px;" />`
        : `<div style="height:36px;"></div>`;

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Payslip — ${esc(staff.name)} (${esc(monthLabel)})</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:32px; background:#fff; }
  .sheet { max-width: 720px; margin:0 auto; border:1px solid #cbd5e1; border-radius:18px; padding:32px 36px; }
  .head { display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid #087e83; padding-bottom:16px; margin-bottom:20px; }
  .left { display:flex; align-items:center; gap:14px; }
  .badge { padding:5px 14px; border-radius:999px; font-size:11px; font-weight:800; background:${record.status === 'Paid' ? '#dcfce7;color:#15803d;' : '#fef3c7;color:#b45309;'} }
  .info { display:grid; grid-template-columns:1fr 1fr; gap:8px 20px; background:#f8fafc; padding:14px 18px; border-radius:12px; border:1px solid #e2e8f0; font-size:12px; margin-bottom:20px; }
  table { width:100%; border-collapse:collapse; font-size:12.5px; margin-bottom:20px; }
  th, td { border:1px solid #e2e8f0; padding:10px 14px; text-align:left; }
  th { background:#f1f5f9; font-weight:800; }
  .right { text-align:right; font-family:monospace; }
  .net { background:#ecfdf5; font-weight:900; color:#047857; font-size:14px; }
  .foot { display:flex; justify-content:space-between; align-items:flex-end; margin-top:42px; padding-top:14px; border-top:1px solid #e2e8f0; }
  .sig { text-align:center; min-width:180px; }
  .sig-line { border-top:1px solid #334155; padding-top:5px; font-weight:800; font-size:12px; }
  @media print { body { padding:0; } .sheet { border:none; } }
</style></head><body>
  <div class="sheet">
    <div class="head">
      <div class="left">${logo}<div><h1 style="margin:0;font-size:20px;font-weight:900;">${esc(schoolSettings.schoolName)}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">${esc(schoolSettings.address)} • EIIN: ${esc(schoolSettings.eiin || '134521')}</p></div></div>
      <div style="text-align:right;"><div style="font-size:11px;font-weight:800;color:#087e83;text-transform:uppercase;">Salary Payslip</div><div style="font-size:13px;font-weight:900;margin:2px 0 6px;">${esc(monthLabel)}</div><span class="badge">${esc(record.status)}</span></div>
    </div>
    <div class="info">
      <div><strong>Employee:</strong> ${esc(staff.name)}</div>
      <div><strong>Employee ID:</strong> ${esc(staff.employeeId)}</div>
      <div><strong>Designation:</strong> ${esc(staff.designation)}</div>
      <div><strong>Department:</strong> ${esc(staff.department)}</div>
      <div><strong>Payment Mode:</strong> ${esc(record.paymentMode)}</div>
      <div><strong>Account / Wallet:</strong> ${esc(staff.accountNumber || 'School Counter')}</div>
    </div>
    <table>
      <thead><tr><th>Earnings & Deductions Breakdown</th><th class="right">Amount (BDT ৳)</th></tr></thead>
      <tbody>
        <tr><td>Basic Monthly Salary</td><td class="right">৳${staff.basicSalary.toLocaleString()}</td></tr>
        <tr><td style="color:#047857;">House Rent, Medical & Conveyance Allowances</td><td class="right" style="color:#047857;">+৳${staff.allowances.toLocaleString()}</td></tr>
        ${record.bonus > 0 ? `<tr><td style="color:#b45309;">Festival / Performance Bonus</td><td class="right" style="color:#b45309;">+৳${record.bonus.toLocaleString()}</td></tr>` : ''}
        <tr><td style="color:#be123c;">Provident Fund & Standard Deductions</td><td class="right" style="color:#be123c;">-৳${staff.deductions.toLocaleString()}</td></tr>
        ${record.extraDeduction > 0 ? `<tr><td style="color:#be123c;">Absent Deduction / Salary Advance</td><td class="right" style="color:#be123c;">-৳${record.extraDeduction.toLocaleString()}</td></tr>` : ''}
        <tr class="net"><td>Net Payable Salary (Gross ৳${grossEarnings.toLocaleString()} − Deductions ৳${totalDeductions.toLocaleString()})</td><td class="right">৳${netPayable.toLocaleString()}</td></tr>
      </tbody>
    </table>
    <div class="foot">
      <div style="font-size:11px;color:#64748b;max-width:300px;">${esc(printBranding.receiptFooter)}</div>
      <div class="sig">${sig}<div class="sig-line">${esc(printBranding.principalName)}</div><div style="font-size:10px;color:#64748b;">${esc(printBranding.principalTitle)}</div></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-7 space-y-5 border border-[var(--border-strong)] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">Official Salary Payslip</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {monthLabel} • {staff.name} ({staff.employeeId})
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="px-3.5 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={handlePrintPayslip}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Paper Payslip Preview */}
        <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xl space-y-5 text-xs">
          <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-teal-700">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-teal-700/35 bg-teal-700 text-white flex items-center justify-center font-black text-base flex-shrink-0">
                {printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={schoolSettings.schoolLogoUrl} alt="" className="w-full h-full object-cover bg-white" />
                ) : (
                  schoolSettings.schoolName.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">{schoolSettings.schoolName}</h4>
                <p className="text-[11px] text-slate-600">{schoolSettings.address}</p>
                <p className="text-[10px] font-mono text-teal-800 font-bold">
                  EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Board'}
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[10px] uppercase tracking-wider font-bold text-teal-700">Payslip</p>
              <p className="text-sm font-black text-slate-900">{monthLabel}</p>
              <span
                className={`inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                  record.status === 'Paid'
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-amber-100 text-amber-700'
                }`}
              >
                {record.status === 'Paid' ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  <Clock className="w-3 h-3" />
                )}
                <span>{record.status}</span>
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div><span className="text-slate-500">Employee:</span> <strong className="ml-1">{staff.name}</strong></div>
            <div><span className="text-slate-500">ID:</span> <strong className="ml-1 font-mono text-teal-700">{staff.employeeId}</strong></div>
            <div><span className="text-slate-500">Designation:</span> <strong className="ml-1">{staff.designation}</strong></div>
            <div><span className="text-slate-500">Department:</span> <strong className="ml-1">{staff.department}</strong></div>
            <div><span className="text-slate-500">Payout Mode:</span> <strong className="ml-1">{record.paymentMode}</strong></div>
            <div><span className="text-slate-500">Account:</span> <strong className="ml-1 font-mono">{staff.accountNumber || 'Counter'}</strong></div>
          </div>

          <table className="w-full border border-slate-200 rounded-xl overflow-hidden">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-2.5 text-left font-bold">Earnings & Deductions</th>
                <th className="p-2.5 text-right font-bold">Amount (৳)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr><td className="p-2.5">Basic Salary</td><td className="p-2.5 text-right font-mono font-semibold">৳{staff.basicSalary.toLocaleString()}</td></tr>
              <tr><td className="p-2.5 text-emerald-700">Allowances (House Rent, Medical, Conveyance)</td><td className="p-2.5 text-right font-mono font-semibold text-emerald-700">+৳{staff.allowances.toLocaleString()}</td></tr>
              {record.bonus > 0 && (
                <tr><td className="p-2.5 text-amber-700">Eid / Festival Bonus</td><td className="p-2.5 text-right font-mono font-semibold text-amber-700">+৳{record.bonus.toLocaleString()}</td></tr>
              )}
              <tr><td className="p-2.5 text-rose-600">Provident Fund & Deductions</td><td className="p-2.5 text-right font-mono font-semibold text-rose-600">-৳{staff.deductions.toLocaleString()}</td></tr>
              {record.extraDeduction > 0 && (
                <tr><td className="p-2.5 text-rose-600">Absent Deduction / Salary Advance</td><td className="p-2.5 text-right font-mono font-semibold text-rose-600">-৳{record.extraDeduction.toLocaleString()}</td></tr>
              )}
              <tr className="bg-emerald-50 font-black text-emerald-800">
                <td className="p-3">Net Payable Salary</td>
                <td className="p-3 text-right font-mono text-sm">৳{netPayable.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

          <div className="flex items-end justify-between gap-4 pt-4 border-t border-slate-200">
            <p className="text-[10.5px] text-slate-500 italic max-w-xs">{printBranding.receiptFooter}</p>
            <div className="text-center min-w-[160px]">
              {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={printBranding.signatureUrl} alt="" className="h-10 mx-auto object-contain mb-1" />
              ) : (
                <div className="h-7" />
              )}
              <div className="border-t border-slate-400 pt-1">
                <p className="text-[11px] font-black text-slate-900">{printBranding.principalName}</p>
                <p className="text-[9.5px] text-slate-500">{printBranding.principalTitle}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
