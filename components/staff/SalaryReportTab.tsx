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
import { loadAdminConfig } from '@/components/settings/admin-store';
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
    const win = window.open('', '_blank', 'width=980,height=900');
    if (!win) {
      window.print();
      return;
    }

    const tableRows = analytics.items
      .map(
        ({ staff, record, deduct, net }) => `
      <tr>
        <td>${staff.employeeId}</td>
        <td><strong>${staff.name}</strong><div style="font-size:10px;color:#64748b;">${staff.designation}</div></td>
        <td>${staff.department}</td>
        <td>${record.paymentMode}<div style="font-size:10px;color:#64748b;">${staff.accountNumber || 'Counter'}</div></td>
        <td style="text-align:right;font-family:monospace;">৳${staff.basicSalary.toLocaleString()}</td>
        <td style="text-align:right;font-family:monospace;color:#047857;">+৳${(staff.allowances + record.bonus).toLocaleString()}</td>
        <td style="text-align:right;font-family:monospace;color:#be123c;">-৳${deduct.toLocaleString()}</td>
        <td style="text-align:right;font-family:monospace;font-weight:800;">৳${net.toLocaleString()}</td>
        <td>${record.status}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Monthly Salary Register — ${selectedMonth}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:28px; }
  .head { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #087e83; padding-bottom:14px; margin-bottom:18px; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; }
  th, td { border:1px solid #cbd5e1; padding:8px 10px; text-align:left; }
  th { background:#f1f5f9; font-weight:800; }
  .tot { background:#ecfdf5; font-weight:900; }
  .foot { display:flex; justify-content:space-between; margin-top:46px; }
  .sig { text-align:center; min-width:190px; border-top:1px solid #334155; padding-top:6px; font-size:11.5px; }
</style></head><body>
  <div class="head">
    <div><h1 style="margin:0;font-size:20px;">${schoolSettings.schoolName}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">${schoolSettings.address} • EIIN: ${schoolSettings.eiin || '134521'}</p></div>
    <div style="text-align:right;"><div style="font-size:11px;font-weight:800;color:#087e83;text-transform:uppercase;">Monthly Payroll Register</div><div style="font-size:14px;font-weight:900;">${selectedMonth}</div></div>
  </div>
  <table>
    <thead><tr><th>Emp ID</th><th>Staff Member</th><th>Dept</th><th>Payout Mode</th><th>Basic</th><th>Allow+Bonus</th><th>Deductions</th><th>Net Payable</th><th>Status</th></tr></thead>
    <tbody>
      ${tableRows}
      <tr class="tot">
        <td colspan="4">TOTAL (${analytics.items.length} Staff)</td>
        <td colspan="3" style="text-align:right;">Gross ৳${analytics.grossTotal.toLocaleString()} − Deduct ৳${analytics.deductionsTotal.toLocaleString()}</td>
        <td style="text-align:right;font-family:monospace;">৳${analytics.netTotal.toLocaleString()}</td>
        <td>Paid ৳${analytics.disbursedTotal.toLocaleString()}</td>
      </tr>
    </tbody>
  </table>
  <div class="foot">
    <div class="sig"><strong>Accounts Officer</strong><br /><span style="font-size:10px;color:#64748b;">Prepared & Verified</span></div>
    <div class="sig"><strong>${printBranding.principalName}</strong><br /><span style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</span></div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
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
