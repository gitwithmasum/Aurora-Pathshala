'use client';

import React, { useMemo, useState } from 'react';
import {
  CreditCard,
  CheckCircle2,
  Clock,
  Receipt,
  Search,
  Send,
} from 'lucide-react';
import { StaffMember } from '@/types';
import {
  MonthlyPayrollRecord,
  PAYROLL_MONTHS,
  PayrollLedgerMap,
  PayrollMode,
  PaymentStatus,
  computeNetPayable,
  getPayrollRecordForStaff,
} from './staff-store';

interface SalaryPayrollTabProps {
  staffMembers: StaffMember[];
  payrollLedger: PayrollLedgerMap;
  selectedMonth: string;
  onChangeMonth: (month: string) => void;
  onUpdateRecord: (staffId: string, patch: Partial<MonthlyPayrollRecord>) => void;
  onDisburseAllPending: () => void;
  onOpenPayslip: (staff: StaffMember) => void;
}

export const SalaryPayrollTab: React.FC<SalaryPayrollTabProps> = ({
  staffMembers,
  payrollLedger,
  selectedMonth,
  onChangeMonth,
  onUpdateRecord,
  onDisburseAllPending,
  onOpenPayslip,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | PaymentStatus>('All');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const yearPart = selectedMonth.split(' ')[1] || String(new Date().getFullYear());
  const monthPart = selectedMonth.split(' ')[0] || 'April';

  const rows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffMembers
      .map((staff) => {
        const record = getPayrollRecordForStaff(payrollLedger, selectedMonth, staff);
        const net = computeNetPayable(staff, record);
        return { staff, record, net };
      })
      .filter(({ staff, record }) => {
        const statusOk = statusFilter === 'All' || record.status === statusFilter;
        const textOk =
          !q ||
          staff.name.toLowerCase().includes(q) ||
          staff.employeeId.toLowerCase().includes(q) ||
          staff.department.toLowerCase().includes(q);
        return statusOk && textOk;
      });
  }, [staffMembers, payrollLedger, selectedMonth, searchQuery, statusFilter]);

  const summary = useMemo(() => {
    let totalNet = 0;
    let paidAmount = 0;
    let pendingCount = 0;
    let paidCount = 0;
    staffMembers.forEach((st) => {
      const rec = getPayrollRecordForStaff(payrollLedger, selectedMonth, st);
      const net = computeNetPayable(st, rec);
      totalNet += net;
      if (rec.status === 'Paid') {
        paidAmount += net;
        paidCount += 1;
      } else {
        pendingCount += 1;
      }
    });
    return { totalNet, paidAmount, pendingAmount: totalNet - paidAmount, paidCount, pendingCount };
  }, [staffMembers, payrollLedger, selectedMonth]);

  const handleBulkDisburse = () => {
    onDisburseAllPending();
    setToastMsg(`Disbursed pending salaries for ${selectedMonth}!`);
    setTimeout(() => setToastMsg(null), 2800);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* TOP SUMMARY & MONTH CONTROLS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                Monthly Payroll Desk — <span className="text-emerald-400">{selectedMonth}</span>
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Adjust Eid/festival bonus, absent deductions or advances inline, then mark Paid
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={monthPart}
              onChange={(e) => onChangeMonth(`${e.target.value} ${yearPart}`)}
              className="px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-bold focus:outline-none"
            >
              {PAYROLL_MONTHS.map((m) => (
                <option key={m} value={m}>
                  {m} {yearPart}
                </option>
              ))}
            </select>

            <button
              type="button"
              disabled={summary.pendingCount === 0}
              onClick={handleBulkDisburse}
              className="px-4 py-2 rounded-full bg-emerald-500 hover:bg-emerald-400 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Disburse All Pending ({summary.pendingCount})</span>
            </button>
          </div>
        </div>

        {/* Clean 4-Card Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <span className="text-[10.5px] text-[var(--text-muted)] font-semibold block">Total Monthly Payroll</span>
            <p className="text-lg font-black font-mono text-[var(--text-main)] mt-1">
              ৳{summary.totalNet.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5">
            <span className="text-[10.5px] text-emerald-400 font-semibold block">
              Disbursed ({summary.paidCount} Staff)
            </span>
            <p className="text-lg font-black font-mono text-emerald-400 mt-1">
              ৳{summary.paidAmount.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/5">
            <span className="text-[10.5px] text-amber-400 font-semibold block">
              Pending ({summary.pendingCount} Staff)
            </span>
            <p className="text-lg font-black font-mono text-amber-400 mt-1">
              ৳{summary.pendingAmount.toLocaleString()}
            </p>
          </div>
          <div className="p-4 rounded-2xl border border-cyan-500/25 bg-cyan-500/5 flex flex-col justify-center">
            <span className="text-[10.5px] text-cyan-400 font-semibold block">Disbursement Progress</span>
            <div className="flex items-center gap-2.5 mt-1.5">
              <div className="flex-1 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-400 to-cyan-400 transition-all duration-500"
                  style={{
                    width: `${
                      staffMembers.length > 0
                        ? Math.round((summary.paidCount / staffMembers.length) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
              <span className="text-xs font-mono font-black text-cyan-400">
                {staffMembers.length > 0
                  ? Math.round((summary.paidCount / staffMembers.length) * 100)
                  : 0}
                %
              </span>
            </div>
          </div>
        </div>

        {toastMsg && (
          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{toastMsg}</span>
          </p>
        )}
      </div>

      {/* PAYROLL TABLE */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(['All', 'Paid', 'Pending', 'Partial'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                  statusFilter === st
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          <div className="relative sm:w-60">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter staff payroll..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        <div className="overflow-x-auto max-h-[500px] overflow-y-auto ios-scroll">
          <table className="w-full text-left text-xs min-w-[920px]">
            <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] font-bold">
                <th className="py-3 px-3">Staff Member</th>
                <th className="py-3 px-3">Basic + Allow (৳)</th>
                <th className="py-3 px-3 text-amber-400">Bonus (৳)</th>
                <th className="py-3 px-3 text-rose-400">PF + Extra Deduct (৳)</th>
                <th className="py-3 px-3 text-emerald-400">Net Payable (৳)</th>
                <th className="py-3 px-3">Mode</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {rows.map(({ staff, record, net }) => (
                <tr key={staff.id} className="hover:bg-black/5 dark:hover:bg-white/[0.03] transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={staff.avatarUrl}
                        alt={staff.name}
                        className="w-9 h-9 rounded-full object-cover ring-1 ring-emerald-400/30 flex-shrink-0"
                      />
                      <div>
                        <p className="font-bold text-[var(--text-main)]">{staff.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)] font-mono">
                          {staff.employeeId} • {staff.department}
                        </p>
                      </div>
                    </div>
                  </td>

                  <td className="py-3.5 px-3 font-mono">
                    <span className="font-bold text-[var(--text-main)]">
                      ৳{staff.basicSalary.toLocaleString()}
                    </span>
                    <span className="text-[10px] text-emerald-400 block">
                      +৳{staff.allowances.toLocaleString()}
                    </span>
                  </td>

                  {/* Inline Bonus Input */}
                  <td className="py-3.5 px-3">
                    <input
                      type="number"
                      min={0}
                      step={500}
                      value={record.bonus}
                      onChange={(e) =>
                        onUpdateRecord(staff.id, {
                          bonus: Math.max(0, parseInt(e.target.value, 10) || 0),
                        })
                      }
                      className="w-24 px-2.5 py-1 rounded-xl border border-amber-500/30 bg-amber-500/5 text-amber-400 font-mono font-bold text-xs focus:outline-none focus:ring-1 focus:ring-amber-400"
                    />
                  </td>

                  {/* Base Deduction + Inline Extra Deduction */}
                  <td className="py-3.5 px-3">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono text-rose-400">
                        -{staff.deductions.toLocaleString()} +
                      </span>
                      <input
                        type="number"
                        min={0}
                        step={100}
                        value={record.extraDeduction}
                        onChange={(e) =>
                          onUpdateRecord(staff.id, {
                            extraDeduction: Math.max(0, parseInt(e.target.value, 10) || 0),
                          })
                        }
                        className="w-20 px-2 py-1 rounded-xl border border-rose-500/30 bg-rose-500/5 text-rose-400 font-mono font-bold text-xs focus:outline-none focus:ring-1 focus:ring-rose-400"
                        title="Absent deduction or salary advance"
                      />
                    </div>
                  </td>

                  <td className="py-3.5 px-3 font-mono font-black text-sm text-emerald-400">
                    ৳{net.toLocaleString()}
                  </td>

                  <td className="py-3.5 px-3">
                    <select
                      value={record.paymentMode}
                      onChange={(e) =>
                        onUpdateRecord(staff.id, { paymentMode: e.target.value as PayrollMode })
                      }
                      className="px-2.5 py-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-[11px] font-bold focus:outline-none"
                    >
                      <option value="Bank">Bank</option>
                      <option value="bKash">bKash</option>
                      <option value="Nagad">Nagad</option>
                      <option value="Cash">Cash</option>
                    </select>
                  </td>

                  <td className="py-3.5 px-3">
                    <button
                      type="button"
                      onClick={() => {
                        const nextStatus: PaymentStatus =
                          record.status === 'Paid' ? 'Pending' : 'Paid';
                        onUpdateRecord(staff.id, {
                          status: nextStatus,
                          paidDate:
                            nextStatus === 'Paid' ? new Date().toISOString().slice(0, 10) : undefined,
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10.5px] font-bold border transition-all ${
                        record.status === 'Paid'
                          ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                          : 'bg-amber-500/15 border-amber-500/35 text-amber-400 hover:bg-emerald-500/15 hover:text-emerald-400'
                      }`}
                      title="Click to toggle Paid / Pending"
                    >
                      {record.status === 'Paid' ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Clock className="w-3 h-3" />
                      )}
                      <span>{record.status}</span>
                    </button>
                  </td>

                  <td className="py-3.5 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenPayslip(staff)}
                      className="px-3 py-1.5 rounded-full bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white font-bold text-[11px] inline-flex items-center gap-1 transition-all"
                    >
                      <Receipt className="w-3 h-3" />
                      <span>Payslip</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
