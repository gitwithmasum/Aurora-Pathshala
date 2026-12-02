'use client';

import React, { useMemo, useState } from 'react';
import {
  Layers,
  CalendarDays,
  Plus,
  Minus,
  Trash2,
  Sun,
  Sunset,
  X,
  Users,
  BookOpen,
} from 'lucide-react';
import { ClassShiftConfig, HolidayRecord, SectionConfig } from './admin-store';

interface ClassesCalendarTabProps {
  mediums: string[];
  classes: ClassShiftConfig[];
  weekendDays: string[];
  holidays: HolidayRecord[];
  onUpdateMediums: (next: string[], logDetail: string) => void;
  onUpdateClasses: (next: ClassShiftConfig[], logDetail: string) => void;
  onUpdateWeekendDays: (next: string[], logDetail: string) => void;
  onUpdateHolidays: (next: HolidayRecord[], logDetail: string) => void;
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function getMediumBadgeStyle(medium: string): string {
  const lower = medium.toLowerCase();
  if (lower.includes('bangla')) {
    return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  }
  if (lower.includes('version')) {
    return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
  }
  if (lower.includes('english')) {
    return 'bg-violet-500/15 text-violet-400 border-violet-500/30';
  }
  return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
}

export const ClassesCalendarTab: React.FC<ClassesCalendarTabProps> = ({
  mediums,
  classes,
  weekendDays,
  holidays,
  onUpdateMediums,
  onUpdateClasses,
  onUpdateWeekendDays,
  onUpdateHolidays,
}) => {
  // Medium filter & add custom medium state
  const [selectedMediumFilter, setSelectedMediumFilter] = useState<string>('All');
  const [showAddMedium, setShowAddMedium] = useState(false);
  const [newMediumInput, setNewMediumInput] = useState('');

  // Add Class form state
  const [className, setClassName] = useState('');
  const [classMedium, setClassMedium] = useState<string>(mediums[0] || 'Bangla Medium');
  const [classShift, setClassShift] = useState<'Morning' | 'Day'>('Morning');
  const [classSections, setClassSections] = useState('A, B');
  const [classCapacity, setClassCapacity] = useState('45');

  // Inline section seat editor state: `${clsId}::${sectionName}`
  const [editingSeatKey, setEditingSeatKey] = useState<string | null>(null);
  const [editingSeatVal, setEditingSeatVal] = useState<string>('');

  // Add Holiday form state
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayType, setHolidayType] = useState<'Govt' | 'Religious' | 'School'>('Govt');

  const filteredClasses = useMemo(() => {
    if (selectedMediumFilter === 'All') return classes;
    return classes.filter((c) => c.medium === selectedMediumFilter);
  }, [classes, selectedMediumFilter]);

  const totalSeats = useMemo(
    () =>
      filteredClasses.reduce(
        (sum, cls) => sum + cls.sections.reduce((sSum, sec) => sSum + sec.capacity, 0),
        0
      ),
    [filteredClasses]
  );

