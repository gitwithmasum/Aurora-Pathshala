'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Wallet,
  Receipt,
  CreditCard,
  TrendingDown,
  FileSpreadsheet,
  Users,
  UserPlus,
  MessageSquare,
  Bell,
  Plus,
  Trash2,
  Printer,
  ClipboardList,
  CalendarClock,
  Send,
  Check,
} from 'lucide-react';
import { Student } from '@/types';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { loadFinanceTransactions } from '@/components/finance/finance-store';
import {
  computeNetPayable,
  getPayrollRecordForStaff,
  loadPayrollLedger,
  loadStaffList,
  PAYROLL_MONTHS,
} from '@/components/staff/staff-store';
import { loadStudentsMeta } from '@/components/students/students-store';
import {
  FacultyLeaveRequest,
  FacultyLeaveType,
  loadAcademicsBundle,
  saveAcademicsBundle,
} from '@/components/academics/academics-store';
import { flushPendingCloudSnapshots, onCloudModuleSync } from '@/lib/supabase/cloud-sync';

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const FIELD_CLS =
  'w-full px-3.5 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

/**
 * Accountant-Only Aurora Annex Pulse Strip (100% authorized Finance & Payroll metrics + quick dock)
 */
export const AccountantPulseStrip: React.FC<{
  students: Student[];
  onNavigate: (view: string) => void;
}> = ({ students, onNavigate }) => {
  const { feePct, totalDue, expenses, pendingPayrollCount } = useMemo(() => {
    let billed = 0;
    let paid = 0;
    let due = 0;
    for (const s of students) {
      if (s.status !== 'Active') continue;
      billed += s.fees.totalFee || 0;
      paid += s.fees.paidAmount || 0;
      due += s.fees.balance || 0;
    }
    const txs = loadFinanceTransactions();
    const exp = txs
      .filter((t) => t.type === 'expense' && t.status !== 'Rejected')
      .reduce((sum, t) => sum + (t.amount || 0), 0);

    const now = new Date();
    const mLabel = `${PAYROLL_MONTHS[now.getMonth()] || 'April'} ${now.getFullYear()}`;
    const staff = loadStaffList();
    const ledger = loadPayrollLedger();
    let pend = 0;
    for (const st of staff) {
      if (st.status === 'Resigned') continue;
      const rec = getPayrollRecordForStaff(ledger, mLabel, st);
      if (rec.status !== 'Paid' && computeNetPayable(st, rec) > 0) pend += 1;
    }

    return {
      feePct: billed > 0 ? Math.round((paid / billed) * 100) : 100,
      totalDue: due,
      expenses: exp,
      pendingPayrollCount: pend,
    };
  }, [students]);

  return (
    <div className="space-y-3 no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('fee-collection')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-emerald-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Fee Collection Rate</p>
          <p className="text-2xl font-black font-mono text-emerald-500 mt-1">{feePct}%</p>
          <p className="text-[10px] text-[var(--text-muted)]">Active session billed</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('whatsapp-reminder')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-rose-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Pending Fee Dues</p>
          <p className="text-2xl font-black font-mono text-rose-500 mt-1">
            ৳{totalDue.toLocaleString()}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Receivable balance</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('expenses')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-amber-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Expenses Recorded</p>
          <p className="text-2xl font-black font-mono text-amber-500 mt-1">
            ৳{expenses.toLocaleString()}
          </p>
          <p className="text-[10px] text-[var(--text-muted)]">Approved vouchers</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('salary-management')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-sky-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Pending Payroll</p>
          <p className="text-2xl font-black font-mono text-sky-500 mt-1">{pendingPayrollCount}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Staff awaiting payout</p>
        </button>
      </div>

      <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Accounts Quick Dock
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'Fee Desk', view: 'fee-collection', icon: Receipt },
            { label: 'Expenses', view: 'expenses', icon: TrendingDown },
            { label: 'Financial Reports', view: 'financial-reports', icon: FileSpreadsheet },
            { label: 'Salary Payroll', view: 'salary-management', icon: CreditCard },
            { label: 'Students', view: 'all-students', icon: Users },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.view}
                type="button"
                onClick={() => onNavigate(b.view)}
                className="px-3 py-1.5 rounded-full glass-pill font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/**
 * Front-Desk / Receptionist Aurora Annex Pulse Strip (ZERO Net Profit, Expenses, Payroll or Admin Settings!)
 */
