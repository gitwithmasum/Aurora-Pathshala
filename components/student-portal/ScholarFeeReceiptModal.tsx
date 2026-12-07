'use client';

import React from 'react';
import { X, Printer, CheckCircle2, ShieldCheck } from 'lucide-react';
import { FeeTransaction, SchoolSettings, Student } from '@/types';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildVerifyUrl } from '@/lib/qr-code';

interface ScholarFeeReceiptModalProps {
  transaction: FeeTransaction | null;
  onClose: () => void;
  scholar: Student;
  schoolSettings: SchoolSettings;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
}

export const ScholarFeeReceiptModal: React.FC<ScholarFeeReceiptModalProps> = ({
  transaction,
  onClose,
  scholar,
  schoolSettings,
  schoolCode,
  schoolName,
  currentSession,
}) => {
  if (!transaction) return null;

  const verifyUrl = buildVerifyUrl({
    type: 'receipt',
    schoolCode,
    ref: transaction.receiptNo || transaction.id,
  });

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-xl my-auto rounded-[28px] overflow-hidden bg-white text-slate-900 shadow-2xl border border-slate-200">
        {/* Top Action Bar */}
        <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 text-xs font-black">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Official Money Receipt</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print Receipt</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              aria-label="Close Money Receipt"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Money Receipt */}
        <div className="p-6 space-y-5 bg-white">
          <div className="rounded-2xl overflow-hidden border border-emerald-900/20">
            <div className="bg-[#063D3A] text-white px-5 py-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {schoolSettings.schoolLogoUrl && (
                  <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-amber-400 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={schoolSettings.schoolLogoUrl}
                      alt={schoolName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="min-w-0">
                  <h2 className="text-base font-black uppercase truncate text-white">
                    {schoolName}
                  </h2>
                  <p className="text-[10.5px] text-amber-300 font-bold">
                    Official Student Fee Money Receipt
                  </p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-200 text-[10px] font-black uppercase flex-shrink-0">
                {transaction.status}
              </span>
            </div>
            <div className="h-1 bg-amber-500" />
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">Receipt No</p>
              <p className="font-mono font-black text-slate-900 mt-0.5">{transaction.receiptNo}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-500">Payment Date</p>
              <p className="font-mono font-bold text-slate-900 mt-0.5">{transaction.date}</p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">Student Name</p>
              <p className="font-black text-slate-900 mt-0.5">{scholar.name}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-500">ID / Class</p>
              <p className="font-mono font-bold text-slate-900 mt-0.5">
                {scholar.admissionNo} • Cls {scholar.class} ({scholar.section})
              </p>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase text-slate-500">Session</p>
              <p className="font-bold text-slate-800 mt-0.5">{currentSession}</p>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold uppercase text-slate-500">Payment Mode</p>
              <p className="font-bold text-slate-800 mt-0.5">
                {transaction.mode}
                {transaction.referenceNo ? ` (${transaction.referenceNo})` : ''}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="bg-slate-100 px-4 py-2 text-[11px] font-black uppercase text-slate-600 flex justify-between">
              <span>Fee Particular</span>
              <span>Amount (BDT)</span>
            </div>
            <div className="px-4 py-3 text-xs flex justify-between items-center border-t border-slate-200">
              <div>
                <p className="font-black text-slate-900">{transaction.feeType}</p>
                <p className="text-[10.5px] text-slate-500">Billing Period: {transaction.month}</p>
              </div>
              <p className="font-mono font-black text-slate-900">
                ৳{Number(transaction.amount || transaction.paid).toLocaleString()}
              </p>
            </div>
            <div className="px-4 py-3 bg-emerald-50 border-t border-emerald-200 flex justify-between items-center">
              <span className="text-xs font-black text-emerald-900 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Total Paid Amount
              </span>
              <span className="text-lg font-mono font-black text-emerald-700">
                ৳{Number(transaction.paid).toLocaleString()}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200">
            <div className="text-[10.5px] text-slate-500 space-y-1">
              <p className="font-bold text-slate-700">Anti-Forgery QR Verification</p>
              <p>Scan the QR code to verify this receipt directly against official school records.</p>
              <p className="text-[10px] font-mono">
                School Code: {schoolCode} • Electronically Generated
              </p>
            </div>
            <div className="flex flex-col items-center gap-1 p-2 rounded-xl border border-slate-200 bg-white flex-shrink-0">
              <ScannableQrCode value={verifyUrl} size={72} />
              <span className="text-[8.5px] font-mono font-bold text-slate-500">VERIFIED</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