  const handleAddMedium = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMediumInput.trim();
    if (!cleaned) return;
    if (mediums.some((m) => m.toLowerCase() === cleaned.toLowerCase())) {
      setNewMediumInput('');
      setShowAddMedium(false);
      return;
    }
    const next = [...mediums, cleaned];
    onUpdateMediums(next, `Added curriculum medium "${cleaned}".`);
    setClassMedium(cleaned);
    setSelectedMediumFilter(cleaned);
    setNewMediumInput('');
    setShowAddMedium(false);
  };

  const handleRemoveMedium = (mediumToRemove: string) => {
    if (mediums.length <= 1) return;
    const fallback = mediums.find((m) => m !== mediumToRemove) || 'Bangla Medium';
    const nextMediums = mediums.filter((m) => m !== mediumToRemove);
    onUpdateMediums(nextMediums, `Removed medium "${mediumToRemove}".`);
    // Reassign any classes under removed medium to fallback cleanly
    if (classes.some((c) => c.medium === mediumToRemove)) {
      const migrated = classes.map((c) =>
        c.medium === mediumToRemove ? { ...c, medium: fallback } : c
      );
      onUpdateClasses(migrated, `Moved classes from "${mediumToRemove}" to "${fallback}".`);
    }
    if (selectedMediumFilter === mediumToRemove) {
      setSelectedMediumFilter('All');
    }
    if (classMedium === mediumToRemove) {
      setClassMedium(fallback);
    }
  };

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = className.trim();
    if (!trimmed) return;
    const cap = Math.max(5, Math.min(200, parseInt(classCapacity, 10) || 40));
    const parsedSectionNames = classSections
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sections: SectionConfig[] = (parsedSectionNames.length > 0 ? parsedSectionNames : ['A']).map(
      (name) => ({ name, capacity: cap })
    );

    const activeMedium =
      selectedMediumFilter !== 'All' ? selectedMediumFilter : classMedium || mediums[0] || 'Bangla Medium';

    const nextItem: ClassShiftConfig = {
      id: `cls-${Date.now()}`,
      name: trimmed,
      medium: activeMedium,
      shift: classShift,
      sections,
      capacityPerSection: cap,
    };
    onUpdateClasses(
      [...classes, nextItem],
      `Added ${trimmed} (${activeMedium}, ${classShift} shift, ${sections.length} sections × ${cap} seats).`
    );
    setClassName('');
  };

  const handleAddSection = (clsId: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target) return;
    const existingNames = target.sections.map((s) => s.name);
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nextLetter =
      alphabet.split('').find((l) => !existingNames.includes(l)) || `S${target.sections.length + 1}`;
    const nextClasses = classes.map((c) =>
      c.id === clsId
        ? { ...c, sections: [...c.sections, { name: nextLetter, capacity: c.capacityPerSection }] }
        : c
    );
    onUpdateClasses(
      nextClasses,
      `Added Section ${nextLetter} (${target.capacityPerSection} seats) to ${target.name} (${target.medium}).`
    );
  };

  const handleRemoveSection = (clsId: string, sectionName: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target || target.sections.length <= 1) return;
    const nextClasses = classes.map((c) =>
      c.id === clsId ? { ...c, sections: c.sections.filter((s) => s.name !== sectionName) } : c
    );
    onUpdateClasses(nextClasses, `Removed Section ${sectionName} from ${target.name}.`);
  };

  const handleUpdateSectionCapacity = (clsId: string, sectionName: string, nextCap: number) => {
    const clamped = Math.max(5, Math.min(200, nextCap));
    const target = classes.find((c) => c.id === clsId);
    if (!target) return;
    const prevSec = target.sections.find((s) => s.name === sectionName);
    if (!prevSec || prevSec.capacity === clamped) return;

    const nextClasses = classes.map((c) =>
      c.id === clsId
        ? {
            ...c,
            sections: c.sections.map((s) =>
              s.name === sectionName ? { ...s, capacity: clamped } : s
            ),
          }
        : c
    );
    onUpdateClasses(
      nextClasses,
      `Updated ${target.name} Section ${sectionName} seat capacity: ${prevSec.capacity} → ${clamped}.`
    );
  };

  const handleToggleShift = (clsId: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target) return;
    const nextShift: 'Morning' | 'Day' = target.shift === 'Morning' ? 'Day' : 'Morning';
    const nextClasses = classes.map((c) =>
      c.id === clsId ? { ...c, shift: nextShift } : c
    );
    onUpdateClasses(nextClasses, `Switched ${target.name} to ${nextShift} shift.`);
  };

  const handleCycleMedium = (clsId: string) => {
    if (mediums.length <= 1) return;
    const target = classes.find((c) => c.id === clsId);
    if (!target) return;
    const idx = mediums.indexOf(target.medium);
    const nextMedium = mediums[(idx + 1) % mediums.length];
    const nextClasses = classes.map((c) =>
      c.id === clsId ? { ...c, medium: nextMedium } : c
    );
    onUpdateClasses(nextClasses, `Moved ${target.name} to ${nextMedium}.`);
  };

  const handleDeleteClass = (clsId: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target || classes.length <= 1) return;
    onUpdateClasses(
      classes.filter((c) => c.id !== clsId),
      `Removed ${target.name} (${target.medium}) from class structure.`
    );
  };

  const handleToggleWeekend = (day: string) => {
    const isWeekend = weekendDays.includes(day);
    const next = isWeekend ? weekendDays.filter((d) => d !== day) : [...weekendDays, day];
    onUpdateWeekendDays(next, `Updated weekly weekend schedule (${next.join(', ') || 'None'}).`);
  };

  const handleAddHoliday = (e: React.FormEvent) => {
    e.preventDefault();
    if (!holidayTitle.trim() || !holidayDate) return;
    const item: HolidayRecord = {
      id: `hol-${Date.now()}`,
      title: holidayTitle.trim(),
      date: holidayDate,
      type: holidayType,
    };
    const next = [...holidays, item].sort((a, b) => a.date.localeCompare(b.date));
    onUpdateHolidays(next, `Added ${holidayType} holiday "${item.title}" (${item.date}).`);
    setHolidayTitle('');
    setHolidayDate('');
  };

  const handleDeleteHoliday = (id: string) => {
    const target = holidays.find((h) => h.id === id);
    onUpdateHolidays(
      holidays.filter((h) => h.id !== id),
      `Removed holiday "${target?.title || id}".`
    );
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fade-in">
      {/* LEFT (7 cols): MULTI-MEDIUM CLASS, SECTION & SEAT CAPACITY MATRIX */}
      <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">
                Class, Medium & Section Seat Matrix
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Manage Bangla / English / custom mediums & adjust seats per section (− / + or click number)
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 self-start sm:self-center flex-shrink-0">
            <Users className="w-3 h-3" />
            <span>{filteredClasses.length} Classes • {totalSeats} Seats</span>
          </span>
        </div>

        {/* MEDIUM FILTER & CUSTOM MEDIUM MANAGER */}
        <div className="space-y-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedMediumFilter('All')}
              className={`px-3 py-1 rounded-full text-[10.5px] font-bold border transition-all ${
                selectedMediumFilter === 'All'
                  ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              All ({classes.length})
            </button>

            {mediums.map((med) => {
              const count = classes.filter((c) => c.medium === med).length;
              const isSelected = selectedMediumFilter === med;
              return (
                <div
                  key={med}
                  className={`inline-flex items-center gap-1 pl-3 pr-1.5 py-1 rounded-full text-[10.5px] font-bold border transition-all ${
                    isSelected
                      ? `${getMediumBadgeStyle(med)} ring-1 ring-current shadow-sm`
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedMediumFilter(med);
                      setClassMedium(med);
                    }}
                    className="flex items-center gap-1.5"
                  >
                    <span>{med}</span>
                    <span className="opacity-70 font-mono text-[9.5px]">({count})</span>
                  </button>
                  {mediums.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveMedium(med)}
                      className="p-0.5 rounded-full hover:bg-rose-500/20 hover:text-rose-400 transition-colors"
                      title={`Remove ${med}`}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setShowAddMedium((prev) => !prev)}
              className="px-2.5 py-1 rounded-full text-[10.5px] font-bold border border-dashed border-cyan-400/50 text-cyan-400 hover:bg-cyan-500/10 flex items-center gap-1 transition-all"
            >
              <Plus className="w-3 h-3" />
              <span>Add Medium</span>
            </button>
          </div>

          {showAddMedium && (
            <form
              onSubmit={handleAddMedium}
              className="flex items-center gap-2 p-2.5 rounded-2xl border border-cyan-400/30 bg-cyan-500/5 animate-fade-in"
            >
              <input
                type="text"
                value={newMediumInput}
                onChange={(e) => setNewMediumInput(e.target.value)}
                placeholder="e.g. Madrasah, Cambridge, Hifz, Vocational..."
                autoFocus
                className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-400"
              />
              <button
                type="submit"
                className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-black text-xs transition-all"
              >
                Save Medium
              </button>
              <button
                type="button"
                onClick={() => setShowAddMedium(false)}
                className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                <X className="w-4 h-4" />
              </button>
            </form>
          )}
        </div>

        {/* CLEAN 2-ROW ADD CLASS FORM (NO TRUNCATED DROPDOWNS) */}
        <form
          onSubmit={handleAddClass}
          className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5 text-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
            <input
              type="text"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              placeholder="Class name (e.g. Play, Class 5, O-Level)"
              className="sm:col-span-5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400"
            />
            <select
              value={selectedMediumFilter !== 'All' ? selectedMediumFilter : classMedium}
              onChange={(e) => {
                setClassMedium(e.target.value);
                if (selectedMediumFilter !== 'All') {
                  setSelectedMediumFilter(e.target.value);
                }
              }}
              className="sm:col-span-4 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400"
            >
              {mediums.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select
              value={classShift}
              onChange={(e) => setClassShift(e.target.value as 'Morning' | 'Day')}
              className="sm:col-span-3 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400"
            >
              <option value="Morning">Morning Shift</option>
              <option value="Day">Day Shift</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
            <input
              type="text"
              value={classSections}
              onChange={(e) => setClassSections(e.target.value)}
              placeholder="Sections (e.g. A, B, C)"
              className="sm:col-span-5 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-sky-400"
            />
            <div className="sm:col-span-4 flex items-center gap-2 px-3 py-1 rounded-xl border border-[var(--border-subtle)]">
              <span className="text-[10.5px] text-[var(--text-muted)] whitespace-nowrap">Default seats:</span>
              <input
                type="number"
                min={5}
                max={200}
                value={classCapacity}
                onChange={(e) => setClassCapacity(e.target.value)}
                className="w-full bg-transparent text-[var(--text-main)] font-mono font-bold focus:outline-none text-right"
              />
            </div>
            <button
              type="submit"
              className="sm:col-span-3 py-1.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold flex items-center justify-center gap-1 transition-all shadow-sm"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Class</span>
            </button>
          </div>
        </form>

        {/* SCROLLABLE CLASSES MATRIX LIST */}
        <div className="space-y-2.5 max-h-[460px] overflow-y-auto ios-scroll pr-1.5">
          {filteredClasses.length === 0 ? (
            <div className="py-10 text-center text-xs text-[var(--text-muted)] border border-dashed border-[var(--border-subtle)] rounded-2xl">
              No classes under <strong className="text-[var(--text-main)]">{selectedMediumFilter}</strong> yet. Use the form above to add one!
            </div>
          ) : (
            filteredClasses.map((cls) => {
              const clsTotalSeats = cls.sections.reduce((acc, s) => acc + s.capacity, 0);
              return (
                <div
                  key={cls.id}
                  className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/50 transition-all space-y-2.5"
                >
                  {/* Top Row: Class Name + Medium Badge + Shift Badge + Total Seats + Delete */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-black text-[var(--text-main)]">{cls.name}</span>

                      {/* Clickable Medium Pill */}
                      <button
                        type="button"
                        onClick={() => handleCycleMedium(cls.id)}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${getMediumBadgeStyle(
                          cls.medium
                        )}`}
                        title="Click to switch curriculum medium"
                      >
                        <BookOpen className="w-2.5 h-2.5" />
                        <span>{cls.medium}</span>
                      </button>

                      {/* Clickable Shift Pill */}
                      <button
                        type="button"
                        onClick={() => handleToggleShift(cls.id)}
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full transition-all ${
                          cls.shift === 'Morning'
                            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                            : 'bg-sky-500/15 text-sky-400 border border-sky-500/30'
                        }`}
                        title="Click to switch Morning / Day shift"
                      >
                        {cls.shift === 'Morning' ? (
                          <Sun className="w-2.5 h-2.5" />
                        ) : (
                          <Sunset className="w-2.5 h-2.5" />
                        )}
                        <span>{cls.shift}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <span className="text-[10.5px] font-mono font-bold text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full">
                        {clsTotalSeats} Total
                      </span>
                      <button
                        type="button"
                        disabled={classes.length <= 1}
                        onClick={() => handleDeleteClass(cls.id)}
                        className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 disabled:opacity-30 transition-all"
                        title="Remove class"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Sections with Individual Student Seat Capacity Controls (− / value / +) */}
                  <div className="flex items-center gap-2 flex-wrap">
                    {cls.sections.map((sec) => {
                      const seatKey = `${cls.id}::${sec.name}`;
                      const isEditing = editingSeatKey === seatKey;

                      return (
                        <div
                          key={sec.name}
                          className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1 rounded-full bg-black/5 dark:bg-white/[0.06] border border-[var(--border-subtle)] text-[10.5px]"
                        >
                          <span className="font-bold text-[var(--text-main)]">Sec {sec.name}</span>

                          <span className="h-3 w-[1px] bg-[var(--border-subtle)]" />

                          {/* Per-Section Capacity Stepper */}
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSectionCapacity(cls.id, sec.name, sec.capacity - 1)
                              }
                              className="w-4 h-4 rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors"
                              title={`Decrease Section ${sec.name} seats`}
                            >
                              <Minus className="w-2.5 h-2.5" />
                            </button>

                            {isEditing ? (
                              <input
                                type="number"
                                min={5}
                                max={200}
                                value={editingSeatVal}
                                autoFocus
                                onChange={(e) => setEditingSeatVal(e.target.value)}
                                onBlur={() => {
                                  const parsed = parseInt(editingSeatVal, 10);
                                  if (!Number.isNaN(parsed)) {
                                    handleUpdateSectionCapacity(cls.id, sec.name, parsed);
                                  }
                                  setEditingSeatKey(null);
                                }}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    const parsed = parseInt(editingSeatVal, 10);
                                    if (!Number.isNaN(parsed)) {
                                      handleUpdateSectionCapacity(cls.id, sec.name, parsed);
                                    }
                                    setEditingSeatKey(null);
                                  } else if (e.key === 'Escape') {
                                    setEditingSeatKey(null);
                                  }
                                }}
                                className="w-10 text-center font-mono font-bold text-cyan-400 bg-black/20 rounded px-1 focus:outline-none focus:ring-1 focus:ring-cyan-400"
                              />
                            ) : (
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingSeatKey(seatKey);
                                  setEditingSeatVal(String(sec.capacity));
                                }}
                                className="px-1 font-mono font-bold text-cyan-400 hover:underline"
                                title="Click to type exact seat capacity"
                              >
                                {sec.capacity}
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateSectionCapacity(cls.id, sec.name, sec.capacity + 1)
                              }
                              className="w-4 h-4 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white flex items-center justify-center transition-colors"
                              title={`Increase Section ${sec.name} seats`}
                            >
                              <Plus className="w-2.5 h-2.5" />
                            </button>
                          </div>

                          {cls.sections.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveSection(cls.id, sec.name)}
                              className="ml-0.5 text-[var(--text-muted)] hover:text-rose-400 transition-colors"
                              title={`Remove Section ${sec.name}`}
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}

                    <button
                      type="button"
                      onClick={() => handleAddSection(cls.id)}
                      className="text-[10.5px] font-bold px-2.5 py-1 rounded-full border border-dashed border-sky-400/50 text-sky-400 hover:bg-sky-500/10 transition-all"
                    >
                      + Section
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT (5 cols): ACADEMIC HOLIDAY & WORKING DAYS CALENDAR */}
      <div className="xl:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <div className="w-8 h-8 rounded-full bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-400">
            <CalendarDays className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-[var(--text-main)]">
              Working Days & Holiday Calendar
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Auto-excluded in monthly attendance calculations
            </p>
          </div>
        </div>

        {/* Weekly Off-Days Selector */}
        <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-[var(--text-main)]">Weekly Off Days (Weekend)</span>
            <span className="text-[10px] font-semibold text-rose-400">
              {weekendDays.length} off • {7 - weekendDays.length} working
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {WEEK_DAYS.map((day) => {
              const isOff = weekendDays.includes(day);
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleToggleWeekend(day)}
                  className={`py-2 rounded-xl text-[10.5px] font-bold border transition-all ${
                    isOff
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-400 shadow-sm'
                      : 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:brightness-110'
                  }`}
                  title={isOff ? `${day}: Weekend Off` : `${day}: Working Day`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>

        {/* Add Holiday Form */}
        <form
          onSubmit={handleAddHoliday}
          className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2 text-xs"
        >
          <label className="block text-[11px] font-bold text-[var(--text-main)]">
            Add Institutional / Govt Holiday
          </label>
          <input
            type="text"
            value={holidayTitle}
            onChange={(e) => setHolidayTitle(e.target.value)}
            placeholder="Holiday title (e.g. Pohela Boishakh)"
            className="w-full px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-amber-400"
          />
          <div className="grid grid-cols-12 gap-2">
            <input
              type="date"
              value={holidayDate}
              onChange={(e) => setHolidayDate(e.target.value)}
              className="col-span-5 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono text-[11px] focus:outline-none"
            />
            <select
              value={holidayType}
              onChange={(e) => setHolidayType(e.target.value as 'Govt' | 'Religious' | 'School')}
              className="col-span-4 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px] focus:outline-none"
            >
              <option value="Govt">Govt</option>
              <option value="Religious">Religious</option>
              <option value="School">School</option>
            </select>
            <button
              type="submit"
              className="col-span-3 py-1.5 px-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-black text-[11px] flex items-center justify-center gap-0.5 transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add</span>
            </button>
          </div>
        </form>

        {/* Scrollable Holidays List */}
        <div className="space-y-2 max-h-[300px] overflow-y-auto ios-scroll pr-1.5">
          {holidays.map((hol) => {
            const badgeStyle =
              hol.type === 'Govt'
                ? 'bg-emerald-500/15 text-emerald-400'
                : hol.type === 'Religious'
                ? 'bg-amber-500/15 text-amber-400'
                : 'bg-sky-500/15 text-sky-400';

            return (
              <div
                key={hol.id}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]"
              >
                <div className="min-w-0 pr-2">
                  <p className="text-xs font-bold text-[var(--text-main)] truncate">{hol.title}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">{hol.date}</span>
                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full ${badgeStyle}`}>
                      {hol.type}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteHoliday(hol.id)}
                  className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-all flex-shrink-0"
                  title="Remove holiday"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
