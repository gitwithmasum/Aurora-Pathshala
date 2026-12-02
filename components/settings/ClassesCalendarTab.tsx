'use client';

import React, { useState } from 'react';
import {
  Layers,
  CalendarDays,
  Plus,
  Trash2,
  Sun,
  Sunset,
  X,
  Users,
} from 'lucide-react';
import { ClassShiftConfig, HolidayRecord } from './admin-store';

interface ClassesCalendarTabProps {
  classes: ClassShiftConfig[];
  weekendDays: string[];
  holidays: HolidayRecord[];
  onUpdateClasses: (next: ClassShiftConfig[], logDetail: string) => void;
  onUpdateWeekendDays: (next: string[], logDetail: string) => void;
  onUpdateHolidays: (next: HolidayRecord[], logDetail: string) => void;
}

const WEEK_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const ClassesCalendarTab: React.FC<ClassesCalendarTabProps> = ({
  classes,
  weekendDays,
  holidays,
  onUpdateClasses,
  onUpdateWeekendDays,
  onUpdateHolidays,
}) => {
  // Add Class form state
  const [className, setClassName] = useState('');
  const [classShift, setClassShift] = useState<'Morning' | 'Day'>('Morning');
  const [classSections, setClassSections] = useState('A, B');
  const [classCapacity, setClassCapacity] = useState('45');

  // Add Holiday form state
  const [holidayTitle, setHolidayTitle] = useState('');
  const [holidayDate, setHolidayDate] = useState('');
  const [holidayType, setHolidayType] = useState<'Govt' | 'Religious' | 'School'>('Govt');

  const totalSeats = classes.reduce(
    (sum, cls) => sum + cls.sections.length * cls.capacityPerSection,
    0
  );

  const handleAddClass = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = className.trim();
    if (!trimmed) return;
    const parsedSections = classSections
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const sections = parsedSections.length > 0 ? parsedSections : ['A'];
    const cap = Math.max(10, Math.min(200, parseInt(classCapacity, 10) || 40));

    const nextItem: ClassShiftConfig = {
      id: `cls-${Date.now()}`,
      name: trimmed,
      shift: classShift,
      sections,
      capacityPerSection: cap,
    };
    onUpdateClasses([...classes, nextItem], `Added ${trimmed} (${classShift} shift, ${sections.length} sections).`);
    setClassName('');
  };

  const handleAddSection = (clsId: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target) return;
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const nextLetter =
      alphabet.split('').find((l) => !target.sections.includes(l)) || `S${target.sections.length + 1}`;
    const nextClasses = classes.map((c) =>
      c.id === clsId ? { ...c, sections: [...c.sections, nextLetter] } : c
    );
    onUpdateClasses(nextClasses, `Added Section ${nextLetter} to ${target.name}.`);
  };

  const handleRemoveSection = (clsId: string, section: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target || target.sections.length <= 1) return;
    const nextClasses = classes.map((c) =>
      c.id === clsId ? { ...c, sections: c.sections.filter((s) => s !== section) } : c
    );
    onUpdateClasses(nextClasses, `Removed Section ${section} from ${target.name}.`);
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

  const handleDeleteClass = (clsId: string) => {
    const target = classes.find((c) => c.id === clsId);
    if (!target || classes.length <= 1) return;
    onUpdateClasses(
      classes.filter((c) => c.id !== clsId),
      `Removed ${target.name} from class structure.`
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
      {/* LEFT (7 cols): CLASS, SECTION & SHIFT SETUP */}
      <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)]">
                Class, Section & Shift Matrix
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Configure active grades, shifts & seat capacity per section
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 text-[10.5px] font-bold px-3 py-1 rounded-full bg-sky-500/15 text-sky-400 self-start sm:self-center">
            <Users className="w-3 h-3" />
            <span>{classes.length} Classes • {totalSeats} Seats</span>
          </span>
        </div>

        {/* Inline Add Class Bar */}
        <form
          onSubmit={handleAddClass}
          className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] grid grid-cols-1 sm:grid-cols-12 gap-2 text-xs"
        >
          <input
            type="text"
            value={className}
            onChange={(e) => setClassName(e.target.value)}
            placeholder="Class name (e.g. Play, Class 5)"
            className="sm:col-span-4 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-sky-400"
          />
          <select
            value={classShift}
            onChange={(e) => setClassShift(e.target.value as 'Morning' | 'Day')}
            className="sm:col-span-2 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
          >
            <option value="Morning">Morning</option>
            <option value="Day">Day</option>
          </select>
          <input
            type="text"
            value={classSections}
            onChange={(e) => setClassSections(e.target.value)}
            placeholder="Sections (A, B)"
            className="sm:col-span-2 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] focus:outline-none"
          />
          <input
            type="number"
            min={10}
            max={200}
            value={classCapacity}
            onChange={(e) => setClassCapacity(e.target.value)}
            placeholder="Seats"
            className="sm:col-span-2 px-2.5 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] font-mono focus:outline-none"
          />
          <button
            type="submit"
            className="sm:col-span-2 py-1.5 px-3 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold flex items-center justify-center gap-1 transition-all shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </form>

        {/* Classes List */}
        <div className="space-y-2.5">
          {classes.map((cls) => (
            <div
              key={cls.id}
              className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/50 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-[var(--text-main)]">{cls.name}</span>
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
                    <span>{cls.shift} Shift</span>
                  </button>
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {cls.capacityPerSection} seats/sec
                  </span>
                </div>

                {/* Sections Pills */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  {cls.sections.map((sec) => (
                    <span
                      key={sec}
                      className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--text-main)] border border-[var(--border-subtle)]"
                    >
                      <span>Sec {sec}</span>
                      {cls.sections.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveSection(cls.id, sec)}
                          className="text-[var(--text-muted)] hover:text-rose-400"
                          title={`Remove Section ${sec}`}
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </span>
                  ))}
                  <button
                    type="button"
                    onClick={() => handleAddSection(cls.id)}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full border border-dashed border-sky-400/50 text-sky-400 hover:bg-sky-500/10 transition-all"
                  >
                    + Section
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 self-end sm:self-center flex-shrink-0">
                <span className="text-[10.5px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full">
                  {cls.sections.length * cls.capacityPerSection} Total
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
          ))}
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
              className="col-span-4 px-2 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold text-[11px] focus:outline-none"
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

        {/* Holidays List */}
        <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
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
