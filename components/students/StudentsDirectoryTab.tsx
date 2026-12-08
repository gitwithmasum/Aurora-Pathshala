'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Eye,
  Zap,
  IdCard,
  Edit3,
  MessageSquare,
  Download,
  FileSpreadsheet,
  LayoutGrid,
  List,
  Printer,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { canAccessView } from '@/lib/rbac';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { formatBDPhoneForWhatsApp } from '@/components/fees/fees-store';
import {
  computeStudentAcademicStats,
  exportStudentsToExcel,
  getStatusPillStyle,
} from '@/components/students/students-store';

interface Props {
  onOpenProfile: (student: Student) => void;
  onEditStudent: (student: Student) => void;
  onCollectFee: (student: Student) => void;
  onPrintIdCards: (students: Student[]) => void;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

type StatusFilter = 'All' | 'Active' | 'Passed Out' | 'Archived';

export const StudentsDirectoryTab: React.FC<Props> = ({
  onOpenProfile,
  onEditStudent,
  onCollectFee,
  onPrintIdCards,
}) => {
  const { students, schoolSettings, currentSession, currentUser } = useAcademic();
  const canEditStudents = canAccessView(currentUser.role, 'new-admission');
  const canCollectFees = canAccessView(currentUser.role, 'fee-collection');

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('All');
  const [bloodFilter, setBloodFilter] = useState('All');

  const classOptions = useMemo(() => {
    const unique = Array.from(new Set(students.map((s) => s.class))).sort(
      (a, b) => Number(a) - Number(b)
    );
    return [{ value: 'All', label: 'All Classes' }, ...unique.map((c) => ({ value: c, label: `Class ${c}` }))];
  }, [students]);

  const filteredStudents = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return students.filter((s) => {
      if (statusFilter !== 'All' && s.status !== statusFilter) return false;
      if (classFilter !== 'All' && s.class !== classFilter) return false;
      if (bloodFilter !== 'All' && (s.bloodGroup || '') !== bloodFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.admissionNo.toLowerCase().includes(q) ||
        s.roll.toLowerCase().includes(q) ||
        s.fatherName.toLowerCase().includes(q) ||
        s.contact.toLowerCase().includes(q)
      );
    });
  }, [students, statusFilter, classFilter, bloodFilter, searchTerm]);

  const handleExportCsv = () => {
    const headers = [
      'Admission ID',
      'Name',
      'Class',
      'Section',
      'Roll',
      'Medium',
      'Gender',
      'Blood Group',
      'Father Name',
      'Guardian Phone',
      ...(canCollectFees ? ['Fee Due (BDT)'] : []),
      'Status',
    ];
    const rows = filteredStudents.map((s) => [
      s.admissionNo,
      `"${s.name.replace(/"/g, '""')}"`,
      `Class ${s.class}`,
      s.section,
      s.roll,
      `"${s.medium || 'Bangla Medium'}"`,
      s.gender,
      s.bloodGroup || '',
      `"${s.fatherName.replace(/"/g, '""')}"`,
      s.contact,
      ...(canCollectFees ? [s.fees.balance] : []),
      s.status,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `students-directory-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportExcel = () => {
    exportStudentsToExcel(filteredStudents, schoolSettings.schoolName, currentSession);
  };

  const handleWhatsApp = (s: Student) => {
    const phone = formatBDPhoneForWhatsApp(s.contact);
    const text = `Assalamu Alaikum! Greetings from ${schoolSettings.schoolName} regarding ${s.name} (${s.admissionNo}, Class ${s.class}-${s.section}).`;
    const url = phone
      ? `https://wa.me/${phone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Airy iOS Filter, Search & View Toggle Bar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* Status Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto ios-scroll pb-0.5">
            {(['All', 'Active', 'Passed Out', 'Archived'] as const).map((pill) => {
              const active = statusFilter === pill;
              const count =
                pill === 'All'
                  ? students.length
                  : students.filter((s) => s.status === pill).length;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setStatusFilter(pill)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill} ({count})
                </button>
              );
            })}
          </div>

          {/* Search, Class, Blood, View Mode & Bulk Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[190px] sm:w-52">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Name, ID, roll, phone..."
                className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <div className="min-w-[125px]">
              <GlassSelect
                value={classFilter}
                onChange={setClassFilter}
                options={classOptions}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter by class"
              />
            </div>

            <div className="min-w-[115px]">
              <GlassSelect
                value={bloodFilter}
                onChange={setBloodFilter}
                options={[
                  { value: 'All', label: 'Blood: All' },
                  ...['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((b) => ({
                    value: b,
                    label: `Blood ${b}`,
                  })),
                ]}
                className={PILL_TRIGGER_CLASS}
                ariaLabel="Filter by blood group"
              />
            </div>

            {/* Table / Grid Segmented Toggle */}
            <div className="flex items-center p-1 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)]">
              <button
                type="button"
                onClick={() => setViewMode('table')}
                className={`p-1.5 rounded-full transition-all ${
                  viewMode === 'table'
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title="Table View"
              >
                <List className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-full transition-all ${
                  viewMode === 'grid'
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
                title="iOS Photo Card Grid"
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              disabled={filteredStudents.length === 0}
              onClick={() => onPrintIdCards(filteredStudents)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-violet-500/15 border border-violet-400/35 text-violet-400 hover:bg-violet-500 hover:text-white disabled:opacity-40 transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Bulk IDs</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white transition-all"
              title="Download filtered students as CSV"
            >
              <Download className="w-3.5 h-3.5" />
              <span>CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 hover:bg-emerald-500 hover:text-white transition-all"
              title="Download formatted Microsoft Excel workbook (.xls)"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span>Excel</span>
            </button>
          </div>
        </div>
      </div>

      {/* VIEW 1: TABLE VIEW */}
      {viewMode === 'table' ? (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 overflow-hidden">
          <div className="overflow-x-auto ios-scroll">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-3">Student</th>
                  <th className="py-3 px-3">ID &amp; Roll</th>
                  <th className="py-3 px-3">Class &amp; Medium</th>
                  <th className="py-3 px-3">Guardian &amp; Phone</th>
                  <th className="py-3 px-3 text-center">GPA / Att.</th>
                  {canCollectFees && <th className="py-3 px-3 text-right">Fee Due</th>}
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/70">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={canCollectFees ? 8 : 7} className="py-12 text-center text-[var(--text-muted)]">
                      No students match your current search and filter criteria.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((std) => {
                    const stats = computeStudentAcademicStats(std);
                    return (
                      <tr
                        key={std.id}
                        className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors"
                      >
                        <td className="py-3.5 px-3">
                          <button
                            type="button"
                            onClick={() => onOpenProfile(std)}
                            className="flex items-center gap-3 text-left group"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={std.photoUrl}
                              alt={std.name}
                              className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-400/30 flex-shrink-0 bg-slate-800"
                            />
                            <div>
                              <p className="font-extrabold text-[var(--text-main)] group-hover:text-[var(--primary)] transition-colors">
                                {std.name}
                              </p>
                              <p className="text-[10.5px] text-[var(--text-muted)]">
                                {std.gender} • Blood {std.bloodGroup || 'B+'}
                              </p>
                            </div>
                          </button>
                        </td>
                        <td className="py-3.5 px-3">
                          <span className="font-mono font-extrabold text-[var(--primary)] block">
                            {std.admissionNo}
                          </span>
                          <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
                            Roll {std.roll}
                          </span>
                        </td>
                        <td className="py-3.5 px-3">
                          <p className="font-bold text-[var(--text-main)]">
                            Class {std.class} ({std.section})
                          </p>
                          <p className="text-[10.5px] text-[var(--text-muted)]">
                            {std.medium || 'Bangla Medium'}
                          </p>
                        </td>
                        <td className="py-3.5 px-3">
                          <p className="font-semibold text-[var(--text-main)]">{std.guardianName}</p>
                          <p className="text-[10.5px] font-mono text-[var(--text-muted)]">{std.contact}</p>
                        </td>
                        <td className="py-3.5 px-3 text-center">
                          <span className="font-mono font-bold text-emerald-400 block">
                            {stats.gpa}
                          </span>
                          <span className="text-[10px] font-mono text-sky-400">
                            {stats.avgAttendance}% att.
                          </span>
                        </td>
                        {canCollectFees && (
                          <td className="py-3.5 px-3 text-right font-mono font-black">
                            <span className={std.fees.balance > 0 ? 'text-rose-400' : 'text-emerald-400'}>
                              ৳{std.fees.balance.toLocaleString()}
                            </span>
                          </td>
                        )}
                        <td className="py-3.5 px-3 text-center">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusPillStyle(
                              std.status
                            )}`}
                          >
                            {std.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onOpenProfile(std)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                              title="Open Individual 360° Profile"
                            >
                              <Eye className="w-3 h-3" />
                              <span>360°</span>
                            </button>
                            {canEditStudents && (
                              <button
                                type="button"
                                onClick={() => onEditStudent(std)}
                                className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--primary)]"
                                title="Edit Profile"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                            )}
                            {canCollectFees && (
                              <button
                                type="button"
                                onClick={() => onCollectFee(std)}
                                className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                                title="Collect Fee"
                              >
                                <Zap className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onPrintIdCards([std])}
                              className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                              title="Smart ID Card PDF"
                            >
                              <IdCard className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleWhatsApp(std)}
                              className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-teal-500/15 text-teal-400 border border-teal-400/35 hover:bg-teal-500 hover:text-white transition-all"
                              title="WhatsApp Guardian"
                            >
                              <MessageSquare className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VIEW 2: iOS PHOTO CARD GRID */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStudents.map((std) => {
            const stats = computeStudentAcademicStats(std);
            return (
              <div
                key={std.id}
                className="glass-panel rounded-3xl p-5 border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 transition-all space-y-4 flex flex-col justify-between"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={std.photoUrl}
                      alt={std.name}
                      className="w-14 h-14 rounded-2xl object-cover ring-2 ring-emerald-400/30 flex-shrink-0 bg-slate-800"
                    />
                    <div className="min-w-0">
                      <h4 className="font-black text-sm text-[var(--text-main)] truncate">{std.name}</h4>
                      <p className="font-mono text-[11px] font-bold text-[var(--primary)]">
                        {std.admissionNo} • Roll {std.roll}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Class {std.class} ({std.section}) • {std.medium || 'Bangla Medium'}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border flex-shrink-0 ${getStatusPillStyle(
                      std.status
                    )}`}
                  >
                    {std.status}
                  </span>
                </div>

                <div className={`grid ${canCollectFees ? 'grid-cols-3' : 'grid-cols-2'} gap-2 text-center text-[11px]`}>
                  <div className="p-2.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]">
                    <span className="text-[9.5px] text-[var(--text-muted)] block uppercase font-bold">GPA</span>
                    <span className="font-mono font-black text-emerald-400">{stats.gpa}</span>
                  </div>
                  <div className="p-2.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]">
                    <span className="text-[9.5px] text-[var(--text-muted)] block uppercase font-bold">Attend.</span>
                    <span className="font-mono font-black text-sky-400">{stats.avgAttendance}%</span>
                  </div>
                  {canCollectFees && (
                    <div className="p-2.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]">
                      <span className="text-[9.5px] text-[var(--text-muted)] block uppercase font-bold">Due</span>
                      <span
                        className={`font-mono font-black ${
                          std.fees.balance > 0 ? 'text-rose-400' : 'text-emerald-400'
                        }`}
                      >
                        ৳{std.fees.balance.toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  <button
                    type="button"
                    onClick={() => onOpenProfile(std)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-sm transition-all"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>Open 360° Profile</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onPrintIdCards([std])}
                    className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                    title="ID Card"
                  >
                    <IdCard className="w-3.5 h-3.5" />
                  </button>
                  {canCollectFees && (
                    <button
                      type="button"
                      onClick={() => onCollectFee(std)}
                      className="w-9 h-9 rounded-full inline-flex items-center justify-center bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                      title="Collect Fee"
                    >
                      <Zap className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
