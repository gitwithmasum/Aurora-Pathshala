'use client';

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, ChevronLeft, ChevronRight, X } from 'lucide-react';

interface GlassDatePickerProps {
  value: string; // YYYY-MM-DD or ''
  onChange: (value: string) => void;
  className?: string;
  placeholder?: string;
  allowClear?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function parseIsoDate(iso: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (Number.isNaN(dt.getTime())) return null;
  return dt;
}

function toIsoDate(year: number, monthIndex: number, day: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function formatDisplayDate(iso: string): string {
  const dt = parseIsoDate(iso);
  if (!dt) return '';
  const day = String(dt.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS[dt.getMonth()];
  return `${day} ${mon} ${dt.getFullYear()}`;
}

export const GlassDatePicker: React.FC<GlassDatePickerProps> = ({
  value,
  onChange,
  className = '',
  placeholder = 'Select date',
  allowClear = false,
  ariaLabel,
  disabled = false,
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [viewMode, setViewMode] = useState<'days' | 'years'>('days');

  const parsedValue = useMemo(() => parseIsoDate(value), [value]);
  const today = useMemo(() => new Date(), []);
  const todayIso = useMemo(
    () => toIsoDate(today.getFullYear(), today.getMonth(), today.getDate()),
    [today]
  );

  const [viewYear, setViewYear] = useState<number>(() => (parsedValue || today).getFullYear());
  const [viewMonth, setViewMonth] = useState<number>(() => (parsedValue || today).getMonth());

  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (open) {
      const base = parsedValue || today;
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
      setViewMode('days');
    }
  }, [open, parsedValue, today]);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popW = 286;
    const popH = 336;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popH + 14 && rect.top > popH + 14;
    const clampedLeft = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popW - 8)
    );
    setCoords({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left: clampedLeft,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (open) updatePosition();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;

    const handleMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || popoverRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = (e: Event) => {
      if (popoverRef.current && e.target instanceof Node && popoverRef.current.contains(e.target)) {
        return;
      }
      updatePosition();
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleReposition);
    window.addEventListener('scroll', handleReposition, true);

    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleReposition);
      window.removeEventListener('scroll', handleReposition, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const prevMonthDays = new Date(viewYear, viewMonth, 0).getDate();

    const cells: { day: number; iso: string; currentMonth: boolean }[] = [];

    // Leading days from previous month
    const prevY = viewMonth === 0 ? viewYear - 1 : viewYear;
    const prevM = viewMonth === 0 ? 11 : viewMonth - 1;
    for (let i = firstDay - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      cells.push({ day: d, iso: toIsoDate(prevY, prevM, d), currentMonth: false });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({ day: d, iso: toIsoDate(viewYear, viewMonth, d), currentMonth: true });
    }

    // Trailing days to complete 42-cell (6-row) grid cleanly
    const nextY = viewMonth === 11 ? viewYear + 1 : viewYear;
    const nextM = viewMonth === 11 ? 0 : viewMonth + 1;
    let trailDay = 1;
    while (cells.length < 42) {
      cells.push({ day: trailDay, iso: toIsoDate(nextY, nextM, trailDay), currentMonth: false });
      trailDay += 1;
    }

    return cells;
  }, [viewYear, viewMonth]);

