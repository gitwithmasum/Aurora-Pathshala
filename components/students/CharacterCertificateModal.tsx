'use client';

import React, { useMemo, useState } from 'react';
import { X, Printer, Award, FileCheck2, ShieldCheck } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';

interface Props {
  student: Student;
  isOpen: boolean;
  onClose: () => void;
  defaultMode?: 'character' | 'tc';
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const CharacterCertificateModal: React.FC<Props> = ({
  student,
  isOpen,
  onClose,
  defaultMode = 'character',
}) => {
  const { schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);

  const [docMode, setDocMode] = useState<'character' | 'tc'>(defaultMode);
  const [conductRating, setConductRating] = useState('Exemplary & Good');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().split('T')[0]);
  const [tcReason, setTcReason] = useState('Completion of academic session / Family relocation');
  const [duesCleared, setDuesCleared] = useState(student.fees.balance <= 0 ? 'All Dues Cleared' : 'Balance Pending');

  if (!isOpen) return null;

  const certRef = `${docMode === 'tc' ? 'TC' : 'CC'}-${new Date().getFullYear()}-${student.admissionNo}`;

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=940,height=980');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the Certificate PDF.');
      return;
    }

    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:58px;height:58px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.45);background:#fff;" />`
        : `<div style="width:58px;height:58px;border-radius:50%;background:rgba(255,255,255,0.18);border:2px solid rgba(255,255,255,0.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:22px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const sigHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:36px;object-fit:contain;margin:0 auto 4px;display:block;" />`
        : `<div style="height:30px;"></div>`;

    const isTc = docMode === 'tc';
    const headerGradient = isTc
      ? 'linear-gradient(135deg,#0f172a 0%,#1d4ed8 55%,#0f766e 100%)'
      : 'linear-gradient(135deg,#0f172a 0%,#0f766e 55%,#b45309 100%)';

    const bodyParagraph = isTc
      ? `
        <p style="font-size:13.5px;line-height:1.95;color:#1e293b;text-align:justify;">
          This is to certify that <strong>${student.name}</strong>, son/daughter of <strong>${student.fatherName}</strong> and <strong>${student.motherName}</strong>,
          bearing Admission ID <strong style="font-family:monospace;color:#0369a1;">${student.admissionNo}</strong> (Roll No: <strong>${student.roll}</strong>),
          was a bonafide student of <strong>Class ${student.class} (Section ${student.section}, ${student.medium || 'Bangla Medium'})</strong> during Academic Session <strong>${student.academicSession || currentSession}</strong>.
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:18px 0;padding:14px 16px;border-radius:14px;background:#f8fafc;border:1px solid #cbd5e1;font-size:12px;">
          <div><span style="color:#64748b;">Date of Birth:</span> <strong>${student.dateOfBirth}</strong></div>
          <div><span style="color:#64748b;">Date of Admission:</span> <strong>${student.admissionDate}</strong></div>
          <div><span style="color:#64748b;">Date of Leaving:</span> <strong>${issueDate}</strong></div>
          <div><span style="color:#64748b;">Conduct &amp; Character:</span> <strong style="color:#047857;">${conductRating}</strong></div>
          <div><span style="color:#64748b;">Fee Clearance Status:</span> <strong style="color:${duesCleared === 'All Dues Cleared' ? '#047857' : '#be123c'};">${duesCleared}</strong></div>
          <div><span style="color:#64748b;">Reason for Leaving:</span> <strong>${tcReason}</strong></div>
        </div>
        <p style="font-size:13px;line-height:1.85;color:#334155;">
          The institution has no objection to his/her admission to any recognized educational institution. We wish him/her every success in future academic endeavors.
        </p>
      `
      : `
        <p style="font-size:14px;line-height:2;color:#1e293b;text-align:justify;margin-top:16px;">
          This is to certify that <strong>${student.name}</strong>, son/daughter of <strong>${student.fatherName}</strong> and <strong>${student.motherName}</strong>,
          residing at <em>${student.address}</em>, is/was a bonafide student of this institution in <strong>Class ${student.class} (Section ${student.section})</strong>,
          bearing Admission ID <strong style="font-family:monospace;color:#0f766e;">${student.admissionNo}</strong> and Class Roll <strong>${student.roll}</strong>
          during Academic Session <strong>${student.academicSession || currentSession}</strong>.
        </p>
        <p style="font-size:14px;line-height:2;color:#1e293b;text-align:justify;margin-top:12px;">
          According to the school admission register, his/her date of birth is <strong>${student.dateOfBirth}</strong>.
          To the best of our knowledge, he/she bears a <strong style="color:#047857;">${conductRating}</strong> moral character,
          has demonstrated disciplined conduct, and has never been involved in any activity subversive to the state or institutional discipline.
        </p>
        <p style="font-size:13.5px;line-height:1.9;color:#334155;margin-top:12px;">
          We heartily wish <strong>${student.name}</strong> continued excellence, integrity, and prosperity in all future endeavors.
        </p>
      `;

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>${isTc ? 'Transfer Certificate (TC)' : 'Character Certificate'} — ${student.name}</title>
          <style>
            @page { size: A4; margin: 12mm; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 12px;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Georgia, serif;
              background: #ffffff;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          <div style="border:2.5px solid #0f766e;border-radius:20px;overflow:hidden;background:#ffffff;box-shadow:0 8px 28px rgba(15,23,42,0.08);">
            <div style="background:${headerGradient};color:#ffffff;padding:22px 28px;display:flex;align-items:center;justify-content:space-between;gap:16px;">
              <div style="display:flex;align-items:center;gap:14px;">
                ${logoHtml}
                <div>
                  <div style="font-size:20px;font-weight:900;letter-spacing:-0.3px;">${schoolSettings.schoolName}</div>
                  <div style="font-size:11px;color:#e0f2fe;margin-top:2px;">EIIN: ${schoolSettings.eiin || '134521'} • ${schoolSettings.board || 'Dhaka Education Board'} • Est. ${schoolSettings.establishedYear || '2027'}</div>
                  <div style="font-size:10px;color:#cbd5e1;margin-top:1px;">${schoolSettings.address} • ${schoolSettings.phone}</div>
                </div>
              </div>
              <div style="text-align:right;font-size:10.5px;">
                <div style="font-family:monospace;font-weight:800;color:#fde68a;">REF: ${certRef}</div>
                <div style="color:#e2e8f0;margin-top:2px;">Issued: ${issueDate}</div>
              </div>
            </div>

            <div style="padding:28px 34px;">
              <div style="text-align:center;margin-bottom:20px;">
                <span style="display:inline-block;padding:6px 22px;border-radius:999px;background:${isTc ? '#eff6ff' : '#fef3c7'};color:${isTc ? '#1d4ed8' : '#b45309'};border:1.5px solid ${isTc ? '#93c5fd' : '#fcd34d'};font-size:13px;font-weight:900;letter-spacing:1.4px;text-transform:uppercase;">
                  ${isTc ? 'OFFICIAL TRANSFER CERTIFICATE (T.C.)' : 'CHARACTER CERTIFICATE & TESTIMONIAL'}
                </span>
              </div>

              ${bodyParagraph}

              <div style="margin-top:46px;display:flex;align-items:flex-end;justify-content:space-between;gap:16px;font-size:11px;">
                <div style="text-align:center;min-width:150px;">
                  <div style="height:34px;"></div>
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;color:#1e293b;">Office Registrar</div>
                  <div style="color:#64748b;font-size:9.5px;">Verified Admission Register</div>
                </div>
                <div style="text-align:center;">
                  <div style="padding:5px 12px;border-radius:10px;background:#f0fdfa;border:1px solid #99f6e4;font-family:monospace;font-weight:800;color:#0f766e;font-size:9.5px;">
                    DIGITAL VERIFY • ${certRef}
                  </div>
                </div>
                <div style="text-align:center;min-width:170px;">
                  ${sigHtml}
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;color:#1e293b;">${adminConfig.printBranding.principalName}</div>
                  <div style="color:#64748b;font-size:9.5px;">${adminConfig.printBranding.principalTitle}</div>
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-2xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center">
              {docMode === 'tc' ? <FileCheck2 className="w-4 h-4" /> : <Award className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-base font-black text-[var(--text-main)]">
                {docMode === 'tc' ? 'Transfer Certificate (TC)' : 'Character Certificate / Testimonial'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {student.name} ({student.admissionNo}) • Ref: {certRef}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[11px] font-bold">
              <button
                type="button"
                onClick={() => setDocMode('character')}
                className={`px-3 py-1 rounded-full border transition-all ${
                  docMode === 'character'
                    ? 'bg-amber-500/15 text-amber-400 border-amber-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                Character Cert
              </button>
              <button
                type="button"
                onClick={() => setDocMode('tc')}
                className={`px-3 py-1 rounded-full border transition-all ${
                  docMode === 'tc'
                    ? 'bg-sky-500/15 text-sky-400 border-sky-400/40'
                    : 'border-transparent text-[var(--text-muted)]'
                }`}
              >
                Transfer Cert (TC)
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

        {/* Controls + Preview */}
        <div className="p-6 overflow-y-auto ios-scroll flex-1 space-y-5 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-bold text-[var(--text-muted)] mb-1.5">Conduct Rating</label>
              <GlassSelect
                value={conductRating}
                onChange={setConductRating}
                options={['Exemplary & Good', 'Very Good', 'Good & Disciplined', 'Satisfactory']}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Conduct rating"
              />
            </div>
            <div>
              <label className="block font-bold text-[var(--text-muted)] mb-1.5">
                {docMode === 'tc' ? 'Date of Leaving / Issue' : 'Certificate Issue Date'}
              </label>
              <GlassDatePicker
                value={issueDate}
                onChange={setIssueDate}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Certificate date"
              />
            </div>
            {docMode === 'tc' && (
              <>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1.5">Fee Clearance</label>
                  <GlassSelect
                    value={duesCleared}
                    onChange={setDuesCleared}
                    options={['All Dues Cleared', 'Cleared with Waiver', 'Balance Pending']}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Fee clearance status"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1.5">Reason for Transfer</label>
                  <input
                    type="text"
                    value={tcReason}
                    onChange={(e) => setTcReason(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                  />
                </div>
              </>
            )}
          </div>

          {/* Live Document Preview */}
          <div className="rounded-3xl overflow-hidden bg-white text-slate-900 border border-teal-500/30 shadow-xl">
            <div
              className="p-5 text-white flex items-center justify-between gap-3"
              style={{
                background:
                  docMode === 'tc'
                    ? 'linear-gradient(135deg,#0f172a 0%,#1d4ed8 55%,#0f766e 100%)'
                    : 'linear-gradient(135deg,#0f172a 0%,#0f766e 55%,#b45309 100%)',
              }}
            >
              <div>
                <h4 className="text-base font-black">{schoolSettings.schoolName}</h4>
                <p className="text-[11px] text-sky-100">
                  EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Education Board'}
                </p>
              </div>
              <div className="text-right font-mono text-[11px]">
                <p className="text-amber-200 font-bold">{certRef}</p>
                <p className="text-slate-200">{issueDate}</p>
              </div>
            </div>

            <div className="p-6 space-y-4 leading-relaxed">
              <div className="text-center">
                <span
                  className={`inline-block px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-widest border ${
                    docMode === 'tc'
                      ? 'bg-blue-50 text-blue-700 border-blue-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  {docMode === 'tc' ? 'Official Transfer Certificate (TC)' : 'Character Certificate'}
                </span>
              </div>

              <p className="text-slate-700 text-justify">
                This is to certify that <strong className="text-slate-900">{student.name}</strong>, son/daughter of{' '}
                <strong>{student.fatherName}</strong> and <strong>{student.motherName}</strong>, Admission ID{' '}
                <strong className="font-mono text-teal-700">{student.admissionNo}</strong> (Class{' '}
                <strong>
                  {student.class} ({student.section})
                </strong>
                , Roll <strong>{student.roll}</strong>), studied at this institution during Session{' '}
                <strong>{student.academicSession || currentSession}</strong>.
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Conduct: {conductRating}
                </span>
                <span className="font-bold text-slate-700">
                  Signatory: {adminConfig.printBranding.principalName}
                </span>
              </div>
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
            Close
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print / Save {docMode === 'tc' ? 'TC' : 'Certificate'} PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
