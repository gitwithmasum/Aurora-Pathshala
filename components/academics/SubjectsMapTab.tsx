'use client';

import React, { useMemo, useState } from 'react';
import { BookOpen, Layers, Plus, Trash2, Check, Lock } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { isFullAdminRole } from '@/lib/rbac';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { loadStaffList } from '@/components/staff/staff-store';
import { ClassSubjectMap, CurriculumSubject } from './academics-store';
import { GlassSelect } from '@/components/ui/GlassSelect';

interface SubjectsMapTabProps {
  subjects: CurriculumSubject[];
  classSubjectMap: ClassSubjectMap;
  onUpdateSubjects: (next: CurriculumSubject[]) => void;
  onUpdateMap: (next: ClassSubjectMap) => void;
}

export const SubjectsMapTab: React.FC<SubjectsMapTabProps> = ({
  subjects,
  classSubjectMap,
  onUpdateSubjects,
  onUpdateMap,
}) => {
  const { currentUser } = useAcademic();
  const canEditCurriculum = isFullAdminRole(currentUser.role);
  const adminClasses = useMemo(() => loadAdminConfig().classes, []);
  const teachers = useMemo(() => loadStaffList().map((s) => s.name), []);

  const classNames = useMemo(() => {
    const names = adminClasses.map((c) => c.name);
    return names.length > 0 ? names : Object.keys(classSubjectMap);
  }, [adminClasses, classSubjectMap]);

  const [selectedClass, setSelectedClass] = useState<string>(classNames[0] || 'Class 10 (SSC)');

  // Add Subject form
  const [subName, setSubName] = useState('');
  const [subCode, setSubCode] = useState('');
  const [subType, setSubType] = useState<CurriculumSubject['type']>('Compulsory');
  const [subMarks, setSubMarks] = useState('100');
  const [subTeacher, setSubTeacher] = useState(teachers[0] || 'Md. Karim');

  const mappedIds = useMemo(
    () => classSubjectMap[selectedClass] || subjects.slice(0, 5).map((s) => s.id),
    [classSubjectMap, selectedClass, subjects]
  );

  const totalMappedMarks = useMemo(
    () =>
      subjects
        .filter((s) => mappedIds.includes(s.id))
        .reduce((sum, s) => sum + s.fullMarks, 0),
    [subjects, mappedIds]
  );

  const handleAddSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subName.trim()) return;
    const marks = Math.max(25, Math.min(200, parseInt(subMarks, 10) || 100));
    const code =
      subCode.trim().toUpperCase() ||
      `${subName.trim().slice(0, 3).toUpperCase()}-${100 + subjects.length + 1}`;
    const nextItem: CurriculumSubject = {
      id: `sub-${Date.now()}`,
      code,
      name: subName.trim(),
      type: subType,
      fullMarks: marks,
      passMarks: Math.round(marks * 0.33),
      teacher: subTeacher,
    };
    onUpdateSubjects([...subjects, nextItem]);
    setSubName('');
    setSubCode('');
  };

  const handleDeleteSubject = (id: string) => {
    if (subjects.length <= 1) return;
    onUpdateSubjects(subjects.filter((s) => s.id !== id));
    const cleanedMap: ClassSubjectMap = {};
    Object.entries(classSubjectMap).forEach(([cls, ids]) => {
      cleanedMap[cls] = ids.filter((sid) => sid !== id);
    });
    onUpdateMap(cleanedMap);
  };

  const handleToggleClassSubject = (subId: string) => {
    const exists = mappedIds.includes(subId);
    const nextIds = exists ? mappedIds.filter((id) => id !== subId) : [...mappedIds, subId];
    onUpdateMap({
      ...classSubjectMap,
      [selectedClass]: nextIds,
    });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start animate-fade-in">
      {/* LEFT (6 cols): CURRICULUM SUBJECT BANK */}
      <div className="xl:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-violet-400">
              <BookOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">Curriculum Subject Bank</h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Subject codes, full marks & assigned faculty teachers
              </p>
            </div>
          </div>
          <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-400">
            {subjects.length} Subjects
          </span>
        </div>

        {/* Add Subject Form (Admin/Principal Only) */}
        {canEditCurriculum ? (
          <form
            onSubmit={handleAddSubject}
            className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5 text-xs"
          >
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                value={subName}
                onChange={(e) => setSubName(e.target.value)}
                placeholder="Subject name (e.g. Biology)"
                className="sm:col-span-6 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-violet-400"
              />
              <input
                type="text"
                value={subCode}
                onChange={(e) => setSubCode(e.target.value)}
                placeholder="Code (BIO-108)"
                className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-cyan-400 font-mono font-bold focus:outline-none"
              />
              <input
                type="number"
                min={25}
                max={200}
                value={subMarks}
                onChange={(e) => setSubMarks(e.target.value)}
                placeholder="Marks"
                className="sm:col-span-3 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <GlassSelect
                value={subType}
                onChange={(val) => setSubType(val as CurriculumSubject['type'])}
                options={['Compulsory', 'Optional', 'Practical']}
                className="sm:col-span-4 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                ariaLabel="Subject type"
              />
              <GlassSelect
                value={subTeacher}
                onChange={setSubTeacher}
                options={teachers}
                className="sm:col-span-5 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                ariaLabel="Assigned teacher"
              />
              <button
                type="submit"
                className="sm:col-span-3 py-1.5 px-3 rounded-xl bg-violet-500 hover:bg-violet-400 text-white font-bold flex items-center justify-center gap-1 transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
          </form>
        ) : (
          <div className="px-3.5 py-2.5 rounded-2xl border border-amber-400/35 bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-bold flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Read-Only Curriculum View — Master subjects &amp; mappings are managed by Principal / Admin.</span>
          </div>
        )}

        {/* Subjects List */}
        <div className="space-y-2.5 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {subjects.map((sub) => {
            const typeBadge =
              sub.type === 'Compulsory'
                ? 'bg-emerald-500/15 text-emerald-400'
                : sub.type === 'Practical'
                ? 'bg-sky-500/15 text-sky-400'
                : 'bg-amber-500/15 text-amber-400';

            return (
              <div
                key={sub.id}
                className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono font-bold text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-400">
                      {sub.code}
                    </span>
                    <h4 className="font-black text-[var(--text-main)] truncate">{sub.name}</h4>
                    <span className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full ${typeBadge}`}>
                      {sub.type}
                    </span>
                  </div>
                  <p className="text-[10.5px] text-[var(--text-muted)] mt-1">
                    Teacher: <strong className="text-[var(--text-main)]">{sub.teacher}</strong> • Full {sub.fullMarks} / Pass {sub.passMarks}
                  </p>
                </div>

                {canEditCurriculum && subjects.length > 1 && (
                  <button
                    type="button"
                    onClick={() => handleDeleteSubject(sub.id)}
                    className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 flex-shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT (6 cols): INTERACTIVE CLASS-SUBJECT MAPPING MATRIX */}
      <div className="xl:col-span-6 glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">Class-Subject Mapping</h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Synced with Admin Settings classes — toggle subjects per grade
              </p>
            </div>
          </div>
          <span className="text-[10.5px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
            {mappedIds.length} Mapped • {totalMappedMarks} Marks
          </span>
        </div>

        {/* Class Selector Pills */}
        <div className="flex items-center gap-2 overflow-x-auto ios-scroll pb-1">
          {classNames.map((cls) => {
            const active = selectedClass === cls;
            return (
              <button
                key={cls}
                type="button"
                onClick={() => setSelectedClass(cls)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {cls}
              </button>
            );
          })}
        </div>

        {/* Toggleable Subject Chips for Selected Class */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {subjects.map((sub) => {
            const isMapped = mappedIds.includes(sub.id);
            return (
              <button
                key={sub.id}
                type="button"
                disabled={!canEditCurriculum}
                onClick={() => canEditCurriculum && handleToggleClassSubject(sub.id)}
                className={`p-3.5 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 disabled:cursor-default ${
                  isMapped
                    ? 'border-emerald-500/45 bg-emerald-500/10 shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] opacity-70 hover:opacity-100'
                }`}
              >
                <div className="min-w-0">
                  <p className={`text-xs font-black truncate ${isMapped ? 'text-emerald-400' : 'text-[var(--text-main)]'}`}>
                    {sub.name}
                  </p>
                  <p className="text-[10px] font-mono text-[var(--text-muted)] mt-0.5">
                    {sub.code} • {sub.fullMarks} Marks
                  </p>
                </div>

                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 border transition-all ${
                    isMapped
                      ? 'bg-emerald-500 border-emerald-400 text-white'
                      : 'border-[var(--border-subtle)] bg-transparent'
                  }`}
                >
                  {isMapped && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
