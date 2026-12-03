'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Archive,
  RotateCcw,
  CheckCircle2,
  FileCheck2,
  Eye,
  GraduationCap,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  getNextClassValue,
  getStatusPillStyle,
} from '@/components/students/students-store';

interface Props {
  onOpenProfile: (student: Student) => void;
  onPrintTc: (student: Student) => void;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const PromotionArchiveTab: React.FC<Props> = ({ onOpenProfile, onPrintTc }) => {
  const { students, updateStudent, sessions, currentSession } = useAcademic();

  const activeClasses = useMemo(() => {
    const unique = Array.from(
      new Set(students.filter((s) => s.status === 'Active').map((s) => s.class))
    ).sort((a, b) => Number(a) - Number(b));
    return unique.length > 0 ? unique : ['10'];
  }, [students]);

  const [sourceClass, setSourceClass] = useState<string>(activeClasses[0] || '10');
  const [targetAction, setTargetAction] = useState<'promote' | 'graduate'>('promote');
  const [targetClass, setTargetClass] = useState<string>(getNextClassValue(activeClasses[0] || '10'));
  const [targetSection, setTargetSection] = useState<string>('A');
  const [targetSession, setTargetSession] = useState<string>(sessions[0] || currentSession);
  const [autoRoll, setAutoRoll] = useState<boolean>(true);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [promoNotice, setPromoNotice] = useState<string | null>(null);

  const candidates = useMemo(
    () => students.filter((s) => s.status === 'Active' && s.class === sourceClass),
    [students, sourceClass]
  );

  const archivedStudents = useMemo(
    () => students.filter((s) => s.status === 'Passed Out' || s.status === 'Archived'),
    [students]
  );

  const effectiveSelected = useMemo(() => {
    const candidateIds = new Set(candidates.map((c) => c.id));
    return selectedIds.filter((id) => candidateIds.has(id));
  }, [candidates, selectedIds]);

  const handleToggleAll = () => {
    if (effectiveSelected.length === candidates.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(candidates.map((c) => c.id));
    }
  };

  const handleToggleOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleExecutePromotion = () => {
    const targets = candidates.filter((c) => effectiveSelected.includes(c.id));
    if (targets.length === 0) {
      alert('Please select at least one student to promote or graduate.');
      return;
    }

    targets.forEach((st, idx) => {
      if (targetAction === 'graduate' || targetClass === 'Passed Out') {
        updateStudent({
          ...st,
          status: 'Passed Out',
        });
      } else {
        updateStudent({
          ...st,
          class: targetClass,
          section: targetSection,
          academicSession: targetSession,
          roll: autoRoll ? String(idx + 1).padStart(3, '0') : st.roll,
        });
      }
    });

    setSelectedIds([]);
    setPromoNotice(
      targetAction === 'graduate' || targetClass === 'Passed Out'
        ? `Graduated ${targets.length} student(s) to Passed Out / Alumni Archive.`
        : `Promoted ${targets.length} student(s) to Class ${targetClass} (${targetSection}) for Session ${targetSession}.`
    );
    setTimeout(() => setPromoNotice(null), 5000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. BULK CLASS PROMOTION WIZARD */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <ArrowUpRight className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                Bulk Class Promotion &amp; Graduation Wizard
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Move eligible students to the next academic class &amp; session or graduate them to Alumni
              </p>
            </div>
          </div>

          {promoNotice && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{promoNotice}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 items-end text-xs">
          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1.5">From Class</label>
            <GlassSelect
              value={sourceClass}
              onChange={(val) => {
                setSourceClass(val);
                const next = getNextClassValue(val);
                if (next === 'Passed Out') {
                  setTargetAction('graduate');
                } else {
                  setTargetClass(next);
                }
              }}
              options={activeClasses.map((c) => ({ value: c, label: `Class ${c}` }))}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Source class"
            />
          </div>

          <div>
            <label className="block font-bold text-[var(--text-muted)] mb-1.5">Action</label>
            <GlassSelect
              value={targetAction}
              onChange={(v) => setTargetAction(v as 'promote' | 'graduate')}
              options={[
                { value: 'promote', label: 'Promote to Class' },
                { value: 'graduate', label: 'Graduate (Passed Out)' },
              ]}
              className={PILL_TRIGGER_CLASS}
              ariaLabel="Promotion action"
            />
          </div>

          {targetAction === 'promote' ? (
            <>
              <div>
                <label className="block font-bold text-[var(--text-muted)] mb-1.5">Target Class</label>
                <GlassSelect
                  value={targetClass}
                  onChange={setTargetClass}
                  options={['6', '7', '8', '9', '10', '11', '12'].map((c) => ({
                    value: c,
                    label: `Class ${c}`,
                  }))}
                  className={PILL_TRIGGER_CLASS}
                  ariaLabel="Target class"
                />
              </div>
              <div>
                <label className="block font-bold text-[var(--text-muted)] mb-1.5">Target Sec &amp; Session</label>
                <div className="grid grid-cols-2 gap-2">
                  <GlassSelect
                    value={targetSection}
                    onChange={setTargetSection}
                    options={['A', 'B', 'C', 'D']}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Target section"
                  />
                  <GlassSelect
                    value={targetSession}
                    onChange={setTargetSession}
                    options={sessions.length > 0 ? sessions : [currentSession]}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Target session"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="lg:col-span-2 p-2.5 rounded-full bg-sky-500/10 border border-sky-400/25 text-sky-400 font-bold text-center">
              Selected students will move to Passed Out Alumni Archive
            </div>
          )}

          <button
            type="button"
            disabled={effectiveSelected.length === 0}
            onClick={handleExecutePromotion}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg disabled:opacity-40 transition-all"
          >
            <GraduationCap className="w-4 h-4" />
            <span>
              {targetAction === 'graduate' ? 'Graduate' : 'Promote'} ({effectiveSelected.length})
            </span>
          </button>
        </div>

        {/* Auto-Roll & Select All Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
          <button
            type="button"
            onClick={handleToggleAll}
            className="px-3.5 py-1.5 rounded-full font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] hover:border-[var(--primary)]"
          >
            {effectiveSelected.length === candidates.length && candidates.length > 0
              ? 'Unselect All'
              : `Select All Class ${sourceClass} (${candidates.length})`}
          </button>

          {targetAction === 'promote' && (
            <label className="inline-flex items-center gap-2 cursor-pointer text-[var(--text-muted)]">
              <input
                type="checkbox"
                checked={autoRoll}
                onChange={(e) => setAutoRoll(e.target.checked)}
                className="accent-[var(--primary)]"
              />
              <span>Auto-assign fresh sequential roll numbers (001, 002...)</span>
            </label>
          )}
        </div>

        {/* Candidate List */}
        {candidates.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-6 text-center">
            No active students currently enrolled in Class {sourceClass}.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {candidates.map((st) => {
              const checked = effectiveSelected.includes(st.id);
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => handleToggleOne(st.id)}
                  className={`p-3.5 rounded-2xl border text-left flex items-center gap-3 transition-all ${
                    checked
                      ? 'bg-emerald-500/10 border-emerald-400/45 shadow-sm'
                      : 'bg-[var(--bg-card)]/60 border-[var(--border-subtle)] hover:border-[var(--primary)]/35'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center border flex-shrink-0 ${
                      checked
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : 'border-[var(--border-subtle)] text-transparent'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                  </div>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={st.photoUrl}
                    alt={st.name}
                    className="w-9 h-9 rounded-full object-cover flex-shrink-0 bg-slate-800"
                  />
                  <div className="min-w-0 flex-1 text-xs">
                    <p className="font-bold text-[var(--text-main)] truncate">{st.name}</p>
                    <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                      {st.admissionNo} • Sec {st.section} • Roll {st.roll}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2. PASSED OUT & ARCHIVED ALUMNI REGISTRY */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3.5 pb-3 border-b border-[var(--border-subtle)]">
          <div className="w-10 h-10 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center flex-shrink-0">
            <Archive className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
              Passed Out Alumni &amp; Archived Students ({archivedStudents.length})
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Permanent alumni records — issue Transfer Certificates (TC) or restore to Active status anytime
            </p>
          </div>
        </div>

        {archivedStudents.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No archived or passed-out students yet. Use the Promotion Wizard above to graduate students.
          </p>
        ) : (
          <div className="overflow-x-auto ios-scroll">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Last Class &amp; Session</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]/70">
                {archivedStudents.map((st) => (
                  <tr key={st.id} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                    <td className="py-3 px-3">
                      <p className="font-bold text-[var(--text-main)]">{st.name}</p>
                      <p className="text-[10.5px] font-mono text-[var(--primary)]">{st.admissionNo}</p>
                    </td>
                    <td className="py-3 px-3 text-[var(--text-muted)]">
                      Class {st.class} ({st.section}) • {st.academicSession}
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getStatusPillStyle(
                          st.status
                        )}`}
                      >
                        {st.status}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenProfile(st)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                        >
                          <Eye className="w-3 h-3" />
                          <span>Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onPrintTc(st)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-violet-500/15 text-violet-400 border border-violet-400/35 hover:bg-violet-500 hover:text-white transition-all"
                        >
                          <FileCheck2 className="w-3 h-3" />
                          <span>TC / Cert</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => updateStudent({ ...st, status: 'Active' })}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Restore</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
