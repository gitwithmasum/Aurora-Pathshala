'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Printer,
  MessageSquare,
  CheckCircle2,
  Receipt,
  Copy,
  FileText,
  ShieldCheck,
  ExternalLink,
  Mail,
  Loader2,
} from 'lucide-react';
import { FeeTransaction, Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import {
  getPaymentModeBadgeStyle,
  getPaymentModePrintColors,
  numberToWordsBDT,
} from '@/components/fees/fees-store';
import {
  openMailtoReceipt,
  openWhatsAppReceipt,
  printThermalPosSlip,
  sendReceiptEmailCloud,
} from '@/lib/fee-receipt-pos';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  student: Student | null;
  transaction: FeeTransaction | null;
}

export const ReceiptPrintModal: React.FC<Props> = ({
  isOpen,
  onClose,
  student,
  transaction,
}) => {
  const { schoolSettings, currentSession } = useAcademic();
  const { activeSchool, isDemoMode } = useAuth();
  const [copyMode, setCopyMode] = useState<'dual' | 'single' | 'pos'>('dual');
  const [showEmailPanel, setShowEmailPanel] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [emailSending, setEmailSending] = useState(false);
  const [emailStatus, setEmailStatus] = useState<{
    type: 'success' | 'error';
    text: string;
    fallbackMailto?: boolean;
  } | null>(null);

  const adminConfig = useMemo(() => loadAdminConfig(), []);

  useEffect(() => {
    if (isOpen && student) {
      setEmailInput(student.email || '');
      setEmailStatus(null);
      setShowEmailPanel(false);
    }
  }, [isOpen, student]);

  if (!isOpen || !student || !transaction) return null;

  const lineItems =
    transaction.items && transaction.items.length > 0
      ? transaction.items
      : [{ head: `${transaction.feeType} (${transaction.month})`, amount: transaction.amount }];

  const subtotal = lineItems.reduce((sum, item) => sum + item.amount, 0);
  const discount = transaction.discount || 0;
  const lateFine = transaction.lateFine || 0;
  const netPaid = transaction.paid;
  const amountWords = numberToWordsBDT(netPaid);
  const modeColors = getPaymentModePrintColors(transaction.mode);
  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const verifyCode = `AP-${transaction.receiptNo.replace(/[^A-Z0-9]/gi, '').slice(-8)}-${student.admissionNo}`;
  const verifyUrl = buildVerifyUrl({
    type: 'receipt',
    schoolCode,
    ref: transaction.receiptNo,
  });

  const dispatchCtx = {
    student,
    transaction,
    schoolSettings,
    currentSession,
    schoolCode,
    schoolId: !isDemoMode ? activeSchool?.schoolId : undefined,
  };

  const handleWhatsAppShare = () => {
    openWhatsAppReceipt(dispatchCtx);
  };

  const handleSendEmail = async () => {
    const target = emailInput.trim();
    if (!target || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      setEmailStatus({ type: 'error', text: 'Enter a valid email address.' });
      return;
    }
    setEmailSending(true);
    setEmailStatus(null);
    try {
      const res = await sendReceiptEmailCloud(dispatchCtx, target);
      if (res.ok) {
        setEmailStatus({
          type: 'success',
          text: res.message || `Official receipt emailed to ${target}!`,
        });
      } else {
        setEmailStatus({
          type: 'error',
          text: res.error || 'Could not email receipt automatically.',
          fallbackMailto: res.fallbackMailto,
        });
      }
    } catch {
      setEmailStatus({
        type: 'error',
        text: 'Network error while emailing receipt.',
        fallbackMailto: true,
      });
    } finally {
      setEmailSending(false);
    }
  };

  const renderReceiptHtmlBlock = (copyLabel: string, compact: boolean) => {
    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:${compact ? 40 : 52}px;height:${compact ? 40 : 52}px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.45);background:#fff;" />`
        : `<div style="width:${compact ? 40 : 52}px;height:${compact ? 40 : 52}px;border-radius:50%;background:rgba(255,255,255,0.18);border:2px solid rgba(255,255,255,0.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:${compact ? 16 : 20}px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const signatureHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:${compact ? 26 : 34}px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="height:${compact ? 22 : 30}px;"></div>`;

    const rowsHtml = lineItems
      .map(
        (item, idx) => `
          <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:${compact ? '5px 8px' : '8px 10px'};border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:700;">0${idx + 1}</td>
            <td style="padding:${compact ? '5px 8px' : '8px 10px'};border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;">${item.head}</td>
            <td style="padding:${compact ? '5px 8px' : '8px 10px'};border-bottom:1px solid #e2e8f0;text-align:right;font-weight:800;color:#0f172a;font-family:monospace;">৳${item.amount.toLocaleString()}</td>
          </tr>`
      )
      .join('');

    return `
      <div class="receipt-card" style="border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;background:#ffffff;margin-bottom:${compact ? '10px' : '0'};box-shadow:0 4px 16px rgba(15,23,42,0.06);">
        <div style="background:linear-gradient(135deg,#0f172a 0%,#0f766e 58%,#0284c7 100%);color:#ffffff;padding:${compact ? '10px 16px' : '16px 22px'};display:flex;align-items:center;justify-content:space-between;gap:12px;">
          <div style="display:flex;align-items:center;gap:12px;">
            ${logoHtml}
            <div>
              <div style="font-size:${compact ? '14px' : '18px'};font-weight:900;letter-spacing:-0.3px;">${schoolSettings.schoolName}</div>
              <div style="font-size:${compact ? '9.5px' : '11px'};color:#cbd5e1;margin-top:2px;">
                EIIN: ${schoolSettings.eiin || '134521'} • ${schoolSettings.board || 'Dhaka Education Board'} • Session ${currentSession}
              </div>
              <div style="font-size:${compact ? '9px' : '10px'};color:#94a3b8;margin-top:1px;">${schoolSettings.address || 'Dhaka, Bangladesh'}</div>
            </div>
          </div>
          <div style="text-align:right;">
            <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.35);font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;">${copyLabel}</span>
            <div style="font-size:${compact ? '12px' : '14px'};font-weight:900;font-family:monospace;margin-top:4px;color:#5eead4;">${transaction.receiptNo}</div>
            <div style="font-size:9.5px;color:#e2e8f0;">Date: ${transaction.date}</div>
          </div>
        </div>

        <div style="padding:${compact ? '10px 16px' : '16px 22px'};">
          <div style="display:grid;grid-template-columns:1.35fr 1fr;gap:10px;padding:${compact ? '8px 12px' : '12px 14px'};border-radius:12px;background:linear-gradient(135deg,#f8fafc 0%,#f0fdfa 100%);border:1px solid #ccfbf1;margin-bottom:${compact ? '8px' : '14px'};font-size:${compact ? '10px' : '11.5px'};">
            <div style="display:grid;gap:3px;">
              <div><span style="color:#64748b;">Student Name:</span> <strong style="color:#0f172a;">${student.name}</strong></div>
              <div><span style="color:#64748b;">Father's Name:</span> <strong style="color:#334155;">${student.fatherName}</strong></div>
              <div><span style="color:#64748b;">Class &amp; Roll:</span> <strong style="color:#0f766e;">Class ${student.class} (${student.section}) • Roll ${student.roll}</strong></div>
            </div>
            <div style="display:grid;gap:3px;text-align:right;">
              <div><span style="color:#64748b;">Admission ID:</span> <strong style="font-family:monospace;color:#0284c7;">${student.admissionNo}</strong></div>
              <div>
                <span style="color:#64748b;">Channel:</span>
                <span style="display:inline-block;padding:1px 8px;border-radius:999px;background:${modeColors.bg};color:${modeColors.fg};border:1px solid ${modeColors.border};font-weight:800;font-size:9.5px;">${transaction.mode}</span>
              </div>
              <div><span style="color:#64748b;">Ref / Trx ID:</span> <strong style="font-family:monospace;color:#334155;">${transaction.referenceNo || 'COUNTER-VERIFIED'}</strong></div>
            </div>
          </div>

          <table style="width:100%;border-collapse:collapse;font-size:${compact ? '10px' : '11.5px'};border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
            <thead>
              <tr style="background:linear-gradient(90deg,#ecfeff,#f0fdfa);color:#0f766e;text-transform:uppercase;font-size:9px;letter-spacing:0.6px;">
                <th style="padding:${compact ? '5px 8px' : '8px 10px'};text-align:left;width:42px;">SL</th>
                <th style="padding:${compact ? '5px 8px' : '8px 10px'};text-align:left;">Fee Particulars (${transaction.month})</th>
                <th style="padding:${compact ? '5px 8px' : '8px 10px'};text-align:right;width:120px;">Amount (BDT)</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
              ${
                discount > 0
                  ? `<tr style="background:#f0fdf4;">
                      <td colspan="2" style="padding:${compact ? '4px 8px' : '6px 10px'};text-align:right;color:#15803d;font-weight:700;">Scholarship / Waiver Discount</td>
                      <td style="padding:${compact ? '4px 8px' : '6px 10px'};text-align:right;color:#15803d;font-weight:800;font-family:monospace;">− ৳${discount.toLocaleString()}</td>
                    </tr>`
                  : ''
              }
              ${
                lateFine > 0
                  ? `<tr style="background:#fff1f2;">
                      <td colspan="2" style="padding:${compact ? '4px 8px' : '6px 10px'};text-align:right;color:#be123c;font-weight:700;">Late Payment Fine</td>
                      <td style="padding:${compact ? '4px 8px' : '6px 10px'};text-align:right;color:#be123c;font-weight:800;font-family:monospace;">+ ৳${lateFine.toLocaleString()}</td>
                    </tr>`
                  : ''
              }
              <tr style="background:linear-gradient(90deg,#0f172a,#0f766e);color:#ffffff;">
                <td colspan="2" style="padding:${compact ? '6px 10px' : '9px 12px'};font-weight:800;text-transform:uppercase;letter-spacing:0.5px;">Net Amount Paid</td>
                <td style="padding:${compact ? '6px 10px' : '9px 12px'};text-align:right;font-weight:900;font-size:${compact ? '12px' : '14px'};font-family:monospace;color:#5eead4;">৳${netPaid.toLocaleString()}</td>
              </tr>
            </tbody>
          </table>

          <div style="margin-top:${compact ? '6px' : '10px'};padding:${compact ? '5px 10px' : '8px 12px'};border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:${compact ? '9.5px' : '11px'};display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div><span style="color:#64748b;font-weight:700;">In Words:</span> <strong style="color:#0f172a;">${amountWords}</strong></div>
            <span style="color:#047857;font-weight:900;font-size:9.5px;background:#dcfce7;padding:2px 8px;border-radius:999px;white-space:nowrap;">✓ PAID &amp; VERIFIED</span>
          </div>

          <div style="margin-top:${compact ? '7px' : '12px'};display:grid;grid-template-columns:repeat(3,1fr);gap:8px;font-size:${compact ? '9.5px' : '11px'};">
            <div style="padding:${compact ? '5px 8px' : '8px 10px'};border-radius:10px;background:#f1f5f9;border:1px solid #e2e8f0;">
              <div style="color:#64748b;font-size:8.5px;text-transform:uppercase;font-weight:700;">Session Total Fee</div>
              <div style="font-weight:900;color:#0f172a;font-family:monospace;">৳${student.fees.totalFee.toLocaleString()}</div>
            </div>
            <div style="padding:${compact ? '5px 8px' : '8px 10px'};border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;">
              <div style="color:#047857;font-size:8.5px;text-transform:uppercase;font-weight:700;">Cumulative Paid</div>
              <div style="font-weight:900;color:#047857;font-family:monospace;">৳${student.fees.paidAmount.toLocaleString()}</div>
            </div>
            <div style="padding:${compact ? '5px 8px' : '8px 10px'};border-radius:10px;background:${student.fees.balance > 0 ? '#fff1f2' : '#f0fdf4'};border:1px solid ${student.fees.balance > 0 ? '#fecdd3' : '#bbf7d0'};">
              <div style="color:${student.fees.balance > 0 ? '#be123c' : '#15803d'};font-size:8.5px;text-transform:uppercase;font-weight:700;">Remaining Due</div>
              <div style="font-weight:900;color:${student.fees.balance > 0 ? '#be123c' : '#15803d'};font-family:monospace;">৳${student.fees.balance.toLocaleString()}</div>
            </div>
          </div>

          <div style="margin-top:${compact ? '12px' : '22px'};display:flex;align-items:flex-end;justify-content:space-between;gap:12px;font-size:${compact ? '9px' : '10px'};">
            <div style="text-align:center;min-width:130px;">
              <div style="height:${compact ? 22 : 30}px;"></div>
              <div style="border-top:1.5px solid #475569;padding-top:3px;font-weight:800;color:#1e293b;">${transaction.collectedBy || 'Accounts Desk'}</div>
              <div style="color:#64748b;font-size:8.5px;">Authorized Collector</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;color:#64748b;font-size:8.5px;text-align:left;">
              <div style="padding:3px;border-radius:8px;border:1px solid #99f6e4;background:#ffffff;flex-shrink:0;">
                ${buildRealQrSvgString(verifyUrl, compact ? 54 : 68, '#0f172a', '#ffffff')}
              </div>
              <div>
                <div style="font-family:monospace;font-weight:800;color:#0f766e;background:#f0fdfa;padding:2px 7px;border-radius:6px;border:1px solid #99f6e4;display:inline-block;">SCAN TO VERIFY</div>
                <div style="font-family:monospace;font-weight:700;color:#334155;margin-top:2px;">${verifyCode}</div>
                <div style="margin-top:2px;">${adminConfig.printBranding.receiptFooter || 'Computer-generated official money receipt.'}</div>
              </div>
            </div>
            <div style="text-align:center;min-width:140px;">
              ${signatureHtml}
              <div style="border-top:1.5px solid #475569;padding-top:3px;font-weight:800;color:#1e293b;">${adminConfig.printBranding.principalName}</div>
              <div style="color:#64748b;font-size:8.5px;">${adminConfig.printBranding.principalTitle}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const handlePrintPdf = () => {
    if (copyMode === 'pos') {
      printThermalPosSlip(dispatchCtx);
      return;
    }

    const win = window.open('', '_blank', 'width=940,height=1020');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the Receipt PDF.');
      return;
    }

    const bodyHtml =
      copyMode === 'dual'
        ? `${renderReceiptHtmlBlock('Student / Guardian Copy', true)}
           <div style="border-top:1.5px dashed #94a3b8;margin:8px 0 10px;position:relative;text-align:center;">
             <span style="background:#ffffff;padding:0 10px;font-size:8.5px;color:#64748b;font-weight:700;position:relative;top:-7px;letter-spacing:1px;">✂ TEAR ALONG DOTTED LINE — OFFICE RECORD BELOW ✂</span>
           </div>
           ${renderReceiptHtmlBlock('Office / Accounts Copy', true)}`
        : renderReceiptHtmlBlock('Official Money Receipt', false);

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Money Receipt — ${transaction.receiptNo} (${student.name})</title>
          <style>
            @page { size: A4 portrait; margin: 0; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 10mm 11mm;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          ${bodyHtml}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
      <div className="glass-panel w-full max-w-3xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">Official Money Receipt Preview</h3>
              <p className="text-xs text-[var(--text-muted)]">
                {transaction.receiptNo} • {student.name} ({student.admissionNo})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Dual / Single / 80mm POS Slip iOS Capsule Toggle */}
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setCopyMode('dual')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                  copyMode === 'dual'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40 shadow-sm'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Copy className="w-3 h-3" />
                <span>Dual Copy</span>
              </button>
              <button
                type="button"
                onClick={() => setCopyMode('single')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                  copyMode === 'single'
                    ? 'bg-sky-500/15 text-sky-400 border-sky-400/40 shadow-sm'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <FileText className="w-3 h-3" />
                <span>Single A4</span>
              </button>
              <button
                type="button"
                onClick={() => setCopyMode('pos')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                  copyMode === 'pos'
                    ? 'bg-amber-500/20 text-amber-500 border-amber-400/45 shadow-sm'
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Receipt className="w-3 h-3" />
                <span>80mm POS Slip</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)] transition-colors"
              aria-label="Close modal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Visual Preview Body */}
        <div className="p-6 overflow-y-auto ios-scroll flex-1 space-y-5">
          {showEmailPanel && (
            <div className="p-4 rounded-2xl bg-sky-500/[0.07] border border-sky-400/35 space-y-2.5 animate-fade-in">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-sky-400" />
                  <span>Email Official Money Receipt to Student / Guardian</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowEmailPanel(false)}
                  className="text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="student.or.guardian@example.com"
                  className="flex-1 px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-sky-400"
                />
                <button
                  type="button"
                  disabled={emailSending}
                  onClick={() => void handleSendEmail()}
                  className="px-5 py-2 rounded-full text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white inline-flex items-center justify-center gap-1.5 shadow-md disabled:opacity-60"
                >
                  {emailSending ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Mail className="w-3.5 h-3.5" />
                  )}
                  <span>{emailSending ? 'Sending...' : 'Send Branded Email'}</span>
                </button>
              </div>
              {emailStatus && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`font-bold ${
                      emailStatus.type === 'success' ? 'text-emerald-500' : 'text-rose-400'
                    }`}
                  >
                    {emailStatus.text}
                  </span>
                  {emailStatus.fallbackMailto && (
                    <button
                      type="button"
                      onClick={() => openMailtoReceipt(dispatchCtx, emailInput)}
                      className="inline-flex items-center gap-1 text-sky-400 hover:underline font-bold"
                    >
                      <span>Open Email App</span>
                      <ExternalLink className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {copyMode === 'pos' ? (
            /* AUTHENTIC 80mm THERMAL POS SLIP LIVE PREVIEW */
            <div className="mx-auto w-full max-w-[330px] rounded-2xl bg-white text-slate-900 border-2 border-dashed border-slate-300 shadow-xl p-5 font-mono text-[11px] space-y-2.5">
              <div className="text-center space-y-1">
                <h4 className="text-sm font-black uppercase tracking-wide text-slate-900">
                  {schoolSettings.schoolName}
                </h4>
                <p className="text-[10px] text-slate-500">
                  {schoolSettings.address || 'Dhaka, Bangladesh'}
                </p>
                <p className="text-[10px] text-slate-500">
                  EIIN: {schoolSettings.eiin || '134521'}
                  {schoolSettings.phone ? ` • ${schoolSettings.phone}` : ''}
                </p>
                <span className="inline-block mt-1 px-2.5 py-0.5 border-2 border-slate-900 font-black text-[10px] tracking-widest">
                  FEE COUNTER POS SLIP
                </span>
              </div>

              <div className="border-t border-dashed border-slate-400 pt-2 space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Receipt:</span>
                  <strong className="text-slate-900">{transaction.receiptNo}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Date:</span>
                  <strong>{transaction.date}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Session / Term:</span>
                  <strong>
                    {currentSession} • {transaction.month}
                  </strong>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-400 pt-2 space-y-0.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Student:</span>
                  <strong className="text-right">{student.name}</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">ID / Roll:</span>
                  <strong>
                    {student.admissionNo} • #{student.roll}
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Class:</span>
                  <strong>
                    Class {student.class} ({student.section})
                  </strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Medium:</span>
                  <strong>{student.medium || 'Bangla Medium'}</strong>
                </div>
              </div>

              <div className="border-t border-dashed border-slate-400 pt-2 space-y-1">
                <div className="flex justify-between font-black border-b border-slate-900 pb-1 text-[10px] uppercase">
                  <span>Fee Particulars</span>
                  <span>BDT</span>
                </div>
                {lineItems.map((it, idx) => (
                  <div key={`${it.head}-${idx}`} className="flex justify-between">
                    <span className="truncate pr-2">{it.head}</span>
                    <strong className="whitespace-nowrap">৳{it.amount.toLocaleString()}</strong>
                  </div>
                ))}
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Waiver / Disc</span>
                    <strong>-৳{discount.toLocaleString()}</strong>
                  </div>
                )}
                {lateFine > 0 && (
                  <div className="flex justify-between text-rose-700">
                    <span>Late Fine</span>
                    <strong>+৳{lateFine.toLocaleString()}</strong>
                  </div>
                )}
              </div>

              <div className="dark-card-preserve bg-slate-900 text-white px-3 py-2 rounded-lg flex justify-between items-center font-black text-sm">
                <span>NET PAID</span>
                <span>৳{netPaid.toLocaleString()}</span>
              </div>

              <div className="space-y-0.5 text-[10.5px]">
                <div className="flex justify-between">
                  <span className="text-slate-500">Channel:</span>
                  <strong>{transaction.mode}</strong>
                </div>
                {transaction.referenceNo && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Trx / Ref:</span>
                    <strong>{transaction.referenceNo}</strong>
                  </div>
                )}
                <div className="flex justify-between pt-1 border-t border-dashed border-slate-300 font-bold">
                  <span>Remaining Due:</span>
                  <span className={student.fees.balance > 0 ? 'text-rose-600' : 'text-emerald-700'}>
                    ৳{student.fees.balance.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-[10px] text-slate-500">
                  <span>Collector:</span>
                  <span>{transaction.collectedBy || 'Accounts Desk'}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-dashed border-slate-400 flex flex-col items-center gap-1">
                <div className="p-1 border border-slate-900 bg-white">
                  <ScannableQrCode value={verifyUrl} size={64} fgColor="#000000" />
                </div>
                <span className="text-[9px] font-black tracking-wider">SCAN TO VERIFY</span>
                <span className="text-[9px] text-slate-500">** PAID &amp; VERIFIED **</span>
              </div>
            </div>
          ) : (
            <div className="rounded-3xl overflow-hidden border border-teal-500/25 bg-white text-slate-900 shadow-xl">
            {/* Futuristic Banner Header */}
            <div className="dark-card-preserve bg-gradient-to-r from-slate-900 via-teal-800 to-sky-700 text-white p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                {schoolSettings.schoolLogoUrl ? (
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolSettings.schoolName}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/40 bg-white"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-white/15 border-2 border-white/40 flex items-center justify-center font-black text-lg">
                    {schoolSettings.schoolName.charAt(0)}
                  </div>
                )}
                <div>
                  <h4 className="text-base sm:text-lg font-black tracking-tight">{schoolSettings.schoolName}</h4>
                  <p className="text-[11px] text-teal-100/90">
                    EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Education Board'} • Session {currentSession}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-block px-3 py-0.5 rounded-full bg-white/15 border border-white/30 text-[10px] font-bold uppercase tracking-wider">
                  {copyMode === 'dual' ? 'Student + Office Copy' : 'Official Money Receipt'}
                </span>
                <p className="font-mono font-black text-sm text-teal-300 mt-1">{transaction.receiptNo}</p>
                <p className="text-[11px] text-slate-200">{transaction.date}</p>
              </div>
            </div>

            <div className="p-5 space-y-4">
              {/* Student & Channel Summary */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 rounded-2xl bg-gradient-to-br from-slate-50 to-teal-50/60 border border-teal-100 text-xs">
                <div className="space-y-1">
                  <p className="text-slate-500">
                    Student: <strong className="text-slate-900">{student.name}</strong>
                  </p>
                  <p className="text-slate-500">
                    Father: <strong className="text-slate-800">{student.fatherName}</strong>
                  </p>
                  <p className="text-slate-500">
                    Class: <strong className="text-teal-700">Class {student.class} ({student.section}) • Roll {student.roll}</strong>
                  </p>
                </div>
                <div className="space-y-1 sm:text-right">
                  <p className="text-slate-500">
                    Admission ID: <strong className="font-mono text-sky-700">{student.admissionNo}</strong>
                  </p>
                  <div className="flex sm:justify-end items-center gap-1.5">
                    <span className="text-slate-500">Mode:</span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${getPaymentModeBadgeStyle(
                        transaction.mode
                      )}`}
                    >
                      {transaction.mode}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    Trx / Ref: <strong className="font-mono text-slate-800">{transaction.referenceNo || 'COUNTER-VERIFIED'}</strong>
                  </p>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="rounded-2xl overflow-hidden border border-slate-200 text-xs">
                <table className="w-full text-left">
                  <thead className="bg-teal-50 text-teal-800 uppercase text-[10px] font-extrabold">
                    <tr>
                      <th className="py-2.5 px-3 w-12">SL</th>
                      <th className="py-2.5 px-3">Fee Head ({transaction.month})</th>
                      <th className="py-2.5 px-3 text-right">Amount (BDT)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {lineItems.map((item, idx) => (
                      <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/70'}>
                        <td className="py-2.5 px-3 font-bold text-slate-400">0{idx + 1}</td>
                        <td className="py-2.5 px-3 font-bold text-slate-800">{item.head}</td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900">
                          ৳{item.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                    {discount > 0 && (
                      <tr className="bg-emerald-50/70">
                        <td colSpan={2} className="py-2 px-3 text-right font-bold text-emerald-700">
                          Scholarship / Waiver Discount
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-extrabold text-emerald-700">
                          − ৳{discount.toLocaleString()}
                        </td>
                      </tr>
                    )}
                    {lateFine > 0 && (
                      <tr className="bg-rose-50/70">
                        <td colSpan={2} className="py-2 px-3 text-right font-bold text-rose-700">
                          Late Fine
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-extrabold text-rose-700">
                          + ৳{lateFine.toLocaleString()}
                        </td>
                      </tr>
                    )}
                    <tr className="dark-card-preserve bg-gradient-to-r from-slate-900 to-teal-800 text-white">
                      <td colSpan={2} className="py-3 px-4 font-extrabold uppercase tracking-wider text-[11px]">
                        Net Amount Paid
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-black text-base text-teal-300">
                        ৳{netPaid.toLocaleString()}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* In Words & Verified */}
              <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl bg-slate-50 border border-dashed border-slate-300 text-xs">
                <p className="text-slate-600">
                  <strong className="text-slate-800">In Words:</strong> {amountWords}
                </p>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-extrabold text-[10px]">
                  <CheckCircle2 className="w-3 h-3" />
                  PAID &amp; VERIFIED
                </span>
              </div>

              {/* Session Balance Strip */}
              <div className="grid grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-2xl bg-slate-100 border border-slate-200">
                  <span className="text-[10px] font-bold uppercase text-slate-500 block">Session Total</span>
                  <span className="font-mono font-black text-sm text-slate-900">
                    ৳{student.fees.totalFee.toLocaleString()}
                  </span>
                </div>
                <div className="p-3 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold uppercase text-emerald-700 block">Total Paid</span>
                  <span className="font-mono font-black text-sm text-emerald-700">
                    ৳{student.fees.paidAmount.toLocaleString()}
                  </span>
                </div>
                <div
                  className={`p-3 rounded-2xl border ${
                    student.fees.balance > 0
                      ? 'bg-rose-50 border-rose-200'
                      : 'bg-emerald-50 border-emerald-200'
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold uppercase block ${
                      student.fees.balance > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    Remaining Due
                  </span>
                  <span
                    className={`font-mono font-black text-sm ${
                      student.fees.balance > 0 ? 'text-rose-700' : 'text-emerald-700'
                    }`}
                  >
                    ৳{student.fees.balance.toLocaleString()}
                  </span>
                </div>
              </div>

              {/* Scannable Verification QR & Signatures */}
              <div className="pt-2 flex flex-wrap items-end justify-between gap-4 text-[11px] text-slate-600">
                <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-teal-50 border border-teal-200">
                  <div className="p-1 bg-white rounded-xl border border-teal-200 shadow-sm flex-shrink-0">
                    <ScannableQrCode value={verifyUrl} size={56} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center gap-1 text-teal-800 font-mono font-black text-[10.5px]">
                      <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
                      <span>SCAN TO VERIFY RECEIPT</span>
                    </div>
                    <p className="font-mono text-[10px] text-slate-600">{verifyCode}</p>
                    <a
                      href={verifyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] font-bold text-sky-700 hover:underline"
                    >
                      <span>Open Live Verify Page</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
                <div className="text-right">
                  {adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl && (
                    <img
                      src={adminConfig.printBranding.signatureUrl}
                      alt="Principal Signature"
                      className="h-8 object-contain ml-auto mb-1"
                    />
                  )}
                  <p className="font-bold text-slate-800 border-t border-slate-400 pt-1">
                    {adminConfig.printBranding.principalName}
                  </p>
                  <p className="text-[10px] text-slate-500">{adminConfig.printBranding.principalTitle}</p>
                </div>
              </div>
            </div>
          </div>
          )}

          {copyMode !== 'pos' && subtotal !== netPaid && (
            <p className="text-[11px] text-[var(--text-muted)] text-center">
              Gross Fee Subtotal: ৳{subtotal.toLocaleString()} • Net Paid after adjustments: ৳{netPaid.toLocaleString()}
            </p>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleWhatsAppShare}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>WhatsApp</span>
            </button>
            <button
              type="button"
              onClick={() => setShowEmailPanel((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 text-sky-500 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
            >
              <Mail className="w-3.5 h-3.5" />
              <span>Email Receipt</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] transition-all"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handlePrintPdf}
              className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold shadow-lg transition-all ${
                copyMode === 'pos'
                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950 font-black'
                  : 'bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white'
              }`}
            >
              {copyMode === 'pos' ? (
                <Receipt className="w-3.5 h-3.5" />
              ) : (
                <Printer className="w-3.5 h-3.5" />
              )}
              <span>
                {copyMode === 'pos'
                  ? 'Print 80mm POS Slip'
                  : `Print / Save ${copyMode === 'dual' ? 'Dual-Copy ' : ''}Receipt PDF`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
