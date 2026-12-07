'use client';

import React from 'react';
import { X, Printer, ShieldCheck, Calendar, Clock, MapPin } from 'lucide-react';
import { ExamRecord, SchoolSettings, Student } from '@/types';
import { ExamRoutineSlot } from '@/components/academics/academics-store';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';
import { buildVerifyUrl } from '@/lib/qr-code';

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
              onClick={() => window.print()}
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
