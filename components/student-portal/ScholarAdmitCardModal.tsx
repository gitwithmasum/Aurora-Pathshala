'use client';

import React from 'react';
import { X, Printer, ShieldCheck, Calendar, Clock, MapPin } from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { ExamRoutineSlot } from '@/components/academics/academics-store';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';

interface ScholarAdmitCardModalProps {
  open: boolean;
  onClose: () => void;
  scholar: Student;
  schoolSettings: SchoolSettings;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
  exam: ExamRecord | null;
  routineSlots: ExamRoutineSlot[];
}

function escapeHtml(val?: string | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const ScholarAdmitCardModal: React.FC<ScholarAdmitCardModalProps> = ({
  open,
  onClose,
  scholar,
  schoolSettings,
  schoolCode,
  schoolName,
  currentSession,
  exam,
  routineSlots,
}) => {
  if (!open) return null;

  const verifyUrl = buildVerifyUrl({
    type: 'student',
    schoolCode,
    ref: scholar.admissionNo,
  });

  /**
   * Opens a clean standalone A4 print window with `@page { margin: 0 }`
   * so Chrome/Edge NEVER print `https://...vercel.app` or `Aurora Pathshala`
   * in the page margins, and preserves full Royal Emerald & Gold colors.
   */
  const handlePrintAdmitCard = () => {
    if (typeof window === 'undefined') return;
    const qrSvg = buildRealQrSvgString(verifyUrl, 80, '#0f172a', '#ffffff');
    const examTitle = exam
      ? `${exam.name} (${exam.academicSession})`
      : `Session ${currentSession} Examination`;

    const logoHtml = schoolSettings.schoolLogoUrl
      ? `<div style="width:56px;height:56px;border-radius:14px;overflow:hidden;border:2px solid #f59e0b;background:rgba(255,255,255,0.1);flex-shrink:0;"><img src="${escapeHtml(
          schoolSettings.schoolLogoUrl
        )}" alt="${escapeHtml(schoolName)}" style="width:100%;height:100%;object-fit:cover;display:block;" /></div>`
      : '';

    const scheduleHtml =
      routineSlots.length === 0
        ? `<div style="padding:18px;border-radius:14px;background:#f8fafc;border:1.5px dashed #cbd5e1;text-align:center;font-size:12px;color:#64748b;">Detailed subject schedule will appear automatically once published by the Exam Controller.</div>`
        : `<div style="border-radius:14px;overflow:hidden;border:1px solid #cbd5e1;">
            <table style="width:100%;border-collapse:collapse;font-size:12px;text-align:left;">
              <thead>
                <tr style="background:#063D3A;color:#ffffff;">
                  <th style="padding:9px 12px;font-weight:800;">Date</th>
                  <th style="padding:9px 12px;font-weight:800;">Subject</th>
                  <th style="padding:9px 12px;font-weight:800;">Time Slot</th>
                  <th style="padding:9px 12px;font-weight:800;">Room / Hall</th>
                  <th style="padding:9px 12px;font-weight:800;text-align:right;">Marks</th>
                </tr>
              </thead>
              <tbody>
                ${routineSlots
                  .map(
                    (slot, idx) => `
                  <tr style="background:${idx % 2 === 1 ? '#f8fafc' : '#ffffff'};border-top:1px solid #e2e8f0;">
                    <td style="padding:8px 12px;font-family:ui-monospace,monospace;font-weight:700;color:#334155;white-space:nowrap;">${escapeHtml(
                      slot.date
                    )}</td>
                    <td style="padding:8px 12px;font-weight:800;color:#0f172a;">${escapeHtml(
                      slot.subjectName
                    )} <span style="font-size:10.5px;font-family:ui-monospace,monospace;color:#64748b;">(${escapeHtml(
                      slot.subjectCode
                    )})</span></td>
                    <td style="padding:8px 12px;color:#475569;white-space:nowrap;">${escapeHtml(
                      slot.timeSlot
                    )}</td>
                    <td style="padding:8px 12px;color:#334155;">${escapeHtml(slot.room)}${
                      slot.building ? ` (${escapeHtml(slot.building)})` : ''
                    }</td>
                    <td style="padding:8px 12px;text-align:right;font-family:ui-monospace,monospace;font-weight:800;color:#0f172a;">${escapeHtml(
                      String(slot.fullMarks)
                    )}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`;

    const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(schoolName)} — Admit Card</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body {
      margin: 0;
      padding: 16mm 14mm;
      background: #ffffff;
      color: #0f172a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .sheet {
      max-width: 740px;
      margin: 0 auto;
      border-radius: 22px;
      border: 1.5px solid #cbd5e1;
      padding: 24px;
      background: #ffffff;
    }
  </style>
</head>
<body>
  <div class="sheet">
    <!-- School Banner -->
    <div style="border-radius:16px;overflow:hidden;border:1px solid rgba(6,61,58,0.25);margin-bottom:18px;">
      <div style="background:#063D3A;color:#ffffff;padding:18px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
        <div style="display:flex;align-items:center;gap:14px;min-width:0;">
          ${logoHtml}
          <div>
            <h1 style="margin:0;font-size:20px;font-weight:900;letter-spacing:0.3px;text-transform:uppercase;color:#ffffff;">${escapeHtml(
              schoolName
            )}</h1>
            <p style="margin:3px 0 0;font-size:11.5px;font-weight:700;color:#fcd34d;">${escapeHtml(
              schoolSettings.address || 'Official Examination Authority'
            )}</p>
            <p style="margin:3px 0 0;font-size:10px;font-family:ui-monospace,monospace;color:#d1fae5;">EIIN: ${escapeHtml(
              schoolSettings.eiin || '—'
            )} • ${escapeHtml(schoolSettings.board || 'Dhaka Board')} • Session ${escapeHtml(
      currentSession
    )}</p>
          </div>
        </div>
        <div style="padding:7px 16px;border-radius:999px;background:#f59e0b;color:#0f172a;font-size:11.5px;font-weight:900;letter-spacing:0.8px;text-transform:uppercase;white-space:nowrap;">
          ADMIT CARD
        </div>
      </div>
      <div style="height:4px;background:#f59e0b;"></div>
    </div>

    <!-- Candidate Profile + QR -->
    <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:16px;border-radius:16px;background:#f8fafc;border:1px solid #e2e8f0;margin-bottom:18px;">
      <div style="display:flex;align-items:center;gap:16px;min-width:0;flex:1;">
        <div style="width:82px;height:96px;border-radius:12px;overflow:hidden;border:2px solid #063D3A;background:#e2e8f0;flex-shrink:0;">
          <img src="${escapeHtml(scholar.photoUrl)}" alt="${escapeHtml(
      scholar.name
    )}" style="width:100%;height:100%;object-fit:cover;display:block;" />
        </div>
        <div style="min-width:0;flex:1;">
          <div style="font-size:10.5px;font-weight:900;letter-spacing:0.6px;text-transform:uppercase;color:#047857;">${escapeHtml(
            examTitle
          )}</div>
          <div style="font-size:18px;font-weight:900;color:#0f172a;margin:3px 0 8px;">${escapeHtml(
            scholar.name
          )}</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px 16px;font-size:11.5px;color:#475569;">
            <div><strong style="color:#0f172a;">Student ID:</strong> <span style="font-family:ui-monospace,monospace;font-weight:800;">${escapeHtml(
              scholar.admissionNo
            )}</span></div>
            <div><strong style="color:#0f172a;">Roll No:</strong> #${escapeHtml(
              scholar.roll
            )}</div>
            <div><strong style="color:#0f172a;">Class:</strong> ${escapeHtml(
              scholar.class
            )} (${escapeHtml(scholar.section)})</div>
            <div><strong style="color:#0f172a;">Shift:</strong> ${escapeHtml(
              scholar.shift || 'Morning'
            )}</div>
            <div style="grid-column:span 2;"><strong style="color:#0f172a;">Guardian:</strong> ${escapeHtml(
              scholar.guardianName || scholar.fatherName
            )}</div>
          </div>
        </div>
      </div>

      <div style="display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border-radius:12px;background:#ffffff;border:1px solid #cbd5e1;flex-shrink:0;">
        ${qrSvg}
        <span style="font-size:8.5px;font-family:ui-monospace,monospace;font-weight:800;color:#475569;">SCAN TO VERIFY</span>
      </div>
    </div>

    <!-- Schedule -->
    <div style="margin-bottom:22px;">
      <div style="font-size:11px;font-weight:900;letter-spacing:0.7px;text-transform:uppercase;color:#334155;margin-bottom:8px;">
        Examination Schedule (${routineSlots.length} Papers)
      </div>
      ${scheduleHtml}
    </div>

    <!-- Instructions & Signatures -->
    <div style="padding-top:14px;border-top:1px solid #e2e8f0;display:flex;align-items:flex-end;justify-content:space-between;gap:20px;">
      <ul style="margin:0;padding-left:18px;font-size:10.5px;color:#475569;line-height:1.65;">
        <li>Bring this printed Admit Card and your Student Smart ID to every examination hall.</li>
        <li>Arrive at your assigned room at least 15 minutes prior to the scheduled start time.</li>
        <li>Electronic devices or unauthorized notes are strictly prohibited inside the exam hall.</li>
      </ul>
      <div style="display:flex;gap:28px;flex-shrink:0;padding-top:26px;">
        <div style="text-align:center;">
          <div style="width:110px;border-bottom:1px solid #64748b;margin-bottom:4px;"></div>
          <div style="font-size:10px;font-weight:800;color:#334155;">Exam Controller</div>
        </div>
        <div style="text-align:center;">
          <div style="width:110px;border-bottom:1px solid #64748b;margin-bottom:4px;"></div>
          <div style="font-size:10px;font-weight:800;color:#334155;">Principal / Head</div>
        </div>
      </div>
    </div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 250); };</script>
</body>
</html>`;

    const popup = window.open('', '_blank', 'width=860,height=920');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    } else {
      window.print();
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-5 bg-slate-950/75 backdrop-blur-md overflow-y-auto">
      <div className="w-full max-w-3xl my-auto rounded-[28px] overflow-hidden bg-white text-slate-900 shadow-2xl border border-slate-200">
        {/* Top Action Bar (hidden on print) */}
        <div className="px-5 py-3 bg-slate-900 text-white flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 text-xs font-black">
            <ShieldCheck className="w-4 h-4 text-amber-400" />
            <span>Official QR-Verified Exam Admit Card</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintAdmitCard}
              className="px-3.5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              aria-label="Close Admit Card"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Official Royal Emerald & Gold Admit Card */}
        <div className="p-5 sm:p-7 space-y-5 bg-white">
          {/* Header Crest */}
          <div className="rounded-2xl overflow-hidden border border-emerald-900/20">
            <div className="bg-[#063D3A] text-white px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 text-center sm:text-left">
                {schoolSettings.schoolLogoUrl && (
                  <div className="w-14 h-14 rounded-2xl overflow-hidden border-2 border-amber-400 bg-white/10 flex-shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={schoolSettings.schoolLogoUrl}
                      alt={schoolName}
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div>
                  <h2 className="text-lg sm:text-xl font-black tracking-tight uppercase text-white">
                    {schoolName}
                  </h2>
                  <p className="text-[11px] font-bold text-amber-300 mt-0.5">
                    {schoolSettings.address || 'Official Campus Examination Authority'}
                  </p>
                  <p className="text-[10px] font-mono text-emerald-100/80 mt-0.5">
                    EIIN: {schoolSettings.eiin || '—'} • {schoolSettings.board || 'Dhaka Board'} •
                    Session {currentSession}
                  </p>
                </div>
              </div>
              <div className="px-4 py-1.5 rounded-full bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider flex-shrink-0">
                ADMIT CARD
              </div>
            </div>
            <div className="h-1 bg-amber-500" />
          </div>

          {/* Exam Title + Candidate Info + Photo + QR */}
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-center p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-4 min-w-0">
              <div className="w-20 h-24 rounded-xl overflow-hidden border-2 border-[#063D3A] bg-slate-200 flex-shrink-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={scholar.photoUrl}
                  alt={scholar.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0 space-y-1 text-xs">
                <p className="text-[10px] font-black uppercase tracking-wider text-emerald-700">
                  {exam
                    ? `${exam.name} (${exam.academicSession})`
                    : `Session ${currentSession} Examination`}
                </p>
                <p className="text-base font-black text-slate-900 truncate">{scholar.name}</p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-slate-600 pt-1">
                  <p>
                    <span className="font-bold text-slate-900">Student ID:</span>{' '}
                    <span className="font-mono font-bold">{scholar.admissionNo}</span>
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">Roll No:</span> #{scholar.roll}
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">Class:</span> {scholar.class} (
                    {scholar.section})
                  </p>
                  <p>
                    <span className="font-bold text-slate-900">Shift:</span>{' '}
                    {scholar.shift || 'Morning'}
                  </p>
                  <p className="col-span-2">
                    <span className="font-bold text-slate-900">Guardian:</span>{' '}
                    {scholar.guardianName || scholar.fatherName}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1 p-2 rounded-xl bg-white border border-slate-200 mx-auto sm:mx-0">
              <ScannableQrCode value={verifyUrl} size={74} />
              <span className="text-[9px] font-mono font-bold text-slate-500">
                SCAN TO VERIFY
              </span>
            </div>
          </div>

          {/* Exam Schedule Table for Student's Class */}
          <div>
            <h3 className="text-xs font-black uppercase tracking-wider text-slate-700 mb-2">
              Examination Schedule ({routineSlots.length} Papers)
            </h3>
            {routineSlots.length === 0 ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-dashed border-slate-300 text-center text-xs text-slate-500">
                Detailed subject schedule will appear automatically once published by the Exam Controller.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#063D3A] text-white">
                      <th className="py-2 px-3 font-bold">Date</th>
                      <th className="py-2 px-3 font-bold">Subject</th>
                      <th className="py-2 px-3 font-bold">Time Slot</th>
                      <th className="py-2 px-3 font-bold">Room / Hall</th>
                      <th className="py-2 px-3 font-bold text-right">Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {routineSlots.map((slot, idx) => (
                      <tr
                        key={slot.id}
                        className={idx % 2 === 1 ? 'bg-slate-50' : 'bg-white'}
                      >
                        <td className="py-2 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-emerald-700" />
                            {slot.date}
                          </span>
                        </td>
                        <td className="py-2 px-3 font-bold text-slate-900">
                          {slot.subjectName}{' '}
                          <span className="text-[10px] font-mono text-slate-500">
                            ({slot.subjectCode})
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="w-3 h-3 text-amber-600" />
                            {slot.timeSlot}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-700">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-sky-600" />
                            {slot.room}
                            {slot.building ? ` (${slot.building})` : ''}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-right font-mono font-bold text-slate-800">
                          {slot.fullMarks}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Candidate Instructions + Signatures */}
          <div className="pt-2 border-t border-slate-200 flex flex-col sm:flex-row sm:items-end justify-between gap-5">
            <ul className="text-[10.5px] text-slate-600 space-y-1 list-disc pl-4">
              <li>Bring this printed Admit Card and your Student Smart ID to every examination hall.</li>
              <li>Arrive at your assigned room at least 15 minutes prior to the scheduled start time.</li>
              <li>Electronic devices or unauthorized notes are strictly prohibited inside the exam hall.</li>
            </ul>
            <div className="flex items-end gap-8 flex-shrink-0 pt-4 sm:pt-0">
              <div className="text-center">
                <div className="w-28 border-b border-slate-400 mb-1" />
                <p className="text-[10px] font-bold text-slate-600">Exam Controller</p>
              </div>
              <div className="text-center">
                <div className="w-28 border-b border-slate-400 mb-1" />
                <p className="text-[10px] font-bold text-slate-600">Principal / Head</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
