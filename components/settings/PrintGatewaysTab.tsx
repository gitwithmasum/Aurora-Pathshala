'use client';

import React, { useRef, useState } from 'react';
import {
  Printer,
  Upload,
  X,
  CreditCard,
  MessageSquare,
  CheckCircle2,
  FileSignature,
} from 'lucide-react';
import {
  PrintBrandingConfig,
  PaymentGatewayConfig,
  compressImageFile,
} from './admin-store';

interface PrintGatewaysTabProps {
  schoolName: string;
  currentSession: string;
  printBranding: PrintBrandingConfig;
  gateways: PaymentGatewayConfig;
  onUpdatePrintBranding: (next: PrintBrandingConfig, logDetail: string) => void;
  onUpdateGateways: (next: PaymentGatewayConfig, logDetail: string) => void;
}

export const PrintGatewaysTab: React.FC<PrintGatewaysTabProps> = ({
  schoolName,
  currentSession,
  printBranding,
  gateways,
  onUpdatePrintBranding,
  onUpdateGateways,
}) => {
  const sigInputRef = useRef<HTMLInputElement>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashSaved = (msg: string) => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2200);
  };

  const handleSignatureUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const dataUrl = await compressImageFile(file, 420, 160, 0.9, true);
      onUpdatePrintBranding(
        { ...printBranding, signatureUrl: dataUrl },
        'Uploaded Principal digital signature for receipts & marksheets.'
      );
      flashSaved('Signature uploaded');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fade-in">
      {/* LEFT (6 cols): DOCUMENT & PRINT BRANDING */}
      <div className="xl:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-teal-500/15 border border-teal-400/30 flex items-center justify-center text-teal-400">
              <Printer className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">
                Document & Print Branding
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                ID cards, fee receipts, admit cards & academic transcripts
              </p>
            </div>
          </div>
          {savedNotice && (
            <span className="text-[10.5px] font-bold text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </span>
          )}
        </div>

        {/* Principal Signature Upload + Live Mini Signature Block */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileSignature className="w-4 h-4 text-teal-400" />
              <span className="font-bold text-[var(--text-main)]">Principal Digital Signature</span>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                ref={sigInputRef}
                type="file"
                accept="image/*"
                onChange={handleSignatureUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => sigInputRef.current?.click()}
                className="px-2.5 py-1 rounded-xl bg-teal-500/15 text-teal-400 hover:bg-teal-500 hover:text-white font-bold text-[10px] flex items-center gap-1 transition-all"
              >
                <Upload className="w-3 h-3" />
                <span>{printBranding.signatureUrl ? 'Replace' : 'Upload PNG'}</span>
              </button>
              {printBranding.signatureUrl && (
                <button
                  type="button"
                  onClick={() =>
                    onUpdatePrintBranding(
                      { ...printBranding, signatureUrl: '' },
                      'Removed Principal digital signature.'
                    )
                  }
                  className="p-1 rounded-xl text-[var(--text-muted)] hover:text-rose-400"
                  title="Remove signature"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Live Print Footer Preview */}
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] p-3.5 bg-black/5 dark:bg-white/[0.03] flex items-end justify-between gap-4">
            <div className="space-y-1 min-w-0">
              <p className="text-[10px] font-mono text-teal-400 font-bold">
                {printBranding.receiptPrefix}2026-001 • {schoolName}
              </p>
              <p className="text-[10px] text-[var(--text-muted)] italic line-clamp-2">
                {printBranding.receiptFooter}
              </p>
            </div>
            <div className="text-center flex-shrink-0 min-w-[115px]">
              <div className="h-9 flex items-end justify-center mb-1">
                {printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={printBranding.signatureUrl}
                    alt="Principal Signature"
                    className="max-h-9 max-w-[110px] object-contain"
                  />
                ) : (
                  <span className="font-serif italic text-sm text-[var(--text-muted)] opacity-60">
                    Signature
                  </span>
                )}
              </div>
              <div className="border-t border-[var(--border-subtle)] pt-1">
                <p className="text-[10px] font-bold text-[var(--text-main)] leading-tight">
                  {printBranding.principalName}
                </p>
                <p className="text-[9px] text-[var(--text-muted)]">{printBranding.principalTitle}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Print Text Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Principal Name</label>
            <input
              type="text"
              value={printBranding.principalName}
              onChange={(e) =>
                onUpdatePrintBranding(
                  { ...printBranding, principalName: e.target.value },
                  'Updated Principal name on print documents.'
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Receipt Number Prefix</label>
            <input
              type="text"
              value={printBranding.receiptPrefix}
              onChange={(e) =>
                onUpdatePrintBranding(
                  { ...printBranding, receiptPrefix: e.target.value },
                  `Changed receipt prefix to "${e.target.value}".`
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-teal-400 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Fee Receipt Footer Note</label>
            <input
              type="text"
              value={printBranding.receiptFooter}
              onChange={(e) =>
                onUpdatePrintBranding(
                  { ...printBranding, receiptFooter: e.target.value },
                  'Updated official fee receipt footer note.'
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-teal-400"
            />
          </div>
        </div>

        {/* Document Branding iOS Toggles */}
        <div className="space-y-2 pt-1">
          {[
            {
              key: 'showLogoOnDocs' as const,
              label: 'Print School Logo on Receipts & ID Cards',
              color: 'text-emerald-400',
            },
            {
              key: 'showWatermark' as const,
              label: 'Show Subtle Watermark on Marksheets & Admit Cards',
              color: 'text-sky-400',
            },
            {
              key: 'autoIncludeSignature' as const,
              label: 'Auto-Attach Principal Signature on Official Slips',
              color: 'text-teal-400',
            },
          ].map((item) => {
            const checked = printBranding[item.key];
            return (
              <div
                key={item.key}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <span className={`font-semibold text-[11.5px] ${checked ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>
                  {item.label}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={checked}
                  onClick={() =>
                    onUpdatePrintBranding(
                      { ...printBranding, [item.key]: !checked },
                      `${!checked ? 'Enabled' : 'Disabled'} "${item.label}".`
                    )
                  }
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 rounded-full transition-colors cursor-pointer ${
                    checked ? 'bg-emerald-500' : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      checked ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT (6 cols): BANGLADESH PAYMENT GATEWAYS & SMS/WHATSAPP */}
      <div className="xl:col-span-6 space-y-5 text-xs">
        {/* Payment Gateways Card */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-full bg-pink-500/15 border border-pink-400/30 flex items-center justify-center text-pink-400">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">
                Bangladesh Payment Gateways (BDT ৳)
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Online tuition fee collection via bKash, Nagad & SSLCommerz
              </p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[360px] overflow-y-auto ios-scroll pr-1.5">
            {/* bKash */}
            <div className="p-3.5 rounded-2xl border border-pink-500/25 bg-[var(--bg-card)] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-pink-500 shadow-[0_0_8px_#ec4899]" />
                  <span className="font-black text-pink-400">bKash Merchant</span>
                  <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-pink-500/15 text-pink-300 font-bold">
                    {gateways.bkashMode}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={gateways.bkashEnabled}
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, bkashEnabled: !gateways.bkashEnabled },
                      `${!gateways.bkashEnabled ? 'Enabled' : 'Disabled'} bKash Merchant gateway.`
                    )
                  }
                  className={`relative inline-flex h-6 w-11 rounded-full transition-colors cursor-pointer ${
                    gateways.bkashEnabled ? 'bg-pink-500' : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      gateways.bkashEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={gateways.bkashMerchant}
                  onChange={(e) =>
                    onUpdateGateways(
                      { ...gateways, bkashMerchant: e.target.value },
                      'Updated bKash merchant number.'
                    )
                  }
                  placeholder="Merchant Wallet Number"
                  className="flex-1 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, bkashMode: gateways.bkashMode === 'Sandbox' ? 'Live' : 'Sandbox' },
                      `Switched bKash mode to ${gateways.bkashMode === 'Sandbox' ? 'Live' : 'Sandbox'}.`
                    )
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] text-[10px] font-bold text-[var(--text-muted)] hover:text-pink-400"
                >
                  Toggle {gateways.bkashMode === 'Sandbox' ? 'Live' : 'Sandbox'}
                </button>
              </div>
            </div>

            {/* Nagad */}
            <div className="p-3.5 rounded-2xl border border-orange-500/25 bg-[var(--bg-card)] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-orange-500 shadow-[0_0_8px_#f97316]" />
                  <span className="font-black text-orange-400">Nagad Merchant</span>
                  <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-300 font-bold">
                    {gateways.nagadMode}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={gateways.nagadEnabled}
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, nagadEnabled: !gateways.nagadEnabled },
                      `${!gateways.nagadEnabled ? 'Enabled' : 'Disabled'} Nagad Merchant gateway.`
                    )
                  }
                  className={`relative inline-flex h-6 w-11 rounded-full transition-colors cursor-pointer ${
                    gateways.nagadEnabled ? 'bg-orange-500' : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      gateways.nagadEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={gateways.nagadMerchant}
                  onChange={(e) =>
                    onUpdateGateways(
                      { ...gateways, nagadMerchant: e.target.value },
                      'Updated Nagad merchant number.'
                    )
                  }
                  placeholder="Nagad Merchant Number"
                  className="flex-1 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono text-[11px]"
                />
                <button
                  type="button"
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, nagadMode: gateways.nagadMode === 'Sandbox' ? 'Live' : 'Sandbox' },
                      `Switched Nagad mode to ${gateways.nagadMode === 'Sandbox' ? 'Live' : 'Sandbox'}.`
                    )
                  }
                  className="px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] text-[10px] font-bold text-[var(--text-muted)] hover:text-orange-400"
                >
                  Toggle {gateways.nagadMode === 'Sandbox' ? 'Live' : 'Sandbox'}
                </button>
              </div>
            </div>

            {/* SSLCommerz */}
            <div className="p-3.5 rounded-2xl border border-sky-500/25 bg-[var(--bg-card)] space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-sky-400 shadow-[0_0_8px_#38bdf8]" />
                  <span className="font-black text-sky-400">SSLCommerz Cards & NetBanking</span>
                  <span className="text-[9.5px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 font-bold">
                    {gateways.sslMode}
                  </span>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={gateways.sslEnabled}
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, sslEnabled: !gateways.sslEnabled },
                      `${!gateways.sslEnabled ? 'Enabled' : 'Disabled'} SSLCommerz gateway.`
                    )
                  }
                  className={`relative inline-flex h-6 w-11 rounded-full transition-colors cursor-pointer ${
                    gateways.sslEnabled ? 'bg-sky-500' : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform mt-0.5 ${
                      gateways.sslEnabled ? 'translate-x-5' : 'translate-x-0.5'
                    }`}
                  />
                </button>
              </div>
              <input
                type="text"
                value={gateways.sslStoreId}
                onChange={(e) =>
                  onUpdateGateways(
                    { ...gateways, sslStoreId: e.target.value },
                    'Updated SSLCommerz Store ID.'
                  )
                }
                placeholder="SSLCommerz Store ID"
                className="w-full px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono text-[11px]"
              />
            </div>
          </div>
        </div>

        {/* SMS & WhatsApp Alerts Card */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <MessageSquare className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">
                SMS & WhatsApp Guardian Alerts
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Automated notifications for dues, absences & exam results
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {[
              { key: 'whatsappEnabled' as const, label: 'WhatsApp Bridge', color: 'text-emerald-400' },
              { key: 'smsFeeReminder' as const, label: 'Fee Due Alerts', color: 'text-amber-400' },
              { key: 'smsAbsentAlert' as const, label: 'Absentee SMS', color: 'text-rose-400' },
              { key: 'smsResultAlert' as const, label: 'Result Publish SMS', color: 'text-sky-400' },
            ].map((item) => {
              const active = gateways[item.key];
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    onUpdateGateways(
                      { ...gateways, [item.key]: !active },
                      `${!active ? 'Enabled' : 'Disabled'} ${item.label}.`
                    )
                  }
                  className={`p-2.5 rounded-2xl border text-left flex items-center justify-between transition-all ${
                    active
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] opacity-75'
                  }`}
                >
                  <span className={`font-bold text-[11px] ${active ? item.color : 'text-[var(--text-muted)]'}`}>
                    {item.label}
                  </span>
                  <span
                    className={`w-2 h-2 rounded-full ${
                      active ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]' : 'bg-slate-400'
                    }`}
                  />
                </button>
              );
            })}
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-[11px] text-[var(--text-main)]">
                Fee Reminder Template
              </label>
              <span className="text-[10px] font-mono text-cyan-400">
                {'{student_name}'} {'{amount}'} {'{session}'}
              </span>
            </div>
            <textarea
              rows={2}
              value={gateways.feeReminderTemplate}
              onChange={(e) =>
                onUpdateGateways(
                  { ...gateways, feeReminderTemplate: e.target.value },
                  'Updated Fee Due SMS/WhatsApp message template.'
                )
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-[11px] leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
            <p className="text-[10px] text-[var(--text-muted)]">
              Preview: <span className="text-emerald-400/90">{gateways.feeReminderTemplate.replace('{student_name}', 'Raj Kumar').replace('{amount}', '2,500').replace('{session}', currentSession)}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