export const FrontDeskPulseStrip: React.FC<{
  students: Student[];
  onNavigate: (view: string) => void;
}> = ({ students, onNavigate }) => {
  const { activeCount, dueCount, openEnquiries } = useMemo(() => {
    const active = students.filter((s) => s.status === 'Active');
    const meta = loadStudentsMeta();
    const open = (meta.enquiries || []).filter(
      (e) => e.status === 'New' || e.status === 'Follow-Up' || e.status === 'Interview'
    ).length;
    return {
      activeCount: active.length,
      dueCount: active.filter((s) => s.fees.balance > 0).length,
      openEnquiries: open,
    };
  }, [students]);

  return (
    <div className="space-y-3 no-print">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigate('all-students')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-sky-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Active Students</p>
          <p className="text-2xl font-black font-mono text-sky-500 mt-1">{activeCount}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Campus directory</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('admission-enquiry')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-violet-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Open Enquiries</p>
          <p className="text-2xl font-black font-mono text-violet-500 mt-1">{openEnquiries}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Admission CRM leads</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('whatsapp-reminder')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-rose-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Due Accounts</p>
          <p className="text-2xl font-black font-mono text-rose-500 mt-1">{dueCount}</p>
          <p className="text-[10px] text-[var(--text-muted)]">Students with fee balance</p>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('quick-fee-collect')}
          className="glass-panel rounded-2xl p-4 text-left hover:border-emerald-400 transition-all"
        >
          <p className="text-[11px] font-bold text-[var(--text-muted)]">Fee Counter</p>
          <p className="text-2xl font-black font-mono text-emerald-500 mt-1">Ready</p>
          <p className="text-[10px] text-[var(--text-muted)]">1-click receipt POS</p>
        </button>
      </div>

      <div className="glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Front Desk Quick Dock
        </span>
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { label: 'New Admission', view: 'new-admission', icon: UserPlus },
            { label: 'Enquiry CRM', view: 'admission-enquiry', icon: ClipboardList },
            { label: 'Fee Counter', view: 'fee-collection', icon: Receipt },
            { label: 'Due Reminders', view: 'whatsapp-reminder', icon: MessageSquare },
            { label: 'Notices', view: 'notices', icon: Bell },
          ].map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.view}
                type="button"
                onClick={() => onNavigate(b.view)}
                className="px-3 py-1.5 rounded-full glass-pill font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
              >
                <Icon className="w-3.5 h-3.5 text-[var(--primary)]" />
                <span>{b.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

interface CashbookEntry {
  id: string;
  date: string;
  channel: string;
  amount: number;
  refNo: string;
  note: string;
}

interface VisitorLogEntry {
  id: string;
  date: string;
  time: string;
  visitorName: string;
  phone: string;
  purpose: string;
  status: 'Checked In' | 'Completed';
}

/**
 * Role-Specific Office Operations Desk inside Aurora Annex:
 * - Accountant: Daily Cashbook & Counter Closing Register + Leave Request
 * - Front Desk: Visitor & Guardian Reception Logbook + Leave Request
 */
export const OfficeOperationsDeskPanel: React.FC<{
  mode: 'accountant' | 'receptionist';
  staffKey: string;
  staffName: string;
  staffEmail: string;
  schoolName: string;
}> = ({ mode, staffKey, staffName, staffEmail, schoolName }) => {
  const cashKey = `aurora-accountant-cashbook-v1::${staffKey}`;
  const visitorKey = `aurora-frontdesk-visitors-v1::${staffKey}`;

  // Accountant Cashbook state
  const [cashEntries, setCashEntries] = useState<CashbookEntry[]>([]);
  const [cashDate, setCashDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [cashChannel, setCashChannel] = useState('Cash Counter Closing');
  const [cashAmount, setCashAmount] = useState('');
  const [cashRef, setCashRef] = useState('');
  const [cashNote, setCashNote] = useState('');

  // Front Desk Visitor Log state
  const [visitors, setVisitors] = useState<VisitorLogEntry[]>([]);
  const [visName, setVisName] = useState('');
  const [visPhone, setVisPhone] = useState('');
  const [visPurpose, setVisPurpose] = useState('Admission Enquiry');

  // Shared Leave Application synced to Principal Approval Inbox
  const [allLeaves, setAllLeaves] = useState<FacultyLeaveRequest[]>([]);
  const [leaveType, setLeaveType] = useState<FacultyLeaveType>('Casual Leave');
  const [leaveFrom, setLeaveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveTo, setLeaveTo] = useState(() => new Date().toISOString().slice(0, 10));
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveToast, setLeaveToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      const cRaw = localStorage.getItem(cashKey);
      if (cRaw) {
        const parsed = JSON.parse(cRaw);
        if (Array.isArray(parsed)) setCashEntries(parsed);
      }
      const vRaw = localStorage.getItem(visitorKey);
      if (vRaw) {
        const parsed = JSON.parse(vRaw);
        if (Array.isArray(parsed)) setVisitors(parsed);
      }
    } catch {
      // ignore
    }
  }, [cashKey, visitorKey]);

  useEffect(() => {
    const syncLeaves = () => setAllLeaves(loadAcademicsBundle().facultyLeaves || []);
    syncLeaves();
    return onCloudModuleSync('academics', syncLeaves);
  }, []);

  const myLeaves = useMemo(() => {
    const em = (staffEmail || staffKey || '').trim().toLowerCase();
    const nm = (staffName || '').trim().toLowerCase();
    return allLeaves.filter((l) => {
      const le = (l.teacherEmail || '').trim().toLowerCase();
      const ln = (l.teacherName || '').trim().toLowerCase();
      return (em && le && em === le) || Boolean(nm && ln && nm === ln);
    });
  }, [allLeaves, staffEmail, staffKey, staffName]);

  const saveCash = (next: CashbookEntry[]) => {
    setCashEntries(next);
    try {
      localStorage.setItem(cashKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const saveVisitors = (next: VisitorLogEntry[]) => {
    setVisitors(next);
    try {
      localStorage.setItem(visitorKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddCash = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Math.max(0, Number(cashAmount) || 0);
    if (!amt) return;
    const item: CashbookEntry = {
      id: `cb-${Date.now()}`,
      date: cashDate,
      channel: cashChannel,
      amount: amt,
      refNo: cashRef.trim() || `CLS-${Date.now().toString().slice(-4)}`,
      note: cashNote.trim(),
    };
    saveCash([item, ...cashEntries]);
    setCashAmount('');
    setCashRef('');
    setCashNote('');
  };

  const handleAddVisitor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!visName.trim()) return;
    const now = new Date();
    const item: VisitorLogEntry = {
      id: `vis-${Date.now()}`,
      date: now.toISOString().slice(0, 10),
      time: now.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
      visitorName: visName.trim(),
      phone: visPhone.trim() || '—',
      purpose: visPurpose,
      status: 'Checked In',
    };
    saveVisitors([item, ...visitors]);
    setVisName('');
    setVisPhone('');
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) return;
    const req: FacultyLeaveRequest = {
      id: `flv-${Date.now()}`,
      teacherName: staffName.trim() || (mode === 'accountant' ? 'Accountant' : 'Front Desk'),
      teacherEmail: (staffEmail || staffKey || '').trim(),
      leaveType,
      fromDate: leaveFrom,
      toDate: leaveTo >= leaveFrom ? leaveTo : leaveFrom,
      reason: leaveReason.trim(),
      status: 'Pending',
      submittedAt: new Date().toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };
    const next = [req, ...allLeaves];
    setAllLeaves(next);
    const b = loadAcademicsBundle();
    saveAcademicsBundle({ ...b, facultyLeaves: next });
    void flushPendingCloudSnapshots();
    setLeaveReason('');
    setLeaveToast('Leave request sent live to Principal Approval Inbox!');
    window.setTimeout(() => setLeaveToast(null), 3000);
  };

  const handlePrintLog = () => {
    if (typeof window === 'undefined') return;
    const isAcc = mode === 'accountant';
    const rowsHtml = isAcc
      ? cashEntries.length === 0
        ? `<tr><td colspan="5" style="padding:16px;text-align:center;color:#64748b;">No cashbook entries yet.</td></tr>`
        : cashEntries
            .map(
              (r, i) => `<tr style="background:${i % 2 === 1 ? '#f8fafc' : '#fff'};border-top:1px solid #e2e8f0;">
                <td style="padding:8px 10px;font-family:monospace;">${escHtml(r.date)}</td>
                <td style="padding:8px 10px;font-weight:700;">${escHtml(r.channel)}</td>
                <td style="padding:8px 10px;font-family:monospace;">${escHtml(r.refNo)}</td>
                <td style="padding:8px 10px;">${escHtml(r.note || '—')}</td>
                <td style="padding:8px 10px;text-align:right;font-family:monospace;font-weight:900;">৳${r.amount.toLocaleString()}</td>
              </tr>`
            )
            .join('')
      : visitors.length === 0
      ? `<tr><td colspan="5" style="padding:16px;text-align:center;color:#64748b;">No visitors logged yet.</td></tr>`
      : visitors
          .map(
            (v, i) => `<tr style="background:${i % 2 === 1 ? '#f8fafc' : '#fff'};border-top:1px solid #e2e8f0;">
              <td style="padding:8px 10px;font-family:monospace;">${escHtml(v.date)} ${escHtml(v.time)}</td>
              <td style="padding:8px 10px;font-weight:700;">${escHtml(v.visitorName)}</td>
              <td style="padding:8px 10px;font-family:monospace;">${escHtml(v.phone)}</td>
              <td style="padding:8px 10px;">${escHtml(v.purpose)}</td>
              <td style="padding:8px 10px;font-weight:700;">${escHtml(v.status)}</td>
            </tr>`
          )
          .join('');

    const headCols = isAcc
      ? '<th style="padding:8px 10px;text-align:left;">Date</th><th style="padding:8px 10px;text-align:left;">Channel</th><th style="padding:8px 10px;text-align:left;">Ref</th><th style="padding:8px 10px;text-align:left;">Note</th><th style="padding:8px 10px;text-align:right;">Amount</th>'
      : '<th style="padding:8px 10px;text-align:left;">Date &amp; Time</th><th style="padding:8px 10px;text-align:left;">Visitor / Guardian</th><th style="padding:8px 10px;text-align:left;">Phone</th><th style="padding:8px 10px;text-align:left;">Purpose</th><th style="padding:8px 10px;text-align:left;">Status</th>';

    const html = `<!doctype html><html><head><meta charset="utf-8" /><title>${escHtml(schoolName)} — ${
      isAcc ? 'Daily Cashbook' : 'Visitor Register'
    }</title><style>@page { size: A4 portrait; margin: 0; } * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; } body { margin: 0; padding: 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }</style></head><body><div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;"><div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;"><h1 style="margin:0;font-size:19px;font-weight:900;text-transform:uppercase;">${escHtml(
      schoolName
    )}</h1><p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">${
      isAcc ? 'Daily Cashbook & Counter Closing Register' : 'Front Desk Visitor & Guardian Register'
    } • ${escHtml(staffName)}</p></div><div style="padding:18px 22px;"><table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid #cbd5e1;"><thead><tr style="background:#063D3A;color:#fff;">${headCols}</tr></thead><tbody>${rowsHtml}</tbody></table></div></div><script>window.onload=function(){setTimeout(function(){window.print();},250);};</script></body></html>`;
    const popup = window.open('', '_blank', 'width=840,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  return (
    <div className="space-y-5">
      {mode === 'accountant' ? (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <Wallet className="w-4 h-4 text-emerald-500" />
                <span>Daily Cashbook &amp; Counter Closing ({cashEntries.length})</span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Log daily cash handover, bKash/Nagad settlement &amp; bank deposit slips
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintLog}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-500" />
              <span>Print Cashbook</span>
            </button>
          </div>

          <form onSubmit={handleAddCash} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 text-xs">
            <input
              type="date"
              value={cashDate}
              onChange={(e) => setCashDate(e.target.value)}
              className={FIELD_CLS}
            />
            <GlassSelect
              value={cashChannel}
              onChange={setCashChannel}
              options={[
                'Cash Counter Closing',
                'Bank Deposit Slip',
                'bKash Settlement',
                'Nagad Settlement',
                'Petty Cash Opening',
              ]}
              className={FIELD_CLS}
              ariaLabel="Cashbook channel"
            />
            <input
              type="number"
              required
              min={1}
              value={cashAmount}
              onChange={(e) => setCashAmount(e.target.value)}
              placeholder="Amount (BDT ৳)"
              className={`${FIELD_CLS} font-mono`}
            />
            <input
              type="text"
              value={cashRef}
              onChange={(e) => setCashRef(e.target.value)}
              placeholder="Slip / Trx Ref"
              className={FIELD_CLS}
            />
            <button
              type="submit"
              className="py-2.5 px-4 rounded-full bg-[var(--primary)] text-white font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Entry</span>
            </button>
            <input
              type="text"
              value={cashNote}
              onChange={(e) => setCashNote(e.target.value)}
              placeholder="Optional handover remarks / bank branch..."
              className={`sm:col-span-2 lg:col-span-5 ${FIELD_CLS}`}
            />
          </form>

          {cashEntries.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
              No cashbook entries recorded yet.
            </p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto ios-scroll pr-1 text-xs">
              {cashEntries.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)]">
                      {item.channel}{' '}
                      <span className="font-mono text-[10.5px] text-[var(--text-muted)] ml-1">
                        ({item.date} • {item.refNo})
                      </span>
                    </p>
                    {item.note && (
                      <p className="text-[11px] text-[var(--text-muted)] truncate">{item.note}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span className="font-mono font-black text-emerald-500">
                      ৳{item.amount.toLocaleString()}
                    </span>
                    <button
                      type="button"
                      onClick={() => saveCash(cashEntries.filter((x) => x.id !== item.id))}
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-sky-500" />
                <span>Front Desk Visitor &amp; Guardian Logbook ({visitors.length})</span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Track walk-in parents, admission visitors &amp; campus desk requests
              </p>
            </div>
            <button
              type="button"
              onClick={handlePrintLog}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-sky-500" />
              <span>Print Visitor Register</span>
            </button>
          </div>

          <form onSubmit={handleAddVisitor} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
            <input
              type="text"
              required
              value={visName}
              onChange={(e) => setVisName(e.target.value)}
              placeholder="Visitor / Guardian Name"
              className={FIELD_CLS}
            />
            <input
              type="text"
              value={visPhone}
              onChange={(e) => setVisPhone(e.target.value)}
              placeholder="Phone (+8801...)"
              className={`${FIELD_CLS} font-mono`}
            />
            <GlassSelect
              value={visPurpose}
              onChange={setVisPurpose}
              options={[
                'Admission Enquiry',
                'Fee Counter Payment',
                'Document / Certificate Pickup',
                'Principal / Teacher Meeting',
                'General Inquiry',
              ]}
              className={FIELD_CLS}
              ariaLabel="Visit purpose"
            />
            <button
              type="submit"
              className="py-2.5 px-4 rounded-full bg-[var(--primary)] text-white font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Check In Visitor</span>
            </button>
          </form>

          {visitors.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
              No campus visitors logged today.
            </p>
          ) : (
            <div className="space-y-2 max-h-52 overflow-y-auto ios-scroll pr-1 text-xs">
              {visitors.map((v) => (
                <div
                  key={v.id}
                  className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)]">
                      {v.visitorName}{' '}
                      <span className="font-mono text-[10px] text-[var(--text-muted)] ml-1">
                        • {v.phone} • {v.time}
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">{v.purpose}</p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        saveVisitors(
                          visitors.map((x) =>
                            x.id === v.id
                              ? { ...x, status: x.status === 'Checked In' ? 'Completed' : 'Checked In' }
                              : x
                          )
                        )
                      }
                      className={`px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                        v.status === 'Completed'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-400/35'
                          : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-400/35'
                      }`}
                    >
                      {v.status}
                    </button>
                    <button
                      type="button"
                      onClick={() => saveVisitors(visitors.filter((x) => x.id !== v.id))}
                      className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* STAFF LEAVE APPLICATION (Synced live to Principal Approval Inbox!) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-amber-500" />
              <span>Staff Leave Application ({myLeaves.length})</span>
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Submit leave requests directly to Principal Approval Inbox
            </p>
          </div>
          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-400/35">
            {myLeaves.filter((l) => l.status === 'Pending').length} Pending
          </span>
        </div>

        {leaveToast && (
          <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/12 border border-emerald-400/35 text-emerald-700 dark:text-emerald-300 text-xs font-bold flex items-center gap-2">
            <Check className="w-3.5 h-3.5" />
            <span>{leaveToast}</span>
          </div>
        )}

        <form onSubmit={handleSubmitLeave} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
          <GlassSelect
            value={leaveType}
            onChange={(v) => setLeaveType(v as FacultyLeaveType)}
            options={['Casual Leave', 'Sick Leave', 'Academic Duty', 'Emergency Leave']}
            className={FIELD_CLS}
            ariaLabel="Leave type"
          />
          <input
            type="date"
            value={leaveFrom}
            onChange={(e) => setLeaveFrom(e.target.value)}
            className={FIELD_CLS}
          />
          <input
            type="date"
            value={leaveTo}
            onChange={(e) => setLeaveTo(e.target.value)}
            className={FIELD_CLS}
          />
          <input
            type="text"
            required
            value={leaveReason}
            onChange={(e) => setLeaveReason(e.target.value)}
            placeholder="Reason for leave..."
            className={FIELD_CLS}
          />
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <button
              type="submit"
              className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 hover:brightness-110 text-white font-black flex items-center gap-1.5 shadow-md"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Submit Leave Request</span>
            </button>
          </div>
        </form>

        {myLeaves.length > 0 && (
          <div className="space-y-2 max-h-44 overflow-y-auto ios-scroll pr-1 text-xs">
            {myLeaves.map((lv) => (
              <div
                key={lv.id}
                className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-bold text-[var(--text-main)]">
                    {lv.leaveType}{' '}
                    <span className="font-mono text-[10px] text-[var(--text-muted)]">
                      ({lv.fromDate} → {lv.toDate})
                    </span>
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">{lv.reason}</p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[9.5px] font-bold border flex-shrink-0 ${
                    lv.status === 'Approved'
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-400/35'
                      : lv.status === 'Declined'
                      ? 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-400/35'
                      : 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-400/35'
                  }`}
                >
                  {lv.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
