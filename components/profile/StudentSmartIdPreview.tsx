'use client';

import React from 'react';
import { Printer, ShieldCheck, Phone, Droplets } from 'lucide-react';
import { SchoolSettings, Student } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { buildVerifyUrl } from '@/lib/qr-code';
import { ScannableQrCode } from '@/components/ui/ScannableQrCode';

interface StudentSmartIdPreviewProps {
  student: Student;
  schoolSettings: SchoolSettings;
}

export const StudentSmartIdPreview: React.FC<StudentSmartIdPreviewProps> = ({
  student,
  schoolSettings,
}) => {
  const { activeSchool } = useAuth();
  const verifyUrl = buildVerifyUrl({
    type: 'student',
    schoolCode: activeSchool?.schoolCode || 'DVPS',
    ref: student.admissionNo,
  });

  const handlePrintId = () => {
    if (typeof window !== 'undefined') {
      window.print();
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h4 className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-sky-500" />
            <span>Digital Smart Student ID Card</span>
          </h4>
          <p className="text-[11px] text-[var(--text-muted)]">
            Official campus pass • Session {student.academicSession}
          </p>
        </div>
        <button
          type="button"
          onClick={handlePrintId}
          className="px-3.5 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/40 hover:bg-sky-500 hover:text-white flex items-center gap-1.5 transition-colors no-print"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>Print ID</span>
        </button>
      </div>

      {/* Futuristic 3-Theme Smart ID Card */}
      <div className="dark-card-preserve rounded-[26px] overflow-hidden border border-cyan-400/35 bg-gradient-to-br from-[#041824] via-[#072B3B] to-[#0A3A4A] text-white shadow-xl relative">
        <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400" />
        <div className="p-4 sm:p-5 space-y-4">
          {/* Top School Crest Row */}
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-full bg-white/10 border border-cyan-300/35 flex items-center justify-center overflow-hidden flex-shrink-0">
                {schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolSettings.schoolName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-sm font-black text-cyan-300">AP</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-black tracking-tight truncate">
                  {schoolSettings.schoolName}
                </p>
                <p className="text-[10px] font-mono text-cyan-200/80 truncate">
                  EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Board'}
                </p>
              </div>
            </div>
            <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase tracking-wider bg-emerald-400/20 text-emerald-300 border border-emerald-400/40 flex-shrink-0">
              {student.status}
            </span>
          </div>

          {/* Middle Student Identity + QR */}
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-cyan-300/50 bg-slate-900 flex-shrink-0 shadow-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={student.photoUrl}
                alt={student.name}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-1">
              <p className="text-sm sm:text-base font-black text-white truncate">{student.name}</p>
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-mono">
                <span className="px-2 py-0.5 rounded-full bg-white/10 border border-white/15 text-cyan-200 font-bold">
                  ID: {student.admissionNo}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-sky-400/15 border border-sky-300/30 text-sky-200 font-bold">
                  Class {student.class} ({student.section})
                </span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400/15 border border-amber-300/30 text-amber-200 font-bold">
                  Roll #{student.roll}
                </span>
              </div>
              <p className="text-[10.5px] text-slate-300 truncate">
                Guardian: {student.guardianName}
              </p>
            </div>

            {/* Real Scannable Verified QR Pod */}
            <a
              href={verifyUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Scan or click to verify Student Smart ID online"
              className="hidden sm:flex flex-col items-center justify-center p-1.5 rounded-2xl bg-white text-slate-900 flex-shrink-0 shadow-md hover:scale-[1.03] transition-transform"
            >
              <ScannableQrCode value={verifyUrl} size={62} />
              <span className="text-[7.5px] font-mono font-black tracking-wider mt-0.5 text-teal-700">
                SCAN VERIFY
              </span>
            </a>
          </div>

          {/* Bottom Strip: Blood Group, Emergency & Validity */}
          <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1 text-rose-300 font-bold">
                <Droplets className="w-3.5 h-3.5" />
                <span>Blood: {student.bloodGroup || 'O+'}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-cyan-200 font-mono">
                <Phone className="w-3 h-3" />
                <span>{student.emergencyContact || student.contact}</span>
              </span>
            </div>
            <span className="text-[10px] font-mono text-emerald-300">
              Valid • {student.academicSession}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
