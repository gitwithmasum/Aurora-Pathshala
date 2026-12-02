'use client';

import React, { useMemo } from 'react';
import { X, Printer, CheckCircle2, Clock } from 'lucide-react';
import { SchoolSettings } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { FinanceTransaction } from './finance-store';

interface VoucherPrintModalProps {
  tx: FinanceTransaction | null;
  schoolSettings: SchoolSettings;
  currentSession: string;
  onClose: () => void;
}

function esc(val: string): string {
  return val
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const VoucherPrintModal: React.FC<VoucherPrintModalProps> = ({
  tx,
  schoolSettings,
  currentSession,
  onClose,
}) => {
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);
  if (!tx) return null;

  const isIncome = tx.type === 'income';

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=820,height=920');
    if (!win) {
      window.print();
      return;
    }

    const logo =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" style="width:62px;height:62px;border-radius:50%;object-fit:cover;border:2px solid #087e83;" />`
        : `<div style="width:58px;height:58px;border-radius:50%;background:#087e83;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;">${esc(
            schoolSettings.schoolName.slice(0, 2).toUpperCase()
          )}</div>`;

    const sig =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" style="max-height:46px;max-width:140px;object-fit:contain;margin:0 auto 4px;" />`
        : `<div style="height:34px;"></div>`;

    const billImg = tx.receiptImageUrl
      ? `<div style="margin-top:20px;text-align:center;"><p style="font-size:11px;color:#64748b;margin-bottom:8px;">Attached Supporting Bill / Receipt</p><img src="${tx.receiptImageUrl}" style="max-width:100%;max-height:280px;border-radius:10px;border:1px solid #cbd5e1;" /></div>`
      : '';

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>${esc(tx.ref)} — ${esc(schoolSettings.schoolName)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:32px; background:#fff; }
  .sheet { max-width: 720px; margin:0 auto; border:1px solid #cbd5e1; border-radius:18px; padding:32px 36px; }
  .head { display:flex; align-items:center; justify-content:space-between; border-bottom:2px solid #087e83; padding-bottom:16px; margin-bottom:22px; }
  .left { display:flex; align-items:center; gap:14px; }
  .badge { display:inline-block; padding:4px 12px; border-radius:999px; font-size:11px; font-weight:800; background:${
    isIncome ? '#dcfce7;color:#15803d;' : '#ffe4e6;color:#be123c;'
  } }
  .grid { display:grid; grid-template-columns:1fr 1fr; gap:10px 20px; background:#f8fafc; padding:16px; border-radius:12px; border:1px solid #e2e8f0; font-size:12px; margin-bottom:20px; }
  .amount-box { text-align:center; padding:18px; border-radius:14px; background:${
    isIncome ? '#ecfdf5;border:1px solid #a7f3d0;' : '#fff1f2;border:1px solid #fecdd3;'
  } margin-bottom:18px; }
  .foot { display:flex; justify-content:space-between; align-items:flex-end; margin-top:46px; padding-top:14px; border-top:1px solid #e2e8f0; }
  .sig { text-align:center; min-width:170px; }
  .sig-line { border-top:1px solid #334155; padding-top:5px; font-weight:800; font-size:12px; }
  @media print { body { padding:0; } .sheet { border:none; } }
</style></head><body>
  <div class="sheet">
    <div class="head">
      <div class="left">${logo}<div><h1 style="margin:0;font-size:20px;font-weight:900;">${esc(
      schoolSettings.schoolName
    )}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">${esc(schoolSettings.address)} • EIIN: ${esc(
      schoolSettings.eiin || '134521'
    )}</p></div></div>
      <div style="text-align:right;"><span class="badge">${
        isIncome ? 'INCOME RECEIPT VOUCHER' : 'PAYMENT EXPENSE VOUCHER'
      }</span><div style="font-family:monospace;font-weight:900;font-size:13px;margin-top:6px;">${esc(
      tx.ref
    )}</div></div>
    </div>
    <div class="grid">
      <div><strong>Date:</strong> ${esc(tx.date)}</div>
      <div><strong>Session:</strong> ${esc(currentSession)}</div>
      <div><strong>Category:</strong> ${esc(tx.category)}</div>
      <div><strong>Payment Channel:</strong> ${esc(tx.paymentMode)}</div>
      <div><strong>${isIncome ? 'Received From' : 'Paid To'}:</strong> ${esc(tx.payeeOrSource)}</div>
      <div><strong>Status:</strong> ${esc(tx.status)}</div>
    </div>
    <div style="margin-bottom:18px;font-size:13px;"><strong>Particulars / Description:</strong><p style="margin:6px 0 0;color:#334155;line-height:1.6;">${esc(
      tx.title
    )}${tx.notes ? `<br/><span style="font-size:11.5px;color:#64748b;">Note: ${esc(tx.notes)}</span>` : ''}</p></div>
    <div class="amount-box">
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#475569;">Total Voucher Amount (BDT)</div>
      <div style="font-size:28px;font-weight:900;font-family:monospace;color:${
        isIncome ? '#047857' : '#be123c'
      };margin-top:4px;">${isIncome ? '+' : '-'}৳${tx.amount.toLocaleString()}</div>
    </div>
    ${billImg}
    <div class="foot">
      <div class="sig"><div style="height:34px;"></div><div class="sig-line">Accounts Officer</div><div style="font-size:10px;color:#64748b;">Prepared & Checked</div></div>
      <div class="sig">${sig}<div class="sig-line">${esc(
      printBranding.principalName
    )}</div><div style="font-size:10px;color:#64748b;">${esc(printBranding.principalTitle)}</div></div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-7 space-y-5 border border-[var(--border-strong)] shadow-2xl">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">Official Voucher Preview</h3>
            <p className="text-xs text-[var(--text-muted)]">
              {tx.ref} • Auto-branded with School Logo & Principal Signature
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Paper Voucher */}
        <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-7 border border-slate-200 shadow-xl space-y-5 text-xs">
          <div className="flex items-center justify-between gap-4 pb-4 border-b-2 border-teal-700">
            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-teal-700/35 bg-teal-700 text-white flex items-center justify-center font-black text-base flex-shrink-0">
                {printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={schoolSettings.schoolLogoUrl} alt="" className="w-full h-full object-cover bg-white" />
                ) : (
                  schoolSettings.schoolName.slice(0, 2).toUpperCase()
                )}
              </div>
              <div>
                <h4 className="text-base font-black text-slate-900">{schoolSettings.schoolName}</h4>
                <p className="text-[11px] text-slate-600">{schoolSettings.address}</p>
                <p className="text-[10px] font-mono text-teal-800 font-bold">
                  EIIN: {schoolSettings.eiin || '134521'} • Session {currentSession}
                </p>
              </div>
            </div>

            <div className="text-right">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                  isIncome ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                }`}
              >
                {isIncome ? 'Income Voucher' : 'Expense Voucher'}
              </span>
              <p className="font-mono font-black text-sm text-slate-900 mt-1">{tx.ref}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
            <div><span className="text-slate-500">Date:</span> <strong className="ml-1 font-mono">{tx.date}</strong></div>
            <div><span className="text-slate-500">Category:</span> <strong className="ml-1">{tx.category}</strong></div>
            <div><span className="text-slate-500">{isIncome ? 'Received From:' : 'Paid To:'}</span> <strong className="ml-1">{tx.payeeOrSource}</strong></div>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-500">Status:</span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  tx.status === 'Approved' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                }`}
              >
                {tx.status === 'Approved' ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                <span>{tx.status}</span>
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <p className="text-[10.5px] font-bold uppercase text-slate-500">Description</p>
            <p className="text-sm font-bold text-slate-900">{tx.title}</p>
            {tx.notes && <p className="text-xs text-slate-600">{tx.notes}</p>}
          </div>

          <div
            className={`p-4 rounded-2xl border text-center ${
              isIncome ? 'bg-emerald-50 border-emerald-200' : 'bg-rose-50 border-rose-200'
            }`}
          >
            <span className="text-[10px] uppercase font-bold text-slate-500 block">
              Voucher Amount ({tx.paymentMode})
            </span>
            <p
              className={`text-2xl font-black font-mono mt-1 ${
                isIncome ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isIncome ? '+' : '-'}৳{tx.amount.toLocaleString()}
            </p>
          </div>

          {tx.receiptImageUrl && (
            <div className="space-y-1.5">
              <p className="text-[10.5px] font-bold text-slate-500">Attached Bill / Cash Memo</p>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={tx.receiptImageUrl}
                alt="Supporting Bill"
                className="w-full max-h-56 object-contain rounded-2xl border border-slate-200 bg-slate-50"
              />
            </div>
          )}

          <div className="flex items-end justify-between gap-4 pt-5 border-t border-slate-200">
            <div className="text-center min-w-[140px]">
              <div className="h-8" />
              <div className="border-t border-slate-400 pt-1">
                <p className="text-[11px] font-black text-slate-900">Accounts Officer</p>
                <p className="text-[9.5px] text-slate-500">Prepared & Checked</p>
              </div>
            </div>
            <div className="text-center min-w-[160px]">
              {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={printBranding.signatureUrl} alt="" className="h-10 mx-auto object-contain mb-1" />
              ) : (
                <div className="h-8" />
              )}
              <div className="border-t border-slate-400 pt-1">
                <p className="text-[11px] font-black text-slate-900">{printBranding.principalName}</p>
                <p className="text-[9.5px] text-slate-500">{printBranding.principalTitle}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