  const yearChoices = useMemo(() => {
    const years: number[] = [];
    for (let y = today.getFullYear() + 6; y >= 1970; y--) {
      years.push(y);
    }
    return years;
  }, [today]);

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const displayLabel = formatDisplayDate(value);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        aria-label={ariaLabel}
        aria-expanded={open}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={`aurora-input-trigger inline-flex items-center justify-between gap-2 text-left font-mono transition-all duration-200 cursor-pointer select-none ${
          open
            ? 'border-cyan-400/70 ring-2 ring-cyan-400/25 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
            : 'hover:border-[var(--primary)]/70'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      >
        <span className={`truncate ${displayLabel ? 'text-[var(--text-main)]' : 'text-[var(--text-muted)]'}`}>
          {displayLabel || placeholder}
        </span>
        <span className="inline-flex items-center gap-1 flex-shrink-0">
          {allowClear && value && (
            <span
              role="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-0.5 rounded-full hover:bg-rose-500/20 text-[var(--text-muted)] hover:text-rose-400 transition-colors"
              title="Clear date"
            >
              <X className="w-3 h-3" />
            </span>
          )}
          <Calendar
            className={`w-3.5 h-3.5 transition-colors ${
              open ? 'text-cyan-400' : 'text-[var(--primary)]'
            }`}
          />
        </span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={popoverRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 286,
              transform: coords.openUp ? 'translateY(-100%)' : 'none',
              zIndex: 9999,
            }}
            className="aurora-portal-menu rounded-3xl p-4 border border-[var(--border-strong)] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.65),0_0_22px_-6px_rgba(15,150,156,0.32)] backdrop-blur-md animate-fade-in overflow-hidden select-none"
          >
            {/* Theme-matched frosted surface */}
            <div
              className="absolute inset-0 pointer-events-none opacity-96"
              style={{ backgroundColor: 'var(--bg-card-solid)' }}
            />
            {/* Top futuristic neon hairline */}
            <div className="absolute top-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent pointer-events-none" />

            <div className="relative z-10 space-y-3">
              {/* Calendar Header */}
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setViewMode((m) => (m === 'days' ? 'years' : 'days'))}
                  className="px-3 py-1 rounded-full bg-black/10 dark:bg-white/5 hover:bg-cyan-500/15 border border-[var(--border-subtle)] text-xs font-black text-[var(--text-main)] hover:text-cyan-400 transition-all"
                  title="Click to jump year quickly"
                >
                  {MONTH_NAMES[viewMonth]} <span className="text-cyan-400">{viewYear}</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={handlePrevMonth}
                    className="w-7 h-7 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 hover:border-cyan-400/50 hover:text-cyan-400 text-[var(--text-muted)] flex items-center justify-center transition-all"
                    aria-label="Previous month"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNextMonth}
                    className="w-7 h-7 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 hover:border-cyan-400/50 hover:text-cyan-400 text-[var(--text-muted)] flex items-center justify-center transition-all"
                    aria-label="Next month"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {viewMode === 'years' ? (
                /* Quick Year Grid */
                <div className="grid grid-cols-4 gap-1.5 max-h-52 overflow-y-auto ios-scroll pr-1 py-1">
                  {yearChoices.map((yr) => (
                    <button
                      key={yr}
                      type="button"
                      onClick={() => {
                        setViewYear(yr);
                        setViewMode('days');
                      }}
                      className={`py-1.5 rounded-xl text-xs font-mono font-bold transition-all ${
                        yr === viewYear
                          ? 'bg-gradient-to-tr from-[var(--primary)] to-cyan-400 text-white shadow-md'
                          : 'text-[var(--text-main)] hover:bg-black/10 dark:hover:bg-white/10'
                      }`}
                    >
                      {yr}
                    </button>
                  ))}
                </div>
              ) : (
                <>
                  {/* Weekday Labels */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {WEEKDAYS.map((wd) => (
                      <span
                        key={wd}
                        className={`text-[10px] font-black uppercase py-1 ${
                          wd === 'Fr' || wd === 'Sa' ? 'text-rose-400/85' : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {wd}
                      </span>
                    ))}
                  </div>

                  {/* Day Grid */}
                  <div className="grid grid-cols-7 gap-1 text-center">
                    {calendarCells.map((cell) => {
                      const isSelected = cell.iso === value;
                      const isToday = cell.iso === todayIso;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => {
                            onChange(cell.iso);
                            setOpen(false);
                          }}
                          className={`w-8 h-8 mx-auto rounded-full text-[11.5px] font-mono flex items-center justify-center transition-all duration-150 ${
                            isSelected
                              ? 'bg-gradient-to-tr from-[var(--primary)] via-teal-400 to-cyan-400 text-white font-black shadow-[0_0_16px_rgba(34,211,238,0.55)] scale-105'
                              : isToday
                              ? 'ring-1 ring-emerald-400 text-emerald-400 font-black hover:bg-emerald-500/15'
                              : cell.currentMonth
                              ? 'text-[var(--text-main)] font-semibold hover:bg-[var(--primary)]/20 hover:text-cyan-300'
                              : 'text-[var(--text-muted)]/40 hover:bg-black/5 dark:hover:bg-white/5'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* Bottom Action Strip */}
              <div className="flex items-center justify-between pt-2.5 border-t border-[var(--border-subtle)] text-[11px]">
                {allowClear ? (
                  <button
                    type="button"
                    onClick={() => {
                      onChange('');
                      setOpen(false);
                    }}
                    className="px-2.5 py-1 rounded-full text-rose-400 hover:bg-rose-500/10 font-bold transition-colors"
                  >
                    Clear
                  </button>
                ) : (
                  <span className="text-[10px] font-mono text-[var(--text-muted)]">
                    {value || 'Pick date'}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onChange(todayIso);
                    setOpen(false);
                  }}
                  className="px-3 py-1 rounded-full bg-cyan-500/15 text-cyan-400 hover:bg-cyan-500 hover:text-slate-950 font-black transition-all"
                >
                  Today
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
