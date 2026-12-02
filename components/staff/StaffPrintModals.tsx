'use client';

import React, { useMemo } from 'react';
import { X, Printer, Share2, CheckCircle2, Clock } from 'lucide-react';
import { SchoolSettings, StaffMember } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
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
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);
  if (!staff) return null;

  const handlePrintId = () => {
    const win = window.open('', '_blank', 'width=520,height=720');
    if (!win) {
      window.print();
      return;
    }
    const logo =
      schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:44px;height:44px;border-radius:50%;object-fit:cover;background:#fff;padding:2px;" />`
        : `<div style="width:44px;height:44px;border-radius:50%;background:rgba(255,255,255,0.2);display:flex;align-items:center;justify-content:center;font-weight:900;color:#fff;">${esc(schoolSettings.schoolName.slice(0, 2).toUpperCase())}</div>`;

    const sig =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:36px;max-width:120px;object-fit:contain;margin:0 auto 4px;" />`
        : `<div style="height:26px;"></div>`;

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Staff ID — ${esc(staff.name)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; display:flex; justify-content:center; align-items:center; min-height:100vh; margin:0; background:#f1f5f9; }
  .card { width: 320px; border-radius: 24px; overflow: hidden; background: #fff; border: 1px solid #cbd5e1; box-shadow: 0 20px 40px rgba(15,23,42,0.15); }
  .top { background: linear-gradient(135deg, #063d3a, #087e83); color:#fff; padding: 18px 20px 44px; text-align:center; }
  .brand { display:flex; align-items:center; justify-content:center; gap:10px; }
  .brand h1 { font-size: 14px; font-weight: 900; margin: 0; text-align:left; }
  .brand p { font-size: 9.5px; opacity: .85; margin: 2px 0 0; text-align:left; }
  .avatar-wrap { margin-top: -36px; display:flex; justify-content:center; }
  .avatar { width: 88px; height: 88px; border-radius: 50%; object-fit:cover; border: 4px solid #fff; box-shadow: 0 8px 20px rgba(0,0,0,0.18); }
  .body { padding: 12px 22px 20px; text-align:center; }
  .name { font-size: 17px; font-weight: 900; color: #0f172a; margin: 4px 0 2px; }
  .desig { font-size: 11px; color: #087e83; font-weight: 700; margin: 0 0 12px; }
  .grid { text-align:left; font-size: 11px; background:#f8fafc; border-radius: 14px; padding: 10px 14px; border: 1px solid #e2e8f0; }
  .row { display:flex; justify-content:space-between; padding: 3px 0; }
  .lbl { color:#64748b; } .val { font-weight:700; color:#0f172a; }
  .sig { margin-top: 14px; padding-top: 8px; border-top: 1px dashed #cbd5e1; font-size: 10px; color:#475569; }
  @media print { body { background:#fff; } .card { box-shadow:none; } }
</style></head><body>
  <div class="card">
    <div class="top">
      <div class="brand">${logo}<div><h1>${esc(schoolSettings.schoolName)}</h1><p>EIIN: ${esc(schoolSettings.eiin || '134521')} • Staff Identity</p></div></div>
    </div>
    <div class="avatar-wrap"><img class="avatar" src="${staff.avatarUrl}" /></div>
    <div class="body">
      <div class="name">${esc(staff.name)}</div>
      <div class="desig">${esc(staff.designation)}</div>
      <div class="grid">
        <div class="row"><span class="lbl">Employee ID</span><span class="val">${esc(staff.employeeId)}</span></div>
        <div class="row"><span class="lbl">Department</span><span class="val">${esc(staff.department)}</span></div>
        <div class="row"><span class="lbl">Medium / Shift</span><span class="val">${esc(staff.medium || 'Bangla')} • ${esc(staff.shift || 'Morning')}</span></div>
        <div class="row"><span class="lbl">Blood Group</span><span class="val" style="color:#e11d48;">${esc(staff.bloodGroup || 'O+')}</span></div>
        <div class="row"><span class="lbl">Phone</span><span class="val">${esc(staff.phone)}</span></div>
        <div class="row"><span class="lbl">Session</span><span class="val">${esc(currentSession)}</span></div>
      </div>
      <div class="sig">${sig}<div style="font-weight:800;color:#0f172a;">${esc(printBranding.principalName)}</div><div>${esc(printBranding.principalTitle)}</div></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-md glass-floating rounded-[32px] p-6 space-y-5 border border-[var(--border-strong)] shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)]">Official Staff ID Card</h3>
            <p className="text-[11px] text-[var(--text-muted)]">Branded with School Logo & Principal Signature</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* ID Card Visual */}
        <div className="mx-auto w-[300px] rounded-[26px] overflow-hidden bg-white text-slate-900 shadow-2xl border border-slate-200">
          <div className="bg-gradient-to-br from-[#063D3A] to-[#087E83] text-white px-5 pt-4 pb-10">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-white/15 border border-white/30 flex items-center justify-center font-black text-xs flex-shrink-0">
                {schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={schoolSettings.schoolLogoUrl} alt="" className="w-full h-full object-cover bg-white" />
                ) : (
                  schoolSettings.schoolName.slice(0, 2).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-black truncate">{schoolSettings.schoolName}</h4>
                <p className="text-[9px] text-white/80 font-mono">
                  EIIN: {schoolSettings.eiin || '134521'} • Staff ID
                </p>
              </div>
            </div>
          </div>

          <div className="-mt-8 flex justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={staff.avatarUrl}
              alt={staff.name}
              className="w-20 h-20 rounded-full object-cover ring-4 ring-white shadow-lg"
            />
          </div>

          <div className="px-5 pt-2.5 pb-5 text-center space-y-3">
            <div>
              <h5 className="text-base font-black text-slate-900 leading-tight">{staff.name}</h5>
              <p className="text-[11px] font-bold text-teal-700 mt-0.5">{staff.designation}</p>
            </div>

            <div className="p-3 rounded-2xl bg-slate-50 border border-slate-200 text-[10.5px] space-y-1.5 text-left">
              <div className="flex justify-between"><span className="text-slate-500">Emp ID</span><strong className="font-mono text-teal-700">{staff.employeeId}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Department</span><strong>{staff.department}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Blood Group</span><strong className="text-rose-600">{staff.bloodGroup || 'O+'}</strong></div>
              <div className="flex justify-between"><span className="text-slate-500">Phone</span><strong className="font-mono">{staff.phone}</strong></div>
            </div>

            <div className="pt-2 border-t border-dashed border-slate-200">
              {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={printBranding.signatureUrl} alt="Principal Signature" className="h-8 mx-auto object-contain mb-1" />
              ) : (
                <p className="font-serif italic text-xs text-slate-400 mb-1">Authorized Sign</p>
              )}
              <p className="text-[10px] font-black text-slate-800">{printBranding.principalName}</p>
              <p className="text-[9px] text-slate-500">{printBranding.principalTitle}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full border border-[var(--border-subtle)] text-xs font-bold text-[var(--text-muted)]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintId}
            className="px-5 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print ID Card</span>
          </button>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-md animate-fade-in">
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
