'use client';

import React, { useMemo } from 'react';
import { X, Printer } from 'lucide-react';
import { NoticeItem, SchoolSettings } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';

interface OfficialNoticePrintModalProps {
  notice: NoticeItem | null;
  schoolSettings: SchoolSettings;
  currentSession: string;
  onClose: () => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export const OfficialNoticePrintModal: React.FC<OfficialNoticePrintModalProps> = ({
  notice,
  schoolSettings,
  currentSession,
  onClose,
}) => {
  const printBranding = useMemo(() => loadAdminConfig().printBranding, []);

  if (!notice) return null;

  const refCode = `NTC-${notice.date.replace(/-/g, '').slice(0, 8)}-${notice.id.slice(-3).toUpperCase()}`;

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=850,height=1000');
    if (!win) {
      window.print();
      return;
    }

    const logoMarkup =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="School Logo" style="width:74px;height:74px;border-radius:50%;object-fit:cover;border:2px solid #087e83;" />`
        : `<div style="width:68px;height:68px;border-radius:50%;background:#087e83;color:#fff;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;">${escapeHtml(
            schoolSettings.schoolName.slice(0, 2).toUpperCase()
          )}</div>`;

    const signatureMarkup =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${printBranding.signatureUrl}" alt="Signature" style="max-height:54px;max-width:160px;object-fit:contain;margin:0 auto 6px;" />`
        : `<div style="height:44px;"></div>`;

    const attachmentMarkup =
      notice.attachmentUrl && notice.attachmentType === 'image'
        ? `<div style="margin-top:24px;text-align:center;"><img src="${notice.attachmentUrl}" alt="Attachment" style="max-width:100%;max-height:360px;border-radius:12px;border:1px solid #cbd5e1;" /></div>`
        : '';

    win.document.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(notice.title)} — ${escapeHtml(schoolSettings.schoolName)}</title>
  <style>
    body { font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif; color: #0f172a; margin: 0; padding: 36px; background: #fff; }
    .sheet { max-width: 760px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 18px; padding: 40px 44px; position: relative; }
    .header { display: flex; align-items: center; gap: 20px; border-bottom: 2px solid #087e83; padding-bottom: 20px; margin-bottom: 24px; }
    .school-name { font-size: 24px; font-weight: 900; margin: 0; color: #0f172a; }
    .school-meta { font-size: 12px; color: #475569; margin: 4px 0 0; }
    .ref-row { display: flex; justify-content: space-between; font-size: 12px; color: #475569; margin-bottom: 24px; font-family: monospace; }
    .badge { display: inline-block; padding: 4px 14px; border-radius: 999px; background: #e6f7f7; color: #087e83; font-size: 11px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; margin-bottom: 12px; }
    .title { font-size: 20px; font-weight: 800; margin: 0 0 16px; color: #0f172a; }
    .content { font-size: 14px; line-height: 1.85; color: #1e293b; white-space: pre-wrap; }
    .meta-tags { margin-top: 22px; font-size: 12px; color: #475569; background: #f8fafc; padding: 10px 14px; border-radius: 10px; border: 1px solid #e2e8f0; }
    .footer { display: flex; justify-content: space-between; align-items: flex-end; margin-top: 52px; padding-top: 16px; border-top: 1px solid #e2e8f0; }
    .sig { text-align: center; min-width: 190px; }
    .sig-line { border-top: 1px solid #334155; padding-top: 6px; font-size: 13px; font-weight: 800; }
    .sig-role { font-size: 11px; color: #64748b; }
    @media print { body { padding: 0; } .sheet { border: none; padding: 16px; } }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      ${logoMarkup}
      <div>
        <h1 class="school-name">${escapeHtml(schoolSettings.schoolName)}</h1>
        <p class="school-meta">${escapeHtml(schoolSettings.address)} • ${escapeHtml(schoolSettings.phone)}</p>
        <p class="school-meta">EIIN: ${escapeHtml(schoolSettings.eiin || '134521')} • ${escapeHtml(schoolSettings.board || 'Dhaka Board')} • Session ${escapeHtml(currentSession)}</p>
      </div>
    </div>
    <div class="ref-row">
      <span>Ref: ${escapeHtml(refCode)}</span>
      <span>Date: ${escapeHtml(notice.date)}${notice.validUntil ? ` • Valid Until: ${escapeHtml(notice.validUntil)}` : ''}</span>
    </div>
    <div style="text-align:center;">
      <span class="badge">Official Notice • ${escapeHtml(notice.category || 'Circular')}</span>
    </div>
    <h2 class="title">${escapeHtml(notice.title)}</h2>
    <div class="content">${escapeHtml(notice.content)}</div>
    ${attachmentMarkup}
    <div class="meta-tags">
      <strong>Audience:</strong> ${escapeHtml(String(notice.targetRole))} &nbsp;|&nbsp;
      <strong>Medium:</strong> ${escapeHtml(notice.targetMedium || 'All Mediums')} &nbsp;|&nbsp;
      <strong>Class:</strong> ${escapeHtml(notice.targetClass || 'All Classes')}
    </div>
    <div class="footer">
      <div style="font-size:11px;color:#64748b;max-width:340px;">${escapeHtml(printBranding.receiptFooter)}</div>
      <div class="sig">
        ${signatureMarkup}
        <div class="sig-line">${escapeHtml(printBranding.principalName)}</div>
        <div class="sig-role">${escapeHtml(printBranding.principalTitle)}</div>
      </div>
    </div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-7 space-y-5 border border-[var(--border-strong)] shadow-2xl">
        {/* Top Modal Controls */}
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">Official Circular Preview</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Auto-branded with School Logo, EIIN & Principal Signature from Admin Settings
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Crisp Paper Preview */}
        <div className="bg-white text-slate-900 rounded-3xl p-6 sm:p-8 shadow-xl space-y-6 border border-slate-200">
          {/* Letterhead */}
          <div className="flex items-center gap-4 pb-5 border-b-2 border-teal-700">
            <div className="w-16 h-16 rounded-full overflow-hidden border-2 border-teal-700/40 bg-teal-700 text-white flex items-center justify-center font-black text-xl flex-shrink-0">
              {printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={schoolSettings.schoolLogoUrl}
                  alt={schoolSettings.schoolName}
                  className="w-full h-full object-cover bg-white"
                />
              ) : (
                schoolSettings.schoolName.slice(0, 2).toUpperCase()
              )}
            </div>
            <div className="min-w-0">
              <h4 className="text-xl font-black text-slate-900 leading-tight">
                {schoolSettings.schoolName}
              </h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {schoolSettings.address} • {schoolSettings.phone}
              </p>
              <p className="text-[11px] font-mono text-teal-800 font-semibold mt-0.5">
                EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Board'} • Session {currentSession}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span>Ref: {refCode}</span>
            <span>
              Date: {notice.date}
              {notice.validUntil ? ` • Valid Until: ${notice.validUntil}` : ''}
            </span>
          </div>

          <div className="text-center">
            <span className="inline-block px-3.5 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 text-[10px] font-black uppercase tracking-widest">
              Official Notice • {notice.category || 'Circular'}
            </span>
          </div>

          <div className="space-y-3">
            <h5 className="text-lg font-black text-slate-900">{notice.title}</h5>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{notice.content}</p>
          </div>

          {notice.attachmentUrl && notice.attachmentType === 'image' && (
            <div className="pt-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={notice.attachmentUrl}
                alt={notice.attachmentName || 'Notice Attachment'}
                className="w-full max-h-64 object-contain rounded-2xl border border-slate-200 bg-slate-50"
              />
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[11px] text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
            <span><strong>Audience:</strong> {notice.targetRole}</span>
            <span><strong>Medium:</strong> {notice.targetMedium || 'All Mediums'}</span>
            <span><strong>Class:</strong> {notice.targetClass || 'All Classes'}</span>
          </div>

          {/* Signature Footer */}
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 pt-6 border-t border-slate-200">
            <p className="text-[11px] text-slate-500 italic max-w-xs">{printBranding.receiptFooter}</p>
            <div className="text-center min-w-[170px] self-end">
              <div className="h-12 flex items-end justify-center mb-1">
                {printBranding.autoIncludeSignature && printBranding.signatureUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={printBranding.signatureUrl}
                    alt="Principal Signature"
                    className="max-h-12 max-w-[150px] object-contain"
                  />
                ) : (
                  <span className="font-serif italic text-slate-400 text-sm">Authorized Sign</span>
                )}
              </div>
              <div className="border-t border-slate-400 pt-1">
                <p className="text-xs font-black text-slate-900">{printBranding.principalName}</p>
                <p className="text-[10px] text-slate-500">{printBranding.principalTitle}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
