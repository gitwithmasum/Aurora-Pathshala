'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  Search,
  Printer,
  Download,
  CheckCircle2,
  RotateCcw,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import {
  FeeReversalRecord,
  getPaymentModeBadgeStyle,
} from '@/components/fees/fees-store';

interface Props {
  reversals: FeeReversalRecord[];
}

export const ReversalLogTab: React.FC<Props> = ({ reversals }) => {
  const { schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredReversals = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return reversals;
    return reversals.filter(
      (r) =>
        r.receiptNo.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.admissionNo.toLowerCase().includes(q) ||
        r.reason.toLowerCase().includes(q) ||
        r.authorizedBy.toLowerCase().includes(q)
    );
  }, [reversals, searchQuery]);

  const totalReversedAmount = filteredReversals.reduce((sum, r) => sum + r.amount, 0);

  const handleExportCsv = () => {
    const headers = [
      'Receipt No',
      'Admission ID',
      'Student Name',
      'Class',
      'Original Mode',
      'Original Date',
      'Reversed Amount (BDT)',
      'Justification',
      'Authorized By',
      'Reversed At',
    ];
    const rows = filteredReversals.map((r) => [
      r.receiptNo,
      r.admissionNo,
      `"${r.studentName.replace(/"/g, '""')}"`,
      `"${r.classLabel}"`,
      r.originalMode,
      r.originalDate,
      r.amount,
      `"${r.reason.replace(/"/g, '""')}"`,
      `"${r.authorizedBy.replace(/"/g, '""')}"`,
      `"${r.reversedAt}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fee-reversal-audit-log-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintAuditPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=920');
    if (!win) {
      alert('Please allow pop-ups to preview and save the Audit Report PDF.');
      return;
    }

    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.45);background:#fff;" />`
        : `<div style="width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,0.18);border:2px solid rgba(255,255,255,0.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const signatureHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:32px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="height:26px;"></div>`;

    const rowsHtml = filteredReversals
      .map(
        (r, i) => `
        <tr style="background:${i % 2 === 0 ? '#ffffff' : '#fff1f2'};">
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;font-family:monospace;font-weight:800;color:#be123c;">${r.receiptNo}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;"><strong>${r.studentName}</strong><br/><span style="font-size:9.5px;color:#64748b;">${r.admissionNo} • ${r.classLabel}</span></td>
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;font-family:monospace;font-weight:900;color:#be123c;">৳${r.amount.toLocaleString()}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;color:#334155;">${r.reason}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;font-weight:700;color:#0f766e;">${r.authorizedBy}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #fecdd3;text-align:right;font-family:monospace;font-size:10px;color:#64748b;">${r.reversedAt}</td>
        </tr>`
      )
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Fee Reversal Audit Register — ${schoolSettings.schoolName}</title>
          <style>
            @page { size: A4; margin: 10mm; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 12px;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          <div style="border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a 0%,#9f1239 60%,#b45309 100%);color:#ffffff;padding:16px 22px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
              <div style="display:flex;align-items:center;gap:12px;">
                ${logoHtml}
                <div>
                  <div style="font-size:17px;font-weight:900;">${schoolSettings.schoolName}</div>
                  <div style="font-size:10.5px;color:#ffe4e6;">EIIN: ${schoolSettings.eiin || '134521'} • Session ${currentSession}</div>
                </div>
              </div>
              <div style="text-align:right;">
                <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.35);font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;">AUDITED REVERSAL REGISTER</span>
                <div style="font-size:11px;color:#fde68a;margin-top:4px;">Generated: ${new Date().toLocaleDateString('en-GB')}</div>
              </div>
            </div>

            <div style="padding:16px 22px;">
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:14px;font-size:11px;">
                <div style="padding:10px 12px;border-radius:12px;background:#fff1f2;border:1px solid #fecdd3;">
                  <div style="font-size:9px;text-transform:uppercase;color:#9f1239;font-weight:800;">Total Reversed Entries</div>
                  <div style="font-size:16px;font-weight:900;color:#be123c;">${filteredReversals.length}</div>
                </div>
                <div style="padding:10px 12px;border-radius:12px;background:#fef3c7;border:1px solid #fde68a;">
                  <div style="font-size:9px;text-transform:uppercase;color:#92400e;font-weight:800;">Cumulative Reversed Value</div>
                  <div style="font-size:16px;font-weight:900;font-family:monospace;color:#b45309;">৳${totalReversedAmount.toLocaleString()}</div>
                </div>
                <div style="padding:10px 12px;border-radius:12px;background:#f0fdfa;border:1px solid #99f6e4;">
                  <div style="font-size:9px;text-transform:uppercase;color:#0f766e;font-weight:800;">Compliance Policy</div>
                  <div style="font-size:12px;font-weight:800;color:#0f766e;margin-top:2px;">Zero Silent Deletion (Rule 7)</div>
                </div>
              </div>

              <table style="width:100%;border-collapse:collapse;font-size:10.5px;border:1px solid #fecdd3;">
                <thead>
                  <tr style="background:#ffe4e6;color:#9f1239;text-transform:uppercase;font-size:9px;letter-spacing:0.5px;">
                    <th style="padding:8px 10px;text-align:left;">Receipt No</th>
                    <th style="padding:8px 10px;text-align:left;">Student</th>
                    <th style="padding:8px 10px;text-align:left;">Amount</th>
                    <th style="padding:8px 10px;text-align:left;">Audit Reason</th>
                    <th style="padding:8px 10px;text-align:left;">Authorized By</th>
                    <th style="padding:8px 10px;text-align:right;">Reversed At</th>
                  </tr>
                </thead>
                <tbody>
                  ${rowsHtml || '<tr><td colspan="6" style="padding:18px;text-align:center;color:#64748b;">No reversals recorded.</td></tr>'}
                </tbody>
              </table>

              <div style="margin-top:26px;display:flex;justify-content:space-between;align-items:flex-end;font-size:10px;">
                <div style="text-align:center;min-width:140px;">
                  <div style="height:28px;"></div>
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;">Chief Accountant</div>
                  <div style="color:#64748b;font-size:8.5px;">Internal Audit Desk</div>
                </div>
                <div style="text-align:center;min-width:150px;">
                  ${signatureHtml}
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;">${adminConfig.printBranding.principalName}</div>
                  <div style="color:#64748b;font-size:8.5px;">${adminConfig.printBranding.principalTitle}</div>
                </div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center flex-shrink-0">
            <ShieldAlert className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
              Audited Payment Reversal &amp; Void Trail
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Zero silent deletions: reversed receipts restore balances and stay permanently logged with authority signature.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="px-3.5 py-2 rounded-full text-xs font-mono font-bold bg-rose-500/15 text-rose-400 border border-rose-400/30">
            Reversed: ৳{totalReversedAmount.toLocaleString()} ({filteredReversals.length})
          </span>
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrintAuditPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-amber-500/15 border border-amber-400/35 text-amber-400 hover:bg-amber-500 hover:text-white transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Audit Report PDF</span>
          </button>
        </div>
      </div>

      {/* Pill Search */}
      <div className="relative max-w-md">
        <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search receipt, student, reason, or authority..."
          className="w-full pl-9 pr-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
        />
      </div>

      {filteredReversals.length === 0 ? (
        <div className="py-12 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
          <p className="text-sm font-bold text-[var(--text-main)]">No reversal records found</p>
          <p className="text-xs text-[var(--text-muted)]">
            Use the Reverse button inside Fee Collection if a verified receipt needs an audited adjustment.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto ios-scroll">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3">Receipt No</th>
                <th className="py-3 px-3">Student</th>
                <th className="py-3 px-3">Original Mode</th>
                <th className="py-3 px-3">Reversed Amount</th>
                <th className="py-3 px-3">Audit Justification</th>
                <th className="py-3 px-3">Authorized By</th>
                <th className="py-3 px-3 text-right">Reversed At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredReversals.map((r) => (
                <tr
                  key={r.id}
                  className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                >
                  <td className="py-3 px-3">
                    <span className="font-mono font-extrabold text-rose-500 flex items-center gap-1">
                      <RotateCcw className="w-3 h-3" />
                      {r.receiptNo}
                    </span>
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">
                      Paid: {r.originalDate}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-bold text-[var(--text-main)]">{r.studentName}</p>
                    <p className="text-[10px] text-[var(--text-muted)]">
                      {r.admissionNo} • {r.classLabel}
                    </p>
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getPaymentModeBadgeStyle(
                        r.originalMode
                      )}`}
                    >
                      {r.originalMode}
                    </span>
                  </td>
                  <td className="py-3 px-3 font-mono font-black text-rose-500">
                    ৳{r.amount.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-[var(--text-muted)] max-w-xs">{r.reason}</td>
                  <td className="py-3 px-3 font-bold text-emerald-600 dark:text-emerald-400">
                    {r.authorizedBy}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-[11px] text-[var(--text-muted)]">
                    {r.reversedAt}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
