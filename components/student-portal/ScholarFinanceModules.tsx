'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  Receipt,
  BadgePercent,
  Printer,
  Download,
  Search,
  CheckCircle2,
  Clock,
  ShieldCheck,
  ExternalLink,
  Send,
  Trash2,
  Phone,
  Copy,
  Check,
  FileCheck2,
  Calendar,
  Wallet,
} from 'lucide-react';
import { FeeTransaction, SchoolSettings, Student } from '@/types';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';
import { normalizeAdmissionKey, ScholarFeeSummary } from './scholar-data';

interface GuardianTrxLog {
  id: string;
  mode: 'bKash' | 'Nagad' | 'Rocket' | 'Bank Transfer' | 'School Counter';
  trxId: string;
  amount: number;
  date: string;
  note: string;
  status: 'Logged for Verification';
}

const MONTHS_12 = [
  { short: 'Jan', full: 'january' },
  { short: 'Feb', full: 'february' },
  { short: 'Mar', full: 'march' },
  { short: 'Apr', full: 'april' },
  { short: 'May', full: 'may' },
  { short: 'Jun', full: 'june' },
  { short: 'Jul', full: 'july' },
  { short: 'Aug', full: 'august' },
  { short: 'Sep', full: 'september' },
  { short: 'Oct', full: 'october' },
  { short: 'Nov', full: 'november' },
  { short: 'Dec', full: 'december' },
] as const;

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const ScholarFinanceTab: React.FC<{
  scholar: Student;
  feeSummary: ScholarFeeSummary;
  schoolSettings: SchoolSettings;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
  initialSection: 'fees' | 'receipts';
  onSelectReceipt: (tx: FeeTransaction) => void;
}> = ({
  scholar,
  feeSummary,
  schoolSettings,
  schoolCode,
  schoolName,
  currentSession,
  initialSection,
  onSelectReceipt,
}) => {
  const [search, setSearch] = useState('');
  const [filterChip, setFilterChip] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Per-student Guardian TrxID Reference Log
  const trxStorageKey = `aurora-scholar-trx-log-v1::${(schoolCode || 'SCHOOL')
    .trim()
    .toUpperCase()}::${normalizeAdmissionKey(scholar.admissionNo) || 'SELF'}`;

  const [trxLogs, setTrxLogs] = useState<GuardianTrxLog[]>([]);
  const [trxMode, setTrxMode] = useState<GuardianTrxLog['mode']>('bKash');
  const [trxRef, setTrxRef] = useState('');
  const [trxAmount, setTrxAmount] = useState('');
  const [trxDate, setTrxDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [trxNote, setTrxNote] = useState('');
  const [trxSavedMsg, setTrxSavedMsg] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(trxStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          setTrxLogs(parsed as GuardianTrxLog[]);
          return;
        }
      }
      setTrxLogs([]);
    } catch {
      setTrxLogs([]);
    }
  }, [trxStorageKey]);

  const persistTrxLogs = (next: GuardianTrxLog[]) => {
    setTrxLogs(next);
    try {
      localStorage.setItem(trxStorageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleLogTrx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trxRef.trim() || !trxAmount.trim()) return;
    const item: GuardianTrxLog = {
      id: `trx-${Date.now()}`,
      mode: trxMode,
      trxId: trxRef.trim().toUpperCase(),
      amount: Math.max(0, Number(trxAmount) || 0),
      date: trxDate,
      note: trxNote.trim(),
      status: 'Logged for Verification',
    };
    persistTrxLogs([item, ...trxLogs]);
    setTrxRef('');
    setTrxAmount('');
    setTrxNote('');
    setTrxSavedMsg('Payment reference logged in your personal portal.');
    setTimeout(() => setTrxSavedMsg(''), 3500);
  };

  // 12-Month Payment Status Map derived strictly from this student's own receipts
  const monthlyStatusGrid = useMemo(() => {
    return MONTHS_12.map((m) => {
      const matched = feeSummary.transactions.filter((tx) => {
        const hay = `${tx.month || ''} ${tx.feeType || ''}`.toLowerCase();
        return hay.includes(m.short.toLowerCase()) || hay.includes(m.full);
      });
      const paidTotal = matched.reduce((sum, tx) => sum + Number(tx.paid || 0), 0);
      let state: 'paid' | 'partial' | 'unpaid' = 'unpaid';
      if (matched.some((t) => t.status === 'Paid')) state = 'paid';
      else if (matched.some((t) => t.status === 'Partial') || paidTotal > 0) state = 'partial';
      return { month: m.short, state, paidTotal, count: matched.length };
    });
  }, [feeSummary.transactions]);

  // Payment Mode Breakdown
  const modeTotals = useMemo(() => {
    const map = new Map<string, number>();
    feeSummary.transactions.forEach((tx) => {
      const k = tx.mode || 'Cash';
      map.set(k, (map.get(k) || 0) + Number(tx.paid || 0));
    });
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [feeSummary.transactions]);

  // Filtered Receipts
  const filteredTx = useMemo(() => {
    const q = search.trim().toLowerCase();
    return feeSummary.transactions.filter((tx) => {
      if (filterChip === 'Paid' && tx.status !== 'Paid') return false;
      if (filterChip === 'Partial' && tx.status !== 'Partial') return false;
      if (
        ['Cash', 'bKash', 'Nagad', 'Bank'].includes(filterChip) &&
        !(tx.mode || '').toLowerCase().includes(filterChip.toLowerCase())
      ) {
        return false;
      }
      if (!q) return true;
      return (
        tx.receiptNo.toLowerCase().includes(q) ||
        tx.feeType.toLowerCase().includes(q) ||
        (tx.month || '').toLowerCase().includes(q) ||
        (tx.mode || '').toLowerCase().includes(q) ||
        (tx.referenceNo || '').toLowerCase().includes(q) ||
        tx.date.toLowerCase().includes(q)
      );
    });
  }, [feeSummary.transactions, filterChip, search]);

  // Fee Head Distribution Percentages
  const feeHeads = useMemo(() => {
    const denom = Math.max(
      1,
      feeSummary.admissionFee + feeSummary.tuitionFee + feeSummary.othersFee
    );
    return [
      {
        label: 'Admission & Session',
        amount: feeSummary.admissionFee,
        pct: Math.round((feeSummary.admissionFee / denom) * 100),
        bar: 'from-sky-500 to-cyan-400',
      },
      {
        label: 'Tuition Fee',
        amount: feeSummary.tuitionFee,
        pct: Math.round((feeSummary.tuitionFee / denom) * 100),
        bar: 'from-emerald-500 to-teal-400',
      },
      {
        label: 'Lab, Exam & Others',
        amount: feeSummary.othersFee,
        pct: Math.round((feeSummary.othersFee / denom) * 100),
        bar: 'from-amber-500 to-orange-400',
      },
    ];
  }, [feeSummary]);

  const isNoDuesCleared = feeSummary.hasBilledFees && feeSummary.balance <= 0;

  // 1-Click Clean Print: Official No Dues Clearance Certificate OR Fee Statement (@page margin: 0)
  const handlePrintClearanceOrStatement = () => {
    if (typeof window === 'undefined') return;
    const verifyUrl = buildVerifyUrl({
      type: 'student',
      schoolCode,
      ref: scholar.admissionNo,
    });
    const qrSvg = buildRealQrSvgString(verifyUrl, 74, '#0f172a', '#ffffff');
    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<div style="width:52px;height:52px;border-radius:14px;overflow:hidden;border:2px solid #f59e0b;flex-shrink:0;"><img src="${escHtml(
          schoolSettings.schoolLogoUrl
        )}" alt="${escHtml(schoolName)}" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
      : '';
    const docHeading = isNoDuesCleared ? 'NO DUES CLEARANCE CERTIFICATE' : 'OFFICIAL STUDENT FEE STATEMENT';
    const badgeColor = isNoDuesCleared ? '#10b981' : '#f59e0b';
    const issueDate = new Date().toLocaleDateString('en-GB');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — ${escHtml(docHeading)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; background: #ffffff; }
  </style>
</head>
<body>
  <div style="max-width:720px;margin:0 auto;border:2.5px solid #063D3A;padding:5px;border-radius:16px;">
    <div style="border:1.5px solid #f59e0b;border-radius:12px;padding:22px;">
      <div style="background:#063D3A;color:#ffffff;padding:18px 20px;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:12px;border-bottom:4px solid #f59e0b;margin-bottom:18px;">
        <div style="display:flex;align-items:center;gap:12px;">
          ${logoHtml}
          <div>
            <h1 style="margin:0;font-size:19px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
            <p style="margin:3px 0 0;font-size:11px;color:#fcd34d;font-weight:700;">${escHtml(
              schoolSettings.address || 'Accounts & Student Finance Office'
            )}</p>
          </div>
        </div>
        <span style="padding:6px 14px;border-radius:999px;background:${badgeColor};color:#0f172a;font-size:10px;font-weight:900;letter-spacing:0.6px;">${
      isNoDuesCleared ? 'ALL DUES CLEARED' : 'FEE STATEMENT'
    }</span>
      </div>

      <div style="text-align:center;margin-bottom:16px;">
        <div style="font-size:16px;font-weight:900;letter-spacing:1.2px;color:#063D3A;">${escHtml(docHeading)}</div>
        <div style="font-size:11px;color:#64748b;margin-top:2px;">Academic Session ${escHtml(
          currentSession
        )} • Issued ${escHtml(issueDate)}</div>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px 18px;font-size:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px;margin-bottom:16px;">
        <div><strong>Student Name:</strong> ${escHtml(scholar.name)}</div>
        <div><strong>Student ID:</strong> <span style="font-family:ui-monospace,monospace;">${escHtml(
          scholar.admissionNo
        )}</span></div>
        <div><strong>Class &amp; Section:</strong> Class ${escHtml(scholar.class)} (${escHtml(
      scholar.section
    )})</div>
        <div><strong>Roll No:</strong> #${escHtml(scholar.roll)}</div>
        <div><strong>Guardian:</strong> ${escHtml(scholar.guardianName || scholar.fatherName)}</div>
        <div><strong>Status:</strong> ${escHtml(feeSummary.statusLabel)}</div>
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:12px;border:1px solid #cbd5e1;margin-bottom:16px;">
        <thead>
          <tr style="background:#063D3A;color:#ffffff;">
            <th style="padding:9px 14px;text-align:left;">Fee Component</th>
            <th style="padding:9px 14px;text-align:right;">Amount (BDT)</th>
          </tr>
        </thead>
        <tbody>
          <tr style="border-top:1px solid #e2e8f0;"><td style="padding:8px 14px;">Admission &amp; Session Fee</td><td style="padding:8px 14px;text-align:right;font-family:ui-monospace,monospace;">৳${feeSummary.admissionFee.toLocaleString()}</td></tr>
          <tr style="background:#f8fafc;border-top:1px solid #e2e8f0;"><td style="padding:8px 14px;">Tuition Fee</td><td style="padding:8px 14px;text-align:right;font-family:ui-monospace,monospace;">৳${feeSummary.tuitionFee.toLocaleString()}</td></tr>
          <tr style="border-top:1px solid #e2e8f0;"><td style="padding:8px 14px;">Lab, Exam &amp; Others</td><td style="padding:8px 14px;text-align:right;font-family:ui-monospace,monospace;">৳${feeSummary.othersFee.toLocaleString()}</td></tr>
          <tr style="background:#fffbeb;border-top:1px solid #fde68a;"><td style="padding:8px 14px;font-weight:700;color:#b45309;">Scholarship / Waiver Applied</td><td style="padding:8px 14px;text-align:right;font-family:ui-monospace,monospace;font-weight:800;color:#b45309;">- ৳${feeSummary.waiverAmount.toLocaleString()}</td></tr>
          <tr style="background:#f1f5f9;border-top:2px solid #063D3A;font-weight:900;"><td style="padding:9px 14px;">Net Payable Session Fee</td><td style="padding:9px 14px;text-align:right;font-family:ui-monospace,monospace;">৳${feeSummary.totalFee.toLocaleString()}</td></tr>
          <tr style="background:#ecfdf5;border-top:1px solid #a7f3d0;font-weight:900;color:#047857;"><td style="padding:9px 14px;">Total Amount Paid</td><td style="padding:9px 14px;text-align:right;font-family:ui-monospace,monospace;">৳${feeSummary.paidAmount.toLocaleString()}</td></tr>
          <tr style="background:${
            feeSummary.balance > 0 ? '#fff1f2' : '#ecfdf5'
          };border-top:1px solid #cbd5e1;font-weight:900;color:${
      feeSummary.balance > 0 ? '#be123c' : '#047857'
    };"><td style="padding:10px 14px;">Remaining Due Balance</td><td style="padding:10px 14px;text-align:right;font-family:ui-monospace,monospace;font-size:15px;">৳${feeSummary.balance.toLocaleString()}</td></tr>
        </tbody>
      </table>

      ${
        isNoDuesCleared
          ? `<div style="padding:12px 16px;border-radius:10px;background:#ecfdf5;border:1px solid #6ee7b7;font-size:11.5px;color:#065f46;margin-bottom:18px;">
              <strong>Certification:</strong> This is to certify that <strong>${escHtml(
                scholar.name
              )}</strong> (${escHtml(
              scholar.admissionNo
            )}) has cleared all institutional tuition and session fees for Session ${escHtml(
              currentSession
            )} with zero outstanding balance.
            </div>`
          : ''
      }

      <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:20px;padding-top:14px;border-top:1px solid #e2e8f0;">
        <div style="display:flex;align-items:center;gap:10px;">
          <div style="padding:5px;border:1px solid #cbd5e1;border-radius:10px;background:#fff;">${qrSvg}</div>
          <div style="font-size:10px;color:#64748b;line-height:1.5;">
            <strong style="color:#0f172a;">QR Verified Record</strong><br/>
            School Code: ${escHtml(schoolCode)}<br/>
            ID: ${escHtml(scholar.admissionNo)}
          </div>
        </div>
        <div style="display:flex;gap:26px;">
          <div style="text-align:center;"><div style="width:105px;border-bottom:1px solid #64748b;margin-bottom:4px;"></div><div style="font-size:10px;font-weight:800;color:#334155;">Accounts Officer</div></div>
          <div style="text-align:center;"><div style="width:105px;border-bottom:1px solid #64748b;margin-bottom:4px;"></div><div style="font-size:10px;font-weight:800;color:#334155;">Principal</div></div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=840,height=960');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  // 1-Click Clean Print: Consolidated Annual Payment Ledger (@page margin: 0)
  const handlePrintAnnualLedger = () => {
    if (typeof window === 'undefined') return;
    const rowsHtml =
      feeSummary.transactions.length === 0
        ? `<tr><td colspan="6" style="padding:18px;text-align:center;color:#64748b;">No payment receipts recorded for this session yet.</td></tr>`
        : feeSummary.transactions
            .map(
              (tx, idx) => `
          <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};border-top:1px solid #e2e8f0;">
            <td style="padding:8px 10px;font-family:ui-monospace,monospace;font-weight:800;">${escHtml(tx.receiptNo)}</td>
            <td style="padding:8px 10px;font-family:ui-monospace,monospace;">${escHtml(tx.date)}</td>
            <td style="padding:8px 10px;font-weight:700;">${escHtml(tx.feeType)} (${escHtml(tx.month)})</td>
            <td style="padding:8px 10px;">${escHtml(tx.mode)}</td>
            <td style="padding:8px 10px;text-align:center;font-weight:800;color:#047857;">${escHtml(tx.status)}</td>
            <td style="padding:8px 10px;text-align:right;font-family:ui-monospace,monospace;font-weight:900;">৳${Number(tx.paid).toLocaleString()}</td>
          </tr>`
            )
            .join('');

    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Annual Payment Ledger</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 15mm 14mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:740px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:18px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:20px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#fcd34d;font-weight:700;">Consolidated Annual Payment Ledger • ${escHtml(
        scholar.name
      )} (${escHtml(scholar.admissionNo)}) • Session ${escHtml(currentSession)}</p>
    </div>
    <div style="padding:18px 22px;">
      <table style="width:100%;border-collapse:collapse;font-size:11.5px;border:1px solid #cbd5e1;">
        <thead>
          <tr style="background:#063D3A;color:#fff;">
            <th style="padding:9px 10px;text-align:left;">Receipt No</th>
            <th style="padding:9px 10px;text-align:left;">Date</th>
            <th style="padding:9px 10px;text-align:left;">Fee Particular</th>
            <th style="padding:9px 10px;text-align:left;">Mode</th>
            <th style="padding:9px 10px;text-align:center;">Status</th>
            <th style="padding:9px 10px;text-align:right;">Paid (BDT)</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
          <tr style="background:#ecfdf5;border-top:2px solid #063D3A;font-weight:900;color:#047857;">
            <td colspan="5" style="padding:10px;">Total Paid Across ${feeSummary.transactions.length} Receipt(s)</td>
            <td style="padding:10px;text-align:right;font-family:ui-monospace,monospace;font-size:14px;">৳${feeSummary.paidAmount.toLocaleString()}</td>
          </tr>
        </tbody>
      </table>
      <div style="margin-top:14px;display:flex;justify-content:space-between;font-size:10px;color:#64748b;">
        <span>${escHtml(schoolName)} • Official Student Payment Record</span>
        <span>Printed: ${escHtml(new Date().toLocaleDateString('en-GB'))}</span>
      </div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=860,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  // Export STRICTLY this student's own payment history as CSV
  const handleExportCsv = () => {
    const header = ['Receipt No', 'Date', 'Fee Type', 'Billing Month', 'Mode', 'Reference', 'Paid (BDT)', 'Status'];
    const csvRows = [
      header.join(','),
      ...feeSummary.transactions.map((tx) =>
        [
          tx.receiptNo,
          tx.date,
          tx.feeType,
          tx.month,
          tx.mode,
          tx.referenceNo || '',
          tx.paid,
          tx.status,
        ]
          .map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `My_Fee_Receipts_${scholar.admissionNo}_${currentSession}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyRef = async (tx: FeeTransaction) => {
    const text = `${schoolName} Receipt ${tx.receiptNo} | ${tx.feeType} (${tx.month}) | Paid: ৳${tx.paid.toLocaleString()} on ${tx.date} via ${tx.mode} | Status: ${tx.status}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(tx.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Top 4 Self-Scoped Fee KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel rounded-3xl p-5">
          <p className="text-[11px] font-bold text-[var(--text-muted)] uppercase">
            Total Session Fee
          </p>
          <p className="text-2xl font-black text-[var(--text-main)] mt-1">
            ৳{feeSummary.totalFee.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">{feeSummary.statusLabel}</p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-emerald-400/30">
          <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase">
            Total Paid
          </p>
          <p className="text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1">
            ৳{feeSummary.paidAmount.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
            {feeSummary.hasBilledFees ? `${feeSummary.paidPercent}% cleared` : 'No dues billed'}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-rose-400/30">
          <p className="text-[11px] font-bold text-rose-600 dark:text-rose-400 uppercase">
            Due Balance
          </p>
          <p className="text-2xl font-black text-rose-600 dark:text-rose-400 mt-1">
            ৳{feeSummary.balance.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
            {feeSummary.balance > 0 ? 'Payable at school accounts desk' : 'Zero due balance'}
          </p>
        </div>

        <div className="glass-panel rounded-3xl p-5 border-amber-400/30">
          <p className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase flex items-center gap-1">
            <BadgePercent className="w-3.5 h-3.5" />
            <span>Waiver / Grant</span>
          </p>
          <p className="text-2xl font-black text-amber-600 dark:text-amber-400 mt-1">
            ৳{feeSummary.waiverAmount.toLocaleString()}
          </p>
          <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5 truncate">
            {scholar.scholarshipTag
              ? scholar.scholarshipTag
              : feeSummary.waiverAmount > 0
              ? 'Applied scholarship/waiver'
              : 'Standard fee tier'}
          </p>
        </div>
      </div>

      {/* FEES & WAIVERS EXCLUSIVE PANEL */}
      {initialSection === 'fees' && (
        <div className="space-y-5">
          {/* 12-Month Session Tuition Calendar + Official Clearance Certificate CTA */}
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-emerald-500" />
                  <span>12-Month Session Tuition Map ({currentSession})</span>
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Visual overview of monthly fee receipts recorded for your account
                </p>
              </div>

              <button
                type="button"
                onClick={handlePrintClearanceOrStatement}
                className="px-4 py-2 rounded-full bg-gradient-to-r from-[#063D3A] to-emerald-600 hover:brightness-110 text-white text-xs font-black flex items-center gap-1.5 shadow-md transition-all"
              >
                <FileCheck2 className="w-4 h-4 text-amber-300" />
                <span>
                  {isNoDuesCleared ? 'Print No Dues Certificate' : 'Print Fee Statement'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2.5">
              {monthlyStatusGrid.map((m) => (
                <div
                  key={m.month}
                  className={`p-3 rounded-2xl border text-center space-y-1 ${
                    m.state === 'paid'
                      ? 'bg-emerald-500/15 border-emerald-400/45 text-emerald-700 dark:text-emerald-300'
                      : m.state === 'partial'
                      ? 'bg-amber-500/15 border-amber-400/45 text-amber-700 dark:text-amber-300'
                      : 'bg-black/[0.025] dark:bg-white/[0.04] border-[var(--border-subtle)] text-[var(--text-muted)]'
                  }`}
                >
                  <p className="text-xs font-black">{m.month}</p>
                  <p className="text-[10px] font-bold flex items-center justify-center gap-1">
                    {m.state === 'paid' ? (
                      <>
                        <CheckCircle2 className="w-3 h-3" /> Paid
                      </>
                    ) : m.state === 'partial' ? (
                      <>
                        <Clock className="w-3 h-3" /> Partial
                      </>
                    ) : (
                      'Unbilled'
                    )}
                  </p>
                  {m.paidTotal > 0 && (
                    <p className="text-[9.5px] font-mono font-black">
                      ৳{m.paidTotal.toLocaleString()}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Visual Fee Head Distribution + Guardian Payment Channels & TrxID Log */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Fee Head Breakdown */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[var(--primary)]" />
                <span>Fee Head Distribution &amp; Waiver</span>
              </h3>

              <div className="space-y-3">
                {feeHeads.map((head) => (
                  <div key={head.label} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--text-main)]">{head.label}</span>
                      <span className="font-mono font-black text-[var(--text-main)]">
                        ৳{head.amount.toLocaleString()}{' '}
                        <span className="text-[10px] text-[var(--text-muted)]">({head.pct}%)</span>
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full bg-gradient-to-r ${head.bar}`}
                        style={{ width: `${head.amount > 0 ? Math.max(4, head.pct) : 0}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* Official Payment Desk Guidance */}
              <div className="p-4 rounded-2xl bg-sky-500/[0.07] border border-sky-400/30 space-y-2 text-xs">
                <p className="font-black text-[var(--text-main)] flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-sky-500" />
                  <span>Official School Accounts &amp; Payment Channels</span>
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Fees may be paid at the <strong>{schoolName}</strong> Accounts Counter (Sun–Thu,
                  8:30 AM – 2:30 PM) or via approved bKash / Nagad / Bank channels. Always mention
                  your Student ID <strong className="font-mono">{scholar.admissionNo}</strong> as
                  reference.
                </p>
                {schoolSettings.phone && (
                  <a
                    href={`tel:${schoolSettings.phone}`}
                    className="inline-flex items-center gap-1.5 text-[11px] font-black text-sky-600 dark:text-sky-300 hover:underline"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>Accounts Helpdesk: {schoolSettings.phone}</span>
                  </a>
                )}
              </div>
            </div>

            {/* Guardian Payment TrxID Reference Log */}
            <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
              <div>
                <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-500" />
                  <span>My Payment Reference (TrxID) Log</span>
                </h3>
                <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                  Paid via bKash, Nagad, or Bank? Keep your TrxID recorded here for quick desk
                  verification.
                </p>
              </div>

              <form onSubmit={handleLogTrx} className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-2.5">
                  <select
                    value={trxMode}
                    onChange={(e) => setTrxMode(e.target.value as GuardianTrxLog['mode'])}
                    className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Nagad">Nagad</option>
                    <option value="Rocket">Rocket</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="School Counter">School Counter</option>
                  </select>
                  <input
                    type="date"
                    value={trxDate}
                    onChange={(e) => setTrxDate(e.target.value)}
                    className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <input
                    type="text"
                    required
                    value={trxRef}
                    onChange={(e) => setTrxRef(e.target.value)}
                    placeholder="TrxID / Bank Slip No"
                    className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono"
                  />
                  <input
                    type="number"
                    required
                    min={1}
                    value={trxAmount}
                    onChange={(e) => setTrxAmount(e.target.value)}
                    placeholder="Amount (BDT)"
                    className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={trxNote}
                  onChange={(e) => setTrxNote(e.target.value)}
                  placeholder="Optional note (e.g., March Tuition Fee)"
                  className="w-full px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
                {trxSavedMsg && (
                  <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ {trxSavedMsg}
                  </p>
                )}
                <button
                  type="submit"
                  className="w-full py-2 px-4 rounded-2xl bg-[var(--primary)] text-white text-xs font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Save Payment Reference</span>
                </button>
              </form>

              {trxLogs.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto ios-scroll pr-1 pt-1">
                  {trxLogs.map((item) => (
                    <div
                      key={item.id}
                      className="p-2.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]"
                    >
                      <div className="min-w-0">
                        <p className="font-mono font-black text-[var(--text-main)] truncate">
                          {item.mode} • {item.trxId} • ৳{item.amount.toLocaleString()}
                        </p>
                        <p className="text-[10px] text-[var(--text-muted)] truncate">
                          {item.date}
                          {item.note ? ` • ${item.note}` : ''}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => persistTrxLogs(trxLogs.filter((x) => x.id !== item.id))}
                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                        title="Remove log"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* OFFICIAL MONEY RECEIPTS LEDGER + FILTERS + ANNUAL PRINT + CSV EXPORT */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-500" />
              <span>Official Money Receipts ({filteredTx.length})</span>
            </h3>
            {modeTotals.length > 0 && (
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                By Mode:{' '}
                {modeTotals
                  .map(([m, total]) => `${m}: ৳${total.toLocaleString()}`)
                  .join(' • ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintAnnualLedger}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5 text-emerald-500" />
              <span>Annual Ledger PDF</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={feeSummary.transactions.length === 0}
              className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] disabled:opacity-45 flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5 text-sky-500" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        {/* Filter Chips + Search */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {['All', 'Paid', 'Partial', 'Cash', 'bKash', 'Nagad', 'Bank'].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setFilterChip(chip)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  filterChip === chip
                    ? 'bg-[var(--primary)] text-white border-transparent shadow-sm'
                    : 'glass-pill text-[var(--text-main)]'
                }`}
              >
                {chip}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search receipt, month, TrxID..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No matching money receipts recorded yet for this session.
          </p>
        ) : (
          <div className="space-y-2.5 text-xs">
            {filteredTx.map((tx) => {
              const verifyLink = buildVerifyUrl({
                type: 'receipt',
                schoolCode,
                ref: tx.receiptNo || tx.id,
              });
              return (
                <div
                  key={tx.id}
                  className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] transition-colors flex flex-wrap items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-black text-[var(--text-main)]">{tx.feeType}</p>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9.5px] font-black ${
                          tx.status === 'Paid'
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                        }`}
                      >
                        {tx.status}
                      </span>
                    </div>
                    <p className="text-[10.5px] font-mono text-[var(--text-muted)] mt-0.5">
                      Receipt: {tx.receiptNo} • {tx.date} • {tx.mode} • {tx.month}
                      {tx.referenceNo ? ` • Ref: ${tx.referenceNo}` : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-mono font-black text-emerald-600 dark:text-emerald-400 mr-1">
                      ৳{tx.paid.toLocaleString()}
                    </span>

                    <button
                      type="button"
                      onClick={() => void handleCopyRef(tx)}
                      className="p-1.5 rounded-full glass-pill text-[var(--text-main)] hover:border-[var(--primary)]"
                      title="Copy Receipt Details"
                    >
                      {copiedId === tx.id ? (
                        <Check className="w-3.5 h-3.5 text-emerald-500" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>

                    <a
                      href={verifyLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 rounded-full glass-pill text-[11px] font-bold text-sky-600 dark:text-sky-300 hover:border-sky-400 flex items-center gap-1"
                    >
                      <span>Verify</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>

                    <button
                      type="button"
                      onClick={() => onSelectReceipt(tx)}
                      className="px-3 py-1.5 rounded-full bg-[var(--primary)] text-white text-[11px] font-bold flex items-center gap-1 hover:brightness-110 transition-all"
                    >
                      <Printer className="w-3 h-3" />
                      <span>QR Receipt</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
