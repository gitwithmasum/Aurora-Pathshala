'use client';

import React, { useMemo, useState } from 'react';
import { X, Printer, FileWarning, Smartphone, Building2, Calendar } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { numberToWordsBDT } from '@/components/fees/fees-store';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  students: Student[];
}

export const ChallanPrintModal: React.FC<Props> = ({ isOpen, onClose, students }) => {
  const { schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);

  const defaultDueDate = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  }, []);

  const [dueDate, setDueDate] = useState(defaultDueDate);
  const [note, setNote] = useState(
    'Please clear the pending dues before the due date to avoid late payment charges and ensure uninterrupted exam admit card issuance.'
  );

  if (!isOpen || students.length === 0) return null;

  const totalDueSum = students.reduce((acc, s) => acc + s.fees.balance, 0);

  const handlePrintChallans = () => {
    const win = window.open('', '_blank', 'width=940,height=1000');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the Due Notice PDF.');
      return;
    }

    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:42px;height:42px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.4);background:#fff;" />`
        : `<div style="width:42px;height:42px;border-radius:50%;background:rgba(255,255,255,0.16);border:2px solid rgba(255,255,255,0.4);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:17px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const signatureHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:26px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="height:22px;"></div>`;

    const bkashStr = adminConfig.gateways.bkashEnabled
      ? `bKash Merchant: ${adminConfig.gateways.bkashMerchant || '017XX-XXXXXX'}`
      : '';
    const nagadStr = adminConfig.gateways.nagadEnabled
      ? `Nagad Merchant: ${adminConfig.gateways.nagadMerchant || '018XX-XXXXXX'}`
      : '';

    const slipsHtml = students
      .map(
        (s, idx) => `
        <div class="slip" style="border:1.5px solid #fda4af;border-radius:16px;overflow:hidden;background:#ffffff;margin-bottom:14px;page-break-inside:avoid;">
          <div style="background:linear-gradient(135deg,#0f172a 0%,#9f1239 58%,#ea580c 100%);color:#ffffff;padding:12px 18px;display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <div style="display:flex;align-items:center;gap:12px;">
              ${logoHtml}
              <div>
                <div style="font-size:15px;font-weight:900;">${schoolSettings.schoolName}</div>
                <div style="font-size:10px;color:#ffe4e6;">EIIN: ${schoolSettings.eiin || '134521'} • ${schoolSettings.board || 'Dhaka Education Board'} • Session ${currentSession}</div>
              </div>
            </div>
            <div style="text-align:right;">
              <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.35);font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;">OFFICIAL FEE DUE NOTICE / CHALLAN</span>
              <div style="font-size:11px;font-weight:800;margin-top:4px;color:#fde68a;">Pay By: ${dueDate}</div>
            </div>
          </div>

          <div style="padding:14px 18px;">
            <div style="display:grid;grid-template-columns:1.3fr 1fr;gap:10px;padding:10px 12px;border-radius:12px;background:#fff1f2;border:1px solid #fecdd3;font-size:11px;margin-bottom:12px;">
              <div style="display:grid;gap:3px;">
                <div><span style="color:#64748b;">Student:</span> <strong style="color:#0f172a;">${s.name}</strong></div>
                <div><span style="color:#64748b;">Father's Name:</span> <strong style="color:#334155;">${s.fatherName}</strong></div>
                <div><span style="color:#64748b;">Class &amp; Roll:</span> <strong style="color:#9f1239;">Class ${s.class} (${s.section}) • Roll ${s.roll}</strong></div>
              </div>
              <div style="display:grid;gap:3px;text-align:right;">
                <div><span style="color:#64748b;">Admission ID:</span> <strong style="font-family:monospace;color:#0284c7;">${s.admissionNo}</strong></div>
                <div><span style="color:#64748b;">Guardian Phone:</span> <strong style="font-family:monospace;">${s.contact}</strong></div>
                <div><span style="color:#64748b;">Challan Ref:</span> <strong style="font-family:monospace;">CH-${currentSession.replace(/[^0-9]/g, '').slice(0, 4)}-${String(idx + 1).padStart(3, '0')}</strong></div>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-bottom:10px;font-size:11px;">
              <div style="padding:8px 10px;border-radius:10px;background:#f8fafc;border:1px solid #e2e8f0;">
                <div style="font-size:9px;text-transform:uppercase;color:#64748b;font-weight:700;">Total Session Fee</div>
                <div style="font-family:monospace;font-size:14px;font-weight:900;color:#0f172a;">৳${s.fees.totalFee.toLocaleString()}</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#ecfdf5;border:1px solid #a7f3d0;">
                <div style="font-size:9px;text-transform:uppercase;color:#047857;font-weight:700;">Paid So Far</div>
                <div style="font-family:monospace;font-size:14px;font-weight:900;color:#047857;">৳${s.fees.paidAmount.toLocaleString()}</div>
              </div>
              <div style="padding:8px 10px;border-radius:10px;background:#fff1f2;border:1.5px solid #fb7185;">
                <div style="font-size:9px;text-transform:uppercase;color:#be123c;font-weight:800;">Payable Balance Due</div>
                <div style="font-family:monospace;font-size:15px;font-weight:900;color:#be123c;">৳${s.fees.balance.toLocaleString()}</div>
              </div>
            </div>

            <div style="padding:7px 10px;border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:10px;margin-bottom:10px;">
              <strong>Payable in Words:</strong> ${numberToWordsBDT(s.fees.balance)}
            </div>

            <div style="display:grid;grid-template-columns:1.4fr 1fr;gap:12px;align-items:end;font-size:10px;">
              <div style="padding:8px 10px;border-radius:10px;background:#f0fdfa;border:1px solid #99f6e4;color:#0f766e;">
                <div style="font-weight:800;margin-bottom:3px;">Approved Payment Channels:</div>
                <div>${[bkashStr, nagadStr, 'School Accounts Counter (Cash/Bank)'].filter(Boolean).join(' • ')}</div>
                <div style="color:#475569;margin-top:4px;font-style:italic;">${note}</div>
              </div>
              <div style="text-align:center;">
                ${signatureHtml}
                <div style="border-top:1.5px solid #475569;padding-top:3px;font-weight:800;color:#1e293b;">${adminConfig.printBranding.principalName}</div>
                <div style="color:#64748b;font-size:8.5px;">${adminConfig.printBranding.principalTitle}</div>
              </div>
            </div>
          </div>
        </div>
      `
      )
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Fee Due Notices (${students.length} ${students.length === 1 ? 'Student' : 'Students'})</title>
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
              padding: 10px;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          ${slipsHtml}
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-2xl max-h-[90vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-400/30 text-rose-400 flex items-center justify-center">
              <FileWarning className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                Fee Payment Slip &amp; Due Notice PDF
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {students.length} {students.length === 1 ? 'student' : 'students'} • Combined Due: ৳
                {totalDueSum.toLocaleString()}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
            aria-label="Close due notice preview"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto ios-scroll flex-1 space-y-5">
          {/* Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-rose-400" />
                <span>Payment Deadline</span>
              </label>
              <GlassDatePicker
                value={dueDate}
                onChange={setDueDate}
                ariaLabel="Select due deadline"
                className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold"
              />
            </div>
            <div className="p-3.5 rounded-2xl bg-[var(--bg-card)]/70 border border-[var(--border-subtle)] text-xs space-y-1">
              <p className="font-bold text-[var(--text-main)] flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-teal-400" />
                <span>Synced Gateways (Admin Settings)</span>
              </p>
              <p className="text-[11px] text-[var(--text-muted)]">
                bKash: {adminConfig.gateways.bkashMerchant || 'Configured'} • Nagad:{' '}
                {adminConfig.gateways.nagadMerchant || 'Configured'}
              </p>
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-1.5">
              Notice Note to Guardians
            </label>
            <textarea
              rows={2}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>

          {/* Preview List */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
              <Building2 className="w-3.5 h-3.5" />
              <span>Queued Payment Slips ({students.length})</span>
            </p>
            <div className="space-y-2.5 max-h-60 overflow-y-auto ios-scroll pr-1">
              {students.map((s) => (
                <div
                  key={s.id}
                  className="px-4 py-3 rounded-2xl bg-[var(--bg-card)]/70 border border-rose-400/25 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-xs font-extrabold text-[var(--text-main)]">
                      {s.name}{' '}
                      <span className="font-mono text-[11px] text-[var(--primary)]">
                        ({s.admissionNo})
                      </span>
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)]">
                      Class {s.class} ({s.section}) • Roll {s.roll} • {s.contact}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] font-bold uppercase text-rose-400 block">Due</span>
                    <span className="font-mono font-black text-sm text-rose-400">
                      ৳{s.fees.balance.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handlePrintChallans}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25 transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              Print / Save {students.length} Due {students.length === 1 ? 'Notice' : 'Notices'} PDF
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
