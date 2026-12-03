'use client';

import React, { useMemo, useState } from 'react';
import { X, Printer, IdCard, ShieldCheck, FlipHorizontal2 } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';

interface Props {
  student?: Student;
  students?: Student[];
  isOpen: boolean;
  onClose: () => void;
}

export const StudentIdCardModal: React.FC<Props> = ({
  student,
  students: bulkStudents,
  isOpen,
  onClose,
}) => {
  const { schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);
  const [sidePreview, setSidePreview] = useState<'both' | 'front'>('both');

  const cardList = useMemo(() => {
    if (bulkStudents && bulkStudents.length > 0) return bulkStudents;
    return student ? [student] : [];
  }, [bulkStudents, student]);

  if (!isOpen || cardList.length === 0) return null;

  const previewStudent = cardList[0];

  const renderCardPairHtml = (st: Student, includeBack: boolean) => {
    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:34px;height:34px;border-radius:50%;object-fit:cover;border:1.5px solid rgba(255,255,255,0.5);background:#fff;" />`
        : `<div style="width:34px;height:34px;border-radius:50%;background:rgba(255,255,255,0.18);border:1.5px solid rgba(255,255,255,0.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:14px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const sigHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:20px;object-fit:contain;margin-left:auto;display:block;" />`
        : `<div style="font-family:Georgia,serif;font-style:italic;color:#fde68a;font-size:11px;">${adminConfig.printBranding.principalName}</div>`;

    const verifyCode = `ID-${st.admissionNo}-${currentSession.replace(/[^0-9]/g, '').slice(0, 4)}`;

    const frontHtml = `
      <div style="width:325px;border-radius:16px;overflow:hidden;border:1.5px solid #0f766e;background:linear-gradient(145deg,#0f172a 0%,#0f766e 58%,#0369a1 100%);color:#ffffff;box-shadow:0 8px 22px rgba(15,23,42,0.18);">
        <div style="padding:11px 14px;border-bottom:1px solid rgba(255,255,255,0.16);display:flex;align-items:center;gap:10px;">
          ${logoHtml}
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;font-weight:900;letter-spacing:-0.2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${schoolSettings.schoolName}</div>
            <div style="font-size:8.5px;color:#bae6fd;">EIIN: ${schoolSettings.eiin || '134521'} • Session ${st.academicSession || currentSession}</div>
          </div>
          <span style="padding:2px 7px;border-radius:999px;background:rgba(16,185,129,0.25);border:1px solid rgba(110,231,183,0.45);font-size:8px;font-weight:800;color:#6ee7b7;">STUDENT ID</span>
        </div>

        <div style="padding:12px 14px;display:flex;gap:12px;align-items:center;">
          <img src="${st.photoUrl}" alt="${st.name}" style="width:74px;height:90px;border-radius:12px;object-fit:cover;border:2px solid #5eead4;background:#1e293b;flex-shrink:0;" />
          <div style="flex:1;min-width:0;font-size:9.5px;line-height:1.45;">
            <div style="font-size:12.5px;font-weight:900;color:#ffffff;margin-bottom:2px;">${st.name}</div>
            <div style="font-family:monospace;font-weight:800;color:#5eead4;font-size:10px;">ID: ${st.admissionNo}</div>
            <div style="color:#e2e8f0;">Class <strong>${st.class} (${st.section})</strong> • Roll <strong>${st.roll}</strong></div>
            <div style="color:#cbd5e1;">${st.medium || 'Bangla Medium'} • ${st.shift || 'Morning'} Shift</div>
            <div style="margin-top:4px;display:flex;gap:5px;flex-wrap:wrap;">
              <span style="padding:1px 7px;border-radius:999px;background:rgba(244,63,94,0.22);border:1px solid rgba(251,113,133,0.45);color:#fda4af;font-weight:800;font-size:8.5px;">Blood: ${st.bloodGroup || 'B+'}</span>
              <span style="padding:1px 7px;border-radius:999px;background:rgba(255,255,255,0.14);color:#f8fafc;font-weight:700;font-size:8.5px;">DOB: ${st.dateOfBirth}</span>
            </div>
          </div>
        </div>

        <div style="padding:8px 14px;background:rgba(2,6,23,0.35);border-top:1px solid rgba(255,255,255,0.14);display:flex;align-items:flex-end;justify-content:space-between;font-size:8.5px;">
          <div>
            <div style="font-family:monospace;letter-spacing:1.5px;color:#94a3b8;font-size:8px;">|||| || ||| |||| ||</div>
            <div style="font-family:monospace;font-weight:800;color:#7dd3fc;">${verifyCode}</div>
          </div>
          <div style="text-align:right;">
            ${sigHtml}
            <div style="color:#cbd5e1;font-size:7.5px;border-top:1px solid rgba(255,255,255,0.3);padding-top:2px;margin-top:2px;">${adminConfig.printBranding.principalTitle}</div>
          </div>
        </div>
      </div>
    `;

    const backHtml = `
      <div style="width:325px;border-radius:16px;overflow:hidden;border:1.5px solid #cbd5e1;background:linear-gradient(145deg,#f8fafc 0%,#f0fdfa 100%);color:#0f172a;box-shadow:0 8px 22px rgba(15,23,42,0.10);display:flex;flex-direction:column;justify-content:space-between;">
        <div style="padding:10px 14px;background:linear-gradient(90deg,#0f172a,#0f766e);color:#fff;font-size:9.5px;font-weight:800;display:flex;justify-content:space-between;align-items:center;">
          <span>EMERGENCY &amp; GUARDIAN DETAILS</span>
          <span style="font-family:monospace;color:#5eead4;">${st.admissionNo}</span>
        </div>

        <div style="padding:11px 14px;font-size:9.5px;line-height:1.55;">
          <div><span style="color:#64748b;">Father:</span> <strong>${st.fatherName}</strong></div>
          <div><span style="color:#64748b;">Mother:</span> <strong>${st.motherName}</strong></div>
          <div><span style="color:#64748b;">Emergency Phone:</span> <strong style="font-family:monospace;color:#be123c;">${st.emergencyContact || st.contact}</strong></div>
          <div><span style="color:#64748b;">Address:</span> <strong>${st.address}</strong></div>
          ${st.transportRoute ? `<div><span style="color:#64748b;">Transport:</span> <strong style="color:#0369a1;">${st.transportRoute}</strong></div>` : ''}
        </div>

        <div style="padding:8px 14px;background:#ecfeff;border-top:1px dashed #99f6e4;font-size:8px;color:#0f766e;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <div>
            <strong>If found, please return to:</strong><br/>
            ${schoolSettings.schoolName} • ${schoolSettings.phone}
          </div>
          <div style="padding:4px 7px;border-radius:8px;background:#ffffff;border:1px solid #5eead4;font-family:monospace;font-weight:900;color:#0f172a;font-size:8px;white-space:nowrap;">
            VALID ${currentSession}
          </div>
        </div>
      </div>
    `;

    return `
      <div style="display:flex;flex-wrap:wrap;gap:14px;margin-bottom:16px;page-break-inside:avoid;justify-content:center;">
        ${frontHtml}
        ${includeBack ? backHtml : ''}
      </div>
    `;
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=940,height=960');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the ID Card PDF.');
      return;
    }

    const cardsHtml = cardList
      .map((st) => renderCardPairHtml(st, sidePreview === 'both'))
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Student ID ${cardList.length > 1 ? `Cards (${cardList.length})` : `Card — ${previewStudent.name}`}</title>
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
            }
          </style>
        </head>
        <body>
          ${cardsHtml}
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
      <div className="glass-panel w-full max-w-3xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
              <IdCard className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                Smart Student ID Card{cardList.length > 1 ? `s (${cardList.length})` : ''}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {cardList.length > 1
                  ? `Bulk A4 print sheet • Showing preview of ${previewStudent.name}`
                  : `${previewStudent.name} (${previewStudent.admissionNo}) • Class ${previewStudent.class} (${previewStudent.section})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setSidePreview('both')}
                className={`px-3 py-1 rounded-full flex items-center gap-1 border transition-all ${
                  sidePreview === 'both'
                    ? 'bg-sky-500/15 text-sky-400 border-sky-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                <FlipHorizontal2 className="w-3 h-3" />
                <span>Front + Back</span>
              </button>
              <button
                type="button"
                onClick={() => setSidePreview('front')}
                className={`px-3 py-1 rounded-full border transition-all ${
                  sidePreview === 'front'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                Front Only
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Live Card Preview */}
        <div className="p-6 overflow-y-auto ios-scroll flex-1">
          <div className="flex flex-wrap items-stretch justify-center gap-5">
            {/* FRONT CARD */}
            <div
              className="w-full max-w-[340px] rounded-3xl overflow-hidden text-white shadow-2xl border border-teal-400/40 flex flex-col justify-between"
              style={{
                background: 'linear-gradient(145deg, #0f172a 0%, #0f766e 58%, #0369a1 100%)',
              }}
            >
              <div className="p-4 border-b border-white/15 flex items-center gap-3">
                {schoolSettings.schoolLogoUrl ? (
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolSettings.schoolName}
                    className="w-9 h-9 rounded-full object-cover border border-white/50 bg-white"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-full bg-white/15 border border-white/40 flex items-center justify-center font-black text-sm">
                    {schoolSettings.schoolName.charAt(0)}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-black truncate">{schoolSettings.schoolName}</p>
                  <p className="text-[10px] text-sky-200">
                    EIIN: {schoolSettings.eiin || '134521'} • {previewStudent.academicSession || currentSession}
                  </p>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-emerald-400/20 text-emerald-300 border border-emerald-300/40">
                  ID CARD
                </span>
              </div>

              <div className="p-4 flex items-center gap-3.5">
                <img
                  src={previewStudent.photoUrl}
                  alt={previewStudent.name}
                  className="w-20 h-24 rounded-2xl object-cover ring-2 ring-teal-300 flex-shrink-0 bg-slate-800"
                />
                <div className="space-y-1 text-[11px] min-w-0">
                  <h4 className="font-black text-sm text-white truncate">{previewStudent.name}</h4>
                  <p className="font-mono font-bold text-teal-300">ID: {previewStudent.admissionNo}</p>
                  <p className="text-slate-100">
                    Class <strong>{previewStudent.class} ({previewStudent.section})</strong> • Roll{' '}
                    <strong>{previewStudent.roll}</strong>
                  </p>
                  <p className="text-[10px] text-slate-300">
                    {previewStudent.medium || 'Bangla Medium'} • {previewStudent.shift || 'Morning'}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-rose-500/25 text-rose-200 border border-rose-400/40">
                      Blood: {previewStudent.bloodGroup || 'B+'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-semibold bg-white/15 text-white">
                      {previewStudent.dateOfBirth}
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-4 py-2.5 bg-slate-950/35 border-t border-white/15 flex items-end justify-between text-[9.5px]">
                <div>
                  <p className="font-mono tracking-widest text-slate-400 text-[8px]">|||| || ||| |||| ||</p>
                  <p className="font-mono font-bold text-sky-300 flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    {previewStudent.admissionNo}-VERIFIED
                  </p>
                </div>
                <div className="text-right">
                  {adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl ? (
                    <img
                      src={adminConfig.printBranding.signatureUrl}
                      alt="Principal Signature"
                      className="h-5 object-contain ml-auto"
                    />
                  ) : (
                    <p className="font-serif italic text-amber-200 text-xs">
                      {adminConfig.printBranding.principalName}
                    </p>
                  )}
                  <p className="text-[8px] text-slate-300 border-t border-white/30 pt-0.5 mt-0.5">
                    {adminConfig.printBranding.principalTitle}
                  </p>
                </div>
              </div>
            </div>

            {/* BACK CARD */}
            {sidePreview === 'both' && (
              <div className="w-full max-w-[340px] rounded-3xl overflow-hidden bg-gradient-to-br from-slate-50 to-teal-50 text-slate-900 shadow-xl border border-teal-200 flex flex-col justify-between">
                <div className="px-4 py-3 bg-gradient-to-r from-slate-900 to-teal-800 text-white text-[10px] font-extrabold flex items-center justify-between">
                  <span>EMERGENCY &amp; GUARDIAN DETAILS</span>
                  <span className="font-mono text-teal-300">{previewStudent.admissionNo}</span>
                </div>
                <div className="p-4 space-y-1.5 text-[11px]">
                  <p>
                    <span className="text-slate-500">Father:</span>{' '}
                    <strong className="text-slate-900">{previewStudent.fatherName}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Mother:</span>{' '}
                    <strong className="text-slate-900">{previewStudent.motherName}</strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Emergency Phone:</span>{' '}
                    <strong className="font-mono text-rose-700">
                      {previewStudent.emergencyContact || previewStudent.contact}
                    </strong>
                  </p>
                  <p>
                    <span className="text-slate-500">Address:</span>{' '}
                    <strong className="text-slate-800">{previewStudent.address}</strong>
                  </p>
                  {previewStudent.transportRoute && (
                    <p>
                      <span className="text-slate-500">Transport:</span>{' '}
                      <strong className="text-sky-700">{previewStudent.transportRoute}</strong>
                    </p>
                  )}
                </div>
                <div className="px-4 py-3 bg-teal-50 border-t border-dashed border-teal-200 text-[9.5px] text-teal-800 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold">If found, please return to:</p>
                    <p className="text-slate-600">
                      {schoolSettings.schoolName} • {schoolSettings.phone}
                    </p>
                  </div>
                  <span className="px-2 py-1 rounded-lg bg-white border border-teal-300 font-mono font-black text-[9px] text-slate-900 whitespace-nowrap">
                    VALID {currentSession}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>
              Print / Save {cardList.length > 1 ? `${cardList.length} ID Cards` : 'ID Card'} PDF
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
