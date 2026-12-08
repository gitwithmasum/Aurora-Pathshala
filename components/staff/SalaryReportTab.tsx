'use client';

import React, { useMemo } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Building2,
  Wallet,
} from 'lucide-react';
import { SchoolSettings, StaffMember } from '@/types';
import { loadAdminConfig, STAFF_ID_THEMES } from '@/components/settings/admin-store';
import {
  PAYROLL_MONTHS,
  PayrollLedgerMap,
  computeNetPayable,
  getPayrollRecordForStaff,
} from './staff-store';
import { GlassSelect } from '@/components/ui/GlassSelect';

interface SalaryReportTabProps {
  staffMembers: StaffMember[];
  payrollLedger: PayrollLedgerMap;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  schoolSettings: SchoolSettings;
}

export const SalaryReportTab: React.FC<SalaryReportTabProps> = ({
  staffMembers,
  payrollLedger,
  selectedMonth,
  onChangeMonth,
  schoolSettings,
}) => {
  const yearPart = selectedMonth.split(' ')[1] || String(new Date().getFullYear());
  const monthPart = selectedMonth.split(' ')[0] || 'April';

  const analytics = useMemo(() => {
    let grossTotal = 0;
    let deductionsTotal = 0;
    let netTotal = 0;
    let bonusTotal = 0;
    let disbursedTotal = 0;

    const deptMap: Record<string, { count: number; total: number }> = {};
    const modeMap: Record<string, { count: number; total: number }> = {
      Bank: { count: 0, total: 0 },
      bKash: { count: 0, total: 0 },
      Nagad: { count: 0, total: 0 },
      Cash: { count: 0, total: 0 },
    };

    const items = staffMembers.map((st) => {
      const rec = getPayrollRecordForStaff(payrollLedger, selectedMonth, st);
      const gross = st.basicSalary + st.allowances + rec.bonus;
      const deduct = st.deductions + rec.extraDeduction;
      const net = computeNetPayable(st, rec);

      grossTotal += gross;
      deductionsTotal += deduct;
      netTotal += net;
      bonusTotal += rec.bonus;
      if (rec.status === 'Paid') disbursedTotal += net;

      if (!deptMap[st.department]) deptMap[st.department] = { count: 0, total: 0 };
      deptMap[st.department].count += 1;
      deptMap[st.department].total += net;

      if (!modeMap[rec.paymentMode]) modeMap[rec.paymentMode] = { count: 0, total: 0 };
      modeMap[rec.paymentMode].count += 1;
      modeMap[rec.paymentMode].total += net;

      return { staff: st, record: rec, gross, deduct, net };
    });

    const departments = Object.entries(deptMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.total - a.total);

    return {
      items,
      grossTotal,
      deductionsTotal,
      netTotal,
      bonusTotal,
      disbursedTotal,
      pendingTotal: netTotal - disbursedTotal,
      departments,
      modes: Object.entries(modeMap).map(([name, data]) => ({ name, ...data })),
    };
  }, [staffMembers, payrollLedger, selectedMonth]);

  const handleExportCSV = () => {
    const headers = [
      'Employee ID',
      'Staff Name',
      'Designation',
      'Department',
      'Payment Mode',
      'Account / Wallet',
      'Basic (BDT)',
      'Allowances (BDT)',
      'Bonus (BDT)',
      'Deductions (BDT)',
      'Net Payable (BDT)',
      'Status',
    ];
    const rows = analytics.items.map(({ staff, record, deduct, net }) => [
      staff.employeeId,
      `"${staff.name.replace(/"/g, '""')}"`,
      `"${staff.designation.replace(/"/g, '""')}"`,
      `"${staff.department}"`,
      record.paymentMode,
      `"${staff.accountNumber || 'Counter'}"`,
      staff.basicSalary,
      staff.allowances,
      record.bonus,
      deduct,
      net,
      record.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurora-pathshala-payroll-${selectedMonth.toLowerCase().replace(/\s+/g, '-')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintRegister = () => {
    const printBranding = loadAdminConfig().printBranding;
    const theme =
      STAFF_ID_THEMES.find((t) => t.key === (printBranding.staffIdTheme || 'emerald')) ||
      STAFF_ID_THEMES[0];
    const win = window.open('', '_blank', 'width=980,height=920');
    if (!win) {
      window.print();
      return;
    }

    const esc = (v?: string | number | null) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const pendingTotal = Math.max(0, analytics.netTotal - analytics.disbursedTotal);
    const paidPct =
      analytics.netTotal > 0
        ? Math.min(100, Math.round((analytics.disbursedTotal / analytics.netTotal) * 100))
        : 0;
    const issueDate = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
    const regSerial = `PAY-${selectedMonth.replace(/\s+/g, '-').toUpperCase()}`;

    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<div style="width:52px;height:52px;border-radius:14px;overflow:hidden;border:2.5px solid ${theme.accent};background:#fff;flex-shrink:0;box-shadow:0 6px 14px rgba(0,0,0,0.22);"><img src="${esc(
          schoolSettings.schoolLogoUrl
        )}" alt="Logo" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
      : `<div style="width:52px;height:52px;border-radius:14px;border:2.5px solid ${theme.accent};background:rgba(255,255,255,0.14);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;flex-shrink:0;">${esc(
          schoolSettings.schoolName.slice(0, 2).toUpperCase()
        )}</div>`;

    const sigImg =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${esc(
            printBranding.signatureUrl
          )}" alt="Principal Signature" style="height:34px;max-width:140px;object-fit:contain;margin:0 auto 4px;display:block;" />`
        : `<div style="height:28px;"></div>`;

    const payoutBadge = (mode: string) => {
      const m = mode.toLowerCase();
      if (m.includes('bkash')) return `background:#fdf2f8;color:#be185d;border:1px solid #fbcfe8;`;
      if (m.includes('nagad')) return `background:#fff7ed;color:#c2410c;border:1px solid #fed7aa;`;
      if (m.includes('bank')) return `background:#eff6ff;color:#1d4ed8;border:1px solid #bfdbfe;`;
      return `background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;`;
    };

    const tableRows = analytics.items
      .map(({ staff, record, deduct, net }, idx) => {
        const isPaid = record.status === 'Paid';
        const statusStyle = isPaid
          ? 'background:#ecfdf5;color:#047857;border:1px solid #6ee7b7;'
          : 'background:#fffbeb;color:#b45309;border:1px solid #fcd34d;';
        return `
      <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};">
        <td style="white-space:nowrap;">
          <span style="display:inline-block;padding:3px 7px;border-radius:8px;background:${theme.tintBg};border:1px solid ${theme.tintBorder};color:${theme.primary};font-family:ui-monospace,monospace;font-weight:800;font-size:10px;">${esc(
            staff.employeeId
          )}</span>
        </td>
        <td>
          <div style="font-weight:800;color:#0f172a;font-size:11.5px;">${esc(staff.name)}</div>
          <div style="font-size:9.5px;color:#64748b;margin-top:1px;">${esc(staff.designation)}</div>
        </td>
        <td style="color:#334155;font-weight:600;">${esc(staff.department)}</td>
        <td>
          <span style="display:inline-block;padding:2px 7px;border-radius:999px;font-size:9.5px;font-weight:800;${payoutBadge(
            record.paymentMode
          )}">${esc(record.paymentMode)}</span>
          <div style="font-size:9px;font-family:ui-monospace,monospace;color:#64748b;margin-top:2px;">${esc(
            staff.accountNumber || 'Counter'
          )}</div>
        </td>
        <td style="text-align:right;font-family:ui-monospace,monospace;font-weight:700;color:#1e293b;white-space:nowrap;">৳${staff.basicSalary.toLocaleString()}</td>
        <td style="text-align:right;font-family:ui-monospace,monospace;font-weight:700;color:#047857;white-space:nowrap;">+৳${(
          staff.allowances + record.bonus
        ).toLocaleString()}</td>
        <td style="text-align:right;font-family:ui-monospace,monospace;font-weight:700;color:#be123c;white-space:nowrap;">-৳${deduct.toLocaleString()}</td>
        <td style="text-align:right;font-family:ui-monospace,monospace;font-weight:900;color:#0f172a;font-size:11.5px;white-space:nowrap;">৳${net.toLocaleString()}</td>
        <td style="text-align:center;white-space:nowrap;">
          <span style="display:inline-block;padding:3px 9px;border-radius:999px;font-size:9.5px;font-weight:800;${statusStyle}">● ${esc(
            record.status
          )}</span>
        </td>
      </tr>`;
      })
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${esc(schoolSettings.schoolName)} — Monthly Payroll Register (${esc(selectedMonth)})</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { margin: 0; padding: 12mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
  .frame { border: 2px solid ${theme.primary}; border-radius: 20px; overflow: hidden; box-shadow: 0 18px 42px rgba(15,23,42,0.08); }
  .banner { background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.035) 0 8px, transparent 8px 16px), linear-gradient(135deg, ${theme.primary} 0%, ${theme.primaryDark} 100%); color: #fff; padding: 18px 22px; display: flex; justify-content: space-between; align-items: center; gap: 16px; border-bottom: 4px solid ${theme.accent}; }
  .brand-left { display: flex; align-items: center; gap: 13px; min-width: 0; }
  .school-name { margin: 0; font-size: 18px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.4px; line-height: 1.15; }
  .school-meta { margin: 4px 0 0; font-size: 10px; color: rgba(255,255,255,0.82); }
  .doc-pill { text-align: right; flex-shrink: 0; }
  .doc-tag { display: inline-block; padding: 4px 11px; border-radius: 999px; background: rgba(245,158,11,0.2); border: 1px solid ${theme.accent}; color: #fde68a; font-size: 9.5px; font-weight: 900; letter-spacing: 0.9px; text-transform: uppercase; }
  .doc-month { font-size: 16px; font-weight: 900; margin-top: 5px; letter-spacing: -0.2px; }
  .doc-ref { font-size: 9px; font-family: ui-monospace, monospace; color: rgba(255,255,255,0.75); margin-top: 2px; }
  .content { padding: 18px 20px 20px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 16px; }
  .kpi { border-radius: 14px; padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; }
  .kpi-lbl { font-size: 8.5px; font-weight: 900; letter-spacing: 0.7px; text-transform: uppercase; color: #64748b; }
  .kpi-val { font-size: 15px; font-weight: 900; font-family: ui-monospace, monospace; margin-top: 3px; color: #0f172a; }
  .kpi-sub { font-size: 9px; color: #64748b; margin-top: 2px; font-weight: 600; }
  .tbl-wrap { border: 1.2px solid #cbd5e1; border-radius: 14px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  thead th { background: ${theme.primary}; color: #ffffff; font-size: 9px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.6px; padding: 9px 8px; text-align: left; }
  tbody td { padding: 8px 8px; border-top: 1px solid #e2e8f0; vertical-align: middle; }
  .tot-row td { background: ${theme.tintBg}; border-top: 2px solid ${theme.primary}; font-weight: 900; color: ${theme.primary}; padding: 10px 8px; font-size: 11px; }
  .progress-bar-wrap { margin-top: 14px; padding: 10px 14px; border-radius: 12px; background: #f8fafc; border: 1px solid #e2e8f0; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
  .bar-track { flex: 1; height: 7px; border-radius: 999px; background: #e2e8f0; overflow: hidden; }
  .bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, ${theme.primary}, #10b981); width: ${paidPct}%; }
  .foot { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 34px; padding: 0 8px; }
  .sig { text-align: center; min-width: 195px; }
  .sig-line { border-top: 1.5px solid #334155; padding-top: 6px; font-size: 11px; font-weight: 900; color: #0f172a; }
  .sig-role { font-size: 9.5px; color: #64748b; margin-top: 2px; }
  .stamp-box { width: 92px; height: 52px; border: 1.5px dashed #cbd5e1; border-radius: 12px; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 8.5px; font-weight: 800; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.6px; }
  .bottom-bar { background: ${theme.primaryDark}; color: rgba(255,255,255,0.85); padding: 7px 20px; font-size: 8.5px; font-weight: 700; display: flex; justify-content: space-between; letter-spacing: 0.4px; }
</style></head><body>
  <div class="frame">
    <div class="banner">
      <div class="brand-left">
        ${logoHtml}
        <div>
          <h1 class="school-name">${esc(schoolSettings.schoolName)}</h1>
          <p class="school-meta">${esc(schoolSettings.address || 'Campus Head Office')} • EIIN: ${esc(
            schoolSettings.eiin || '134521'
          )}${schoolSettings.phone ? ` • ${esc(schoolSettings.phone)}` : ''}</p>
        </div>
      </div>
      <div class="doc-pill">
        <span class="doc-tag">Monthly Payroll Register</span>
        <div class="doc-month">${esc(selectedMonth)}</div>
        <div class="doc-ref">Ref: ${esc(regSerial)} • Issued ${esc(issueDate)}</div>
      </div>
    </div>

    <div class="content">
      <div class="kpis">
        <div class="kpi" style="background:${theme.tintBg};border-color:${theme.tintBorder};">
          <div class="kpi-lbl" style="color:${theme.primary};">Staff Count</div>
          <div class="kpi-val" style="color:${theme.primary};">${analytics.items.length}</div>
          <div class="kpi-sub">Active Payroll Sheet</div>
        </div>
        <div class="kpi" style="background:#f0fdf4;border-color:#bbf7d0;">
          <div class="kpi-lbl" style="color:#047857;">Gross Earnings</div>
          <div class="kpi-val" style="color:#047857;">৳${analytics.grossTotal.toLocaleString()}</div>
          <div class="kpi-sub">Bonus: ৳${analytics.bonusTotal.toLocaleString()}</div>
        </div>
        <div class="kpi" style="background:#fff1f2;border-color:#fecdd3;">
          <div class="kpi-lbl" style="color:#be123c;">Deductions</div>
          <div class="kpi-val" style="color:#be123c;">-৳${analytics.deductionsTotal.toLocaleString()}</div>
          <div class="kpi-sub">Tax / Absence / Adj.</div>
        </div>
        <div class="kpi" style="background:#eff6ff;border-color:#bfdbfe;">
          <div class="kpi-lbl" style="color:#1d4ed8;">Net Payable</div>
          <div class="kpi-val" style="color:#0f172a;">৳${analytics.netTotal.toLocaleString()}</div>
          <div class="kpi-sub" style="color:${pendingTotal > 0 ? '#b45309' : '#047857'};">Paid ৳${analytics.disbursedTotal.toLocaleString()} • Due ৳${pendingTotal.toLocaleString()}</div>
        </div>
      </div>

      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>Emp ID</th>
              <th>Staff Member</th>
              <th>Department</th>
              <th>Payout Mode</th>
              <th style="text-align:right;">Basic</th>
              <th style="text-align:right;">Allow + Bonus</th>
              <th style="text-align:right;">Deductions</th>
              <th style="text-align:right;">Net Payable</th>
              <th style="text-align:center;">Status</th>
            </tr>
          </thead>
          <tbody>
            ${tableRows}
            <tr class="tot-row">
              <td colspan="4">GRAND TOTAL (${analytics.items.length} STAFF)</td>
              <td colspan="3" style="text-align:right;font-family:ui-monospace,monospace;">Gross ৳${analytics.grossTotal.toLocaleString()} − Deduct ৳${analytics.deductionsTotal.toLocaleString()}</td>
              <td style="text-align:right;font-family:ui-monospace,monospace;font-size:12px;">৳${analytics.netTotal.toLocaleString()}</td>
              <td style="text-align:center;font-family:ui-monospace,monospace;">Paid ৳${analytics.disbursedTotal.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div class="progress-bar-wrap">
        <div style="font-size:10px;font-weight:800;color:#334155;white-space:nowrap;">Disbursement Progress: <span style="color:${theme.primary};">${paidPct}%</span></div>
        <div class="bar-track"><div class="bar-fill"></div></div>
        <div style="font-size:10px;font-family:ui-monospace,monospace;font-weight:800;color:#0f172a;white-space:nowrap;">Pending: ৳${pendingTotal.toLocaleString()}</div>
      </div>

      <div class="foot">
        <div class="sig">
          <div style="height:34px;"></div>
          <div class="sig-line">Accounts Officer</div>
          <div class="sig-role">Prepared &amp; Verified</div>
        </div>
        <div class="stamp-box">Official<br/>Campus Seal</div>
        <div class="sig">
          ${sigImg}
          <div class="sig-line">${esc(printBranding.principalName)}</div>
          <div class="sig-role">${esc(printBranding.principalTitle)}</div>
        </div>
      </div>
    </div>

    <div class="bottom-bar">
      <span>${esc(schoolSettings.schoolName.toUpperCase())} • CONFIDENTIAL PAYROLL REGISTER</span>
      <span>${esc(selectedMonth.toUpperCase())} • VERIFIED ACCOUNTS RECORD</span>
    </div>
  </div>
  <script>window.onload = function () { setTimeout(function () { window.print(); }, 250); };</script>
</body></html>`);
    win.document.close();
  };

  const deptColors = ['bg-emerald-400', 'bg-sky-400', 'bg-violet-400', 'bg-amber-400', 'bg-cyan-400'];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* HEADER & EXPORT ACTIONS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">
              Payroll Analytics & Disbursement Report
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Department-wise salary distribution, Bank/MFS CSV sheet & printable register
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <GlassSelect
            value={monthPart}
            onChange={(val) => onChangeMonth(`${val} ${yearPart}`)}
            options={PAYROLL_MONTHS.map((m) => ({ value: m, label: `${m} ${yearPart}` }))}
            className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold min-w-[140px]"
            ariaLabel="Select report month"
          />

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Bank / MFS CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrintRegister}
            className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Register (PDF)</span>
          </button>
        </div>
      </div>

      {/* KPI OVERVIEW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="glass-panel rounded-3xl p-5">
          <span className="text-[11px] font-bold text-[var(--text-muted)]">Gross Earnings</span>
          <p className="text-xl font-black font-mono text-[var(--text-main)] mt-1">
            ৳{analytics.grossTotal.toLocaleString()}
          </p>
          <span className="text-[10px] text-amber-400 font-semibold">
            Incl. ৳{analytics.bonusTotal.toLocaleString()} bonus
          </span>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <span className="text-[11px] font-bold text-rose-400">Total Deductions</span>
          <p className="text-xl font-black font-mono text-rose-400 mt-1">
            -৳{analytics.deductionsTotal.toLocaleString()}
          </p>
          <span className="text-[10px] text-[var(--text-muted)]">PF, Absent & Advances</span>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <span className="text-[11px] font-bold text-emerald-400">Net Disbursed</span>
          <p className="text-xl font-black font-mono text-emerald-400 mt-1">
            ৳{analytics.disbursedTotal.toLocaleString()}
          </p>
          <span className="text-[10px] text-[var(--text-muted)]">Paid in {selectedMonth}</span>
        </div>

        <div className="glass-panel rounded-3xl p-5">
          <span className="text-[11px] font-bold text-amber-400">Remaining Payable</span>
          <p className="text-xl font-black font-mono text-amber-400 mt-1">
            ৳{analytics.pendingTotal.toLocaleString()}
          </p>
          <span className="text-[10px] text-[var(--text-muted)]">Pending clearance</span>
        </div>
      </div>

      {/* DEPARTMENT & PAYOUT MODE BREAKDOWN */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Department Breakdown (7 cols) */}
        <div className="xl:col-span-7 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <Building2 className="w-4 h-4 text-sky-400" />
            <h4 className="text-sm font-black text-[var(--text-main)]">Department-wise Salary Cost</h4>
          </div>

          <div className="space-y-4">
            {analytics.departments.map((dept, i) => {
              const pct =
                analytics.netTotal > 0 ? Math.round((dept.total / analytics.netTotal) * 100) : 0;
              return (
                <div key={dept.name} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-main)]">
                      {dept.name}{' '}
                      <span className="text-[10.5px] font-normal text-[var(--text-muted)]">
                        ({dept.count} staff)
                      </span>
                    </span>
                    <span className="font-mono font-black text-emerald-400">
                      ৳{dept.total.toLocaleString()}{' '}
                      <span className="text-[10px] text-[var(--text-muted)] font-normal">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${deptColors[i % deptColors.length]} transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Payout Channels Breakdown (5 cols) */}
        <div className="xl:col-span-5 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <Wallet className="w-4 h-4 text-emerald-400" />
            <h4 className="text-sm font-black text-[var(--text-main)]">Payout Channels ({selectedMonth})</h4>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            {analytics.modes.map((m) => {
              const accent =
                m.name === 'bKash'
                  ? 'border-pink-500/30 text-pink-400 bg-pink-500/5'
                  : m.name === 'Nagad'
                  ? 'border-orange-500/30 text-orange-400 bg-orange-500/5'
                  : m.name === 'Bank'
                  ? 'border-sky-500/30 text-sky-400 bg-sky-500/5'
                  : 'border-emerald-500/30 text-emerald-400 bg-emerald-500/5';
              return (
                <div key={m.name} className={`p-4 rounded-2xl border space-y-1 ${accent}`}>
                  <div className="flex items-center justify-between text-xs font-black">
                    <span>{m.name}</span>
                    <span className="text-[10px] font-mono opacity-80">{m.count}</span>
                  </div>
                  <p className="text-base font-black font-mono text-[var(--text-main)]">
                    ৳{m.total.toLocaleString()}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
