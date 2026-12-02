'use client';

import React, { useMemo, useState } from 'react';
import {
  MessageSquare,
  Search,
  Printer,
  Zap,
  CheckCircle2,
  AlertCircle,
  Clock,
  Send,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  ReminderHistoryEntry,
  buildFeeReminderMessage,
  formatBDPhoneForWhatsApp,
} from '@/components/fees/fees-store';

interface Props {
  reminderHistory: Record<string, ReminderHistoryEntry>;
  onRecordReminder: (studentId: string) => void;
  onOpenCollect: (student: Student) => void;
  onOpenChallan: (students: Student[]) => void;
}

export const DefaultersTab: React.FC<Props> = ({
  reminderHistory,
  onRecordReminder,
  onOpenCollect,
  onOpenChallan,
}) => {
  const { students, schoolSettings } = useAcademic();

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All Classes');
  const [severityFilter, setSeverityFilter] = useState('All Severities');

  const allDefaulters = useMemo(
    () =>
      students
        .filter((s) => s.fees.balance > 0)
        .sort((a, b) => b.fees.balance - a.fees.balance),
    [students]
  );

  const classOptions = useMemo(() => {
    const unique = Array.from(new Set(allDefaulters.map((s) => `Class ${s.class}`))).sort();
    return ['All Classes', ...unique];
  }, [allDefaulters]);

  const filteredDefaulters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allDefaulters.filter((s) => {
      if (classFilter !== 'All Classes' && `Class ${s.class}` !== classFilter) return false;
      if (severityFilter === 'Critical (> ৳3,000)' && s.fees.balance <= 3000) return false;
      if (severityFilter === 'Moderate (≤ ৳3,000)' && s.fees.balance > 3000) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.contact.toLowerCase().includes(q)
      );
    });
  }, [allDefaulters, classFilter, severityFilter, searchQuery]);

  const totalOutstanding = filteredDefaulters.reduce((sum, s) => sum + s.fees.balance, 0);
  const remindedCount = filteredDefaulters.filter((s) => Boolean(reminderHistory[s.id])).length;

  const handleSendWhatsApp = (student: Student) => {
    const phone = formatBDPhoneForWhatsApp(student.contact);
    const msg = buildFeeReminderMessage({
      studentName: student.name,
      admissionNo: student.admissionNo,
      classLabel: `Class ${student.class} (${student.section})`,
      dueAmount: student.fees.balance,
      schoolName: schoolSettings.schoolName,
    });
    onRecordReminder(student.id);
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Summary & Bulk Actions Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h3 className="font-black text-base text-[var(--text-main)] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-500" />
            <span>Defaulters &amp; WhatsApp Reminder Hub</span>
          </h3>
          <p className="text-xs text-[var(--text-muted)]">
            {filteredDefaulters.length} students with pending balances • Reminded: {remindedCount}/
            {filteredDefaulters.length} • Synced with Admin WhatsApp template &amp; MFS channels
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="px-4 py-2 rounded-full text-xs font-extrabold bg-rose-500/15 text-rose-500 border border-rose-500/25">
            Outstanding: ৳{totalOutstanding.toLocaleString()}
          </div>
          <button
            type="button"
            disabled={filteredDefaulters.length === 0}
            onClick={() => onOpenChallan(filteredDefaulters)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-extrabold bg-gradient-to-r from-rose-600 to-orange-500 text-white shadow-lg shadow-rose-500/25 hover:brightness-110 disabled:opacity-40 transition-all"
          >
            <Printer className="w-4 h-4" />
            <span>Bulk Due Notices PDF ({filteredDefaulters.length})</span>
          </button>
        </div>
      </div>

      {/* Filters & Defaulters List */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, ID, or phone..."
              className="w-full pl-9 pr-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-xs text-[var(--text-main)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)]"
            />
          </div>

          <GlassSelect
            value={classFilter}
            onChange={setClassFilter}
            options={classOptions}
            ariaLabel="Filter defaulters by class"
          />

          <GlassSelect
            value={severityFilter}
            onChange={setSeverityFilter}
            options={['All Severities', 'Critical (> ৳3,000)', 'Moderate (≤ ৳3,000)']}
            ariaLabel="Filter defaulters by due severity"
          />
        </div>

        {filteredDefaulters.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <p className="text-sm font-bold text-[var(--text-main)]">All Clear! No pending dues found.</p>
            <p className="text-xs text-[var(--text-muted)]">
              Every matching student has settled their current session balance.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto ios-scroll">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">Class &amp; Contact</th>
                  <th className="py-3 px-3">Paid Progress</th>
                  <th className="py-3 px-3 text-right">Due Amount</th>
                  <th className="py-3 px-3">Reminder Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {filteredDefaulters.map((s) => {
                  const pct =
                    s.fees.totalFee > 0
                      ? Math.min(100, Math.round((s.fees.paidAmount / s.fees.totalFee) * 100))
                      : 0;
                  const isCritical = s.fees.balance > 3000;
                  const reminder = reminderHistory[s.id];

                  return (
                    <tr
                      key={s.id}
                      className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-3">
                        <p className="font-extrabold text-[var(--text-main)]">{s.name}</p>
                        <p className="text-[10px] font-mono text-[var(--primary)]">
                          {s.admissionNo} • Roll {s.roll}
                        </p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-[var(--text-main)]">
                          Class {s.class} ({s.section})
                        </p>
                        <p className="text-[10px] font-mono text-[var(--text-muted)]">{s.contact}</p>
                      </td>
                      <td className="py-3.5 px-3 min-w-[165px]">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                            ৳{s.fees.paidAmount.toLocaleString()}
                          </span>
                          <span className="text-[var(--text-muted)] font-mono">
                            of ৳{s.fees.totalFee.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isCritical
                                ? 'bg-gradient-to-r from-rose-500 to-orange-400'
                                : 'bg-gradient-to-r from-amber-500 to-emerald-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <span className="font-mono font-black text-sm text-rose-500 block">
                          ৳{s.fees.balance.toLocaleString()}
                        </span>
                        <span
                          className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold border ${
                            isCritical
                              ? 'bg-rose-500/15 text-rose-500 border-rose-500/30'
                              : 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30'
                          }`}
                        >
                          {isCritical ? 'Critical' : 'Moderate'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        {reminder ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-600 dark:text-emerald-400 text-[10px] font-bold">
                            <Clock className="w-3 h-3" />
                            <span>
                              Sent ({reminder.count}×) • {reminder.lastSentAt}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--text-muted)]">Not reminded yet</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSendWhatsApp(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 hover:bg-emerald-500/25 transition-all"
                            title="Open WhatsApp with pre-filled fee reminder"
                          >
                            <Send className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenChallan([s])}
                            className="p-1.5 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 border border-orange-500/30 hover:bg-orange-500/25 transition-all"
                            title="Print Fee Due Notice / Challan PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCollect(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-extrabold bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white shadow-sm hover:brightness-110 transition-all"
                            title="Collect payment right now"
                          >
                            <Zap className="w-3 h-3 fill-white" />
                            <span>Collect</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
