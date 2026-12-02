'use client';

import React, { useState } from 'react';
import { Users, UserPlus, Search, Filter, IdCard, Eye, Zap, FileSpreadsheet } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { Student } from '@/types';
import { StudentAdmissionModal } from './StudentAdmissionModal';
import { QuickFeeCollectModal } from '@/components/fees/QuickFeeCollectModal';
import { StudentIdCardModal } from './StudentIdCardModal';
import { GlassSelect } from '@/components/ui/GlassSelect';

export const AllStudentsView: React.FC = () => {
  const { students, setSelectedStudent, setActiveView, currentSession } = useAcademic();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedClass, setSelectedClass] = useState('All');
  const [showAdmissionModal, setShowAdmissionModal] = useState(false);
  const [feeModalStudent, setFeeModalStudent] = useState<Student | null>(null);
  const [idCardStudent, setIdCardStudent] = useState<Student | null>(null);

  const filteredStudents = students.filter((s) => {
    const matchesSearch =
      s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.admissionNo.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.contact.includes(searchTerm);
    const matchesClass = selectedClass === 'All' || s.class === selectedClass;
    return matchesSearch && matchesClass;
  });

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header and Controls */}
      <div className="glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2.5 tracking-tight">
            <Users className="w-5 h-5 text-[var(--primary)]" />
            <span>Students Directory</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] font-medium mt-0.5">
            Total {students.length} enrolled students in Academic Session {currentSession}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          {/* Class Filter */}
          <GlassSelect
            value={selectedClass}
            onChange={setSelectedClass}
            options={[
              { value: 'All', label: 'All Classes' },
              ...['6', '7', '8', '9', '10', '11', '12'].map((c) => ({
                value: c,
                label: `Class ${c}`,
              })),
            ]}
            className="px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] font-bold shadow-sm min-w-[130px]"
            ariaLabel="Filter students by class"
          />

          {/* Search Input */}
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
            <input
              type="text"
              placeholder="Search by name, ID, phone..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2 text-xs rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--primary)] shadow-inner"
            />
          </div>

          {/* New Admission Button */}
          <button
            onClick={() => setShowAdmissionModal(true)}
            className="flex items-center space-x-2 px-5 py-2 rounded-2xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-400 hover:brightness-110 text-white shadow-lg shadow-emerald-500/25 transition-all active:scale-98"
          >
            <UserPlus className="w-4 h-4" />
            <span>New Admission</span>
          </button>
        </div>
      </div>

      {/* Students Data Table */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Student</th>
                <th className="py-3 px-3">Admission ID</th>
                <th className="py-3 px-3">Class & Sec</th>
                <th className="py-3 px-3">Roll</th>
                <th className="py-3 px-3">Guardian</th>
                <th className="py-3 px-3">Contact</th>
                <th className="py-3 px-3 text-right">Fee Due</th>
                <th className="py-3 px-3 text-center">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filteredStudents.map((std) => (
                <tr key={std.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                  <td className="py-3 px-3">
                    <div className="flex items-center space-x-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={std.photoUrl}
                        alt={std.name}
                        className="w-9 h-9 rounded-xl object-cover ring-2 ring-emerald-500/20"
                      />
                      <div>
                        <p className="font-bold text-[var(--text-main)]">{std.name}</p>
                        <p className="text-[10px] text-[var(--text-muted)]">{std.gender} • {std.bloodGroup || 'B+'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-[var(--primary)]">{std.admissionNo}</td>
                  <td className="py-3 px-3 font-semibold text-[var(--text-main)]">Class {std.class} ({std.section})</td>
                  <td className="py-3 px-3 font-mono text-[var(--text-muted)]">{std.roll}</td>
                  <td className="py-3 px-3 text-[var(--text-main)]">{std.guardianName}</td>
                  <td className="py-3 px-3 font-mono text-[var(--text-muted)]">{std.contact}</td>
                  <td className="py-3 px-3 text-right font-black text-rose-500">৳{std.fees.balance.toLocaleString()}</td>
                  <td className="py-3 px-3 text-center">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                      {std.status}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end space-x-1.5">
                      <button
                        onClick={() => {
                          setSelectedStudent(std);
                          setActiveView('student-profile');
                        }}
                        className="p-1.5 rounded-lg bg-blue-500/10 text-blue-600 hover:bg-blue-500/20 transition-colors"
                        title="View Full Profile"
                      >
                        <Eye className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setFeeModalStudent(std)}
                        className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/20 transition-colors"
                        title="Collect Fee"
                      >
                        <Zap className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => setIdCardStudent(std)}
                        className="p-1.5 rounded-lg bg-purple-500/10 text-purple-600 hover:bg-purple-500/20 transition-colors"
                        title="Print ID Card"
                      >
                        <IdCard className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* MODALS */}
      <StudentAdmissionModal
        isOpen={showAdmissionModal}
        onClose={() => setShowAdmissionModal(false)}
      />
      {feeModalStudent && (
        <QuickFeeCollectModal
          student={feeModalStudent}
          isOpen={true}
          onClose={() => setFeeModalStudent(null)}
        />
      )}
      {idCardStudent && (
        <StudentIdCardModal
          student={idCardStudent}
          isOpen={true}
          onClose={() => setIdCardStudent(null)}
        />
      )}
    </div>
  );
};
