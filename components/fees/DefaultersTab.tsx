'use client';

import React, { useMemo, useState } from 'react';
import {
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

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

type SeverityPill = 'All' | 'Critical' | 'Moderate' | 'Unreminded';

export const DefaultersTab: React.FC<Props> = ({
  reminderHistory,
  onRecordReminder,
  onOpenCollect,
  onOpenChallan,
}) => {
  const { students, schoolSettings } = useAcademic();

  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState('All Classes');
  const [severityPill, setSeverityPill] = useState<SeverityPill>('All');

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
      if (severityPill === 'Critical' && s.fees.balance <= 3000) return false;
      if (severityPill === 'Moderate' && s.fees.balance > 3000) return false;
      if (severityPill === 'Unreminded' && Boolean(reminderHistory[s.id])) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.contact.toLowerCase().includes(q)
      );
    });
  }, [allDefaulters, classFilter, severityPill, reminderHistory, searchQuery]);

  const totalOutstanding = filteredDefaulters.reduce((sum, s) => sum + s.fees.balance, 0);
  const remindedCount = filteredDefaulters.filter((s) => Boolean(reminderHistory[s.id])).length;
  const criticalCount = allDefaulters.filter((s) => s.fees.balance > 3000).length;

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
    <div className="space-y-6 animate-fade-in">
      {/* iOS Summary & Bulk Notice Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-400 flex items-center justify-center flex-shrink-0">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
              Defaulters &amp; WhatsApp Reminder Hub
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              {filteredDefaulters.length} students with pending dues • Reminded: {remindedCount}/
              {filteredDefaulters.length} • Synced with Admin WhatsApp template &amp; MFS channels
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-2 rounded-full text-xs font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-400/30">
            Due: ৳{totalOutstanding.toLocaleString()}
          </span>
          <button
            type="button"
            disabled={filteredDefaulters.length === 0}
            onClick={() => onOpenChallan(filteredDefaulters)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-rose-500/15 border border-rose-400/35 text-rose-400 hover:bg-rose-500 hover:text-white disabled:opacity-40 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Bulk Due Notices PDF ({filteredDefaulters.length})</span>
          </button>
        </div>
      </div>

      {/* Airy iOS Filter & Search Capsule Bar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          {/* Severity Quick Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto ios-scroll pb-0.5">
            {(
              [
                { id: 'All' as const, label: `All Dues (${allDefaulters.length})` },
                { id: 'Critical' as const, label: `Critical (${criticalCount})` },
                { id: 'Moderate' as const, label: 'Moderate' },
                { id: 'Unreminded' as const, label: 'Not Reminded' },
              ] as const
            ).map((pill) => {
              const active = severityPill === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setSeverityPill(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[190px] sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, ID, phone..."
                className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div className="min-w-[140px]">
              <GlassSelect
                value={classFilter}
                onChange={setClassFilter}
                options={classOptions}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter defaulters by class"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Defaulters Table */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        {filteredDefaulters.length === 0 ? (
          <div className="py-12 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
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
              <tbody className="divide-y divide-[var(--border-subtle)]/70">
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
                        <p className="text-[10.5px] font-mono text-[var(--primary)]">
                          {s.admissionNo} • Roll {s.roll}
                        </p>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-[var(--text-main)]">
                          Class {s.class} ({s.section})
                        </p>
                        <p className="text-[10.5px] font-mono text-[var(--text-muted)]">{s.contact}</p>
                      </td>
                      <td className="py-3.5 px-3 min-w-[165px]">
                        <div className="flex items-center justify-between text-[10px] mb-1.5">
                          <span className="text-emerald-400 font-bold font-mono">
                            ৳{s.fees.paidAmount.toLocaleString()}
                          </span>
                          <span className="text-[var(--text-muted)] font-mono">
                            of ৳{s.fees.totalFee.toLocaleString()} ({pct}%)
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isCritical
                                ? 'bg-gradient-to-r from-rose-400 to-amber-400'
                                : 'bg-gradient-to-r from-amber-400 to-emerald-400'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <span className="font-mono font-black text-sm text-rose-400 block">
                          ৳{s.fees.balance.toLocaleString()}
                        </span>
                        <span
                          className={`inline-block mt-0.5 px-2.5 py-0.5 rounded-full text-[9.5px] font-bold border ${
                            isCritical
                              ? 'bg-rose-500/15 text-rose-400 border-rose-400/30'
                              : 'bg-amber-500/15 text-amber-400 border-amber-400/30'
                          }`}
                        >
                          {isCritical ? 'Critical' : 'Moderate'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        {reminder ? (
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 text-[10px] font-bold">
                            <Clock className="w-3 h-3" />
                            <span>
                              Sent ({reminder.count}×) • {reminder.lastSentAt}
                            </span>
                          </div>
                        ) : (
                          <span className="text-[11px] text-[var(--text-muted)]">Not reminded</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSendWhatsApp(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                            title="Open WhatsApp with pre-filled fee reminder"
                          >
                            <Send className="w-3 h-3" />
                            <span>WhatsApp</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenChallan([s])}
                            className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-amber-500/15 text-amber-400 border border-amber-400/35 hover:bg-amber-500 hover:text-white transition-all"
                            title="Print Fee Due Notice / Challan PDF"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenCollect(s)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-sm transition-all"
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
