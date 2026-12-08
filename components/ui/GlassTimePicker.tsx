'use client';

import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock, Check, ChevronDown } from 'lucide-react';

interface GlassTimePickerProps {
  value: string; // e.g. '08:30 AM'
  onChange: (next: string) => void;
  label?: string;
  className?: string;
  ariaLabel?: string;
}

const HOURS = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
const QUICK_MINUTES = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse12hTime(raw: string): { hour: string; minute: string; meridiem: 'AM' | 'PM' } {
  const match = (raw || '').trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match) {
    const hNum = Math.min(12, Math.max(1, Number(match[1]) || 8));
    const mNum = Math.min(59, Math.max(0, Number(match[2]) || 0));
    return {
      hour: String(hNum).padStart(2, '0'),
      minute: String(mNum).padStart(2, '0'),
      meridiem: match[3].toUpperCase() === 'PM' ? 'PM' : 'AM',
    };
  }
  return { hour: '08', minute: '30', meridiem: 'AM' };
}

function format12hTime(hour: string, minute: string, meridiem: 'AM' | 'PM'): string {
  const h = String(Math.min(12, Math.max(1, Number(hour) || 8))).padStart(2, '0');
  const m = String(Math.min(59, Math.max(0, Number(minute) || 0))).padStart(2, '0');
  return `${h}:${m} ${meridiem}`;
}

export const GlassTimePicker: React.FC<GlassTimePickerProps> = ({
  value,
  onChange,
  label,
  className = '',
  ariaLabel,
}) => {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; openUp: boolean }>({
    top: 0,
    left: 0,
    openUp: false,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const parsed = parse12hTime(value);

  useEffect(() => {
    setMounted(true);
  }, []);

  const updatePosition = () => {
    if (!triggerRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const popWidth = 286;
    const popHeight = 295;
    const spaceBelow = window.innerHeight - rect.bottom;
    const openUp = spaceBelow < popHeight + 12 && rect.top > popHeight + 12;
    const clampedLeft = Math.min(
      Math.max(8, rect.left),
      Math.max(8, window.innerWidth - popWidth - 8)
    );
    setCoords({
      top: openUp ? rect.top - 8 : rect.bottom + 8,
      left: clampedLeft,
      openUp,
    });
  };

  useLayoutEffect(() => {
    if (open) updatePosition();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    const onReposition = () => updatePosition();

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onReposition);
    window.addEventListener('scroll', onReposition, true);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onReposition);
      window.removeEventListener('scroll', onReposition, true);
    };
  }, [open]);

  const setPart = (next: Partial<{ hour: string; minute: string; meridiem: 'AM' | 'PM' }>) => {
    const h = next.hour ?? parsed.hour;
    const m = next.minute ?? parsed.minute;
    const mer = next.meridiem ?? parsed.meridiem;
    onChange(format12hTime(h, m, mer));
  };

  const stepMinute = (delta: number) => {
    const cur = Number(parsed.minute) || 0;
    const wrapped = (cur + delta + 60) % 60;
    setPart({ minute: String(wrapped).padStart(2, '0') });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={ariaLabel || label || 'Select time'}
        aria-expanded={open}
        onClick={() => setOpen((p) => !p)}
        className={`aurora-input-trigger inline-flex items-center justify-between gap-2 text-left transition-all duration-200 cursor-pointer select-none ${
          open
            ? 'border-cyan-400/70 ring-2 ring-cyan-400/25 shadow-[0_0_16px_rgba(34,211,238,0.18)]'
            : 'hover:border-[var(--primary)]/70'
        } ${className}`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Clock className="w-3.5 h-3.5 text-cyan-500 flex-shrink-0" />
          <span className="truncate">
            {label && (
              <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mr-1.5">
                {label}
              </span>
            )}
            <span className="font-mono font-black text-[var(--text-main)]">
              {format12hTime(parsed.hour, parsed.minute, parsed.meridiem)}
            </span>
          </span>
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 flex-shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-cyan-400' : 'text-[var(--text-muted)]'
          }`}
        />
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={menuRef}
            style={{
              position: 'fixed',
              top: coords.top,
              left: coords.left,
              width: 286,
              transform: coords.openUp ? 'translateY(-100%)' : 'none',
              zIndex: 9999,
            }}
            className="aurora-portal-menu rounded-3xl p-3.5 border border-[var(--border-strong)] shadow-[0_22px_50px_-12px_rgba(0,0,0,0.6),0_0_24px_-6px_rgba(15,150,156,0.35)] backdrop-blur-md animate-fade-in overflow-hidden"
          >
            <div
              className="absolute inset-0 pointer-events-none opacity-95"
              style={{ backgroundColor: 'var(--bg-card-solid)' }}
            />
            <div className="absolute top-0 left-4 right-4 h-[1px] bg-gradient-to-r from-transparent via-cyan-400/70 to-transparent pointer-events-none" />

            <div className="relative z-10 space-y-3 text-xs">
              {/* Live Digital Readout + AM/PM Switch */}
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                    {label || 'Time'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full font-mono font-black text-sm text-[var(--primary)] bg-[var(--primary)]/12 border border-[var(--primary)]/30">
                    {parsed.hour}:{parsed.minute} {parsed.meridiem}
                  </span>
                </div>
                <div className="flex items-center p-0.5 rounded-full bg-black/10 dark:bg-white/10 border border-[var(--border-subtle)]">
                  {(['AM', 'PM'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPart({ meridiem: m })}
                      className={`px-2.5 py-1 rounded-full text-[10.5px] font-black transition-all ${
                        parsed.meridiem === m
                          ? 'bg-[var(--primary)] text-white shadow-sm'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
              </div>

              {/* Hour Grid */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                  Hour (1 – 12)
                </p>
                <div className="grid grid-cols-6 gap-1">
                  {HOURS.map((h) => {
                    const active = parsed.hour === h;
                    return (
                      <button
                        key={h}
                        type="button"
                        onClick={() => setPart({ hour: h })}
                        className={`py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-gradient-to-r from-[var(--primary)] to-cyan-500 text-white shadow-sm'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-[var(--text-main)] hover:bg-[var(--primary)]/15'
                        }`}
                      >
                        {h}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Minute Grid + Fine 1-Minute Control */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                    Minute (Exact or 5m)
                  </p>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => stepMinute(-1)}
                      className="w-6 h-6 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] font-black text-[var(--text-main)] hover:bg-[var(--primary)]/20"
                      title="-1 minute"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={59}
                      value={Number(parsed.minute)}
                      onChange={(e) => {
                        const n = Math.min(59, Math.max(0, Number(e.target.value) || 0));
                        setPart({ minute: String(n).padStart(2, '0') });
                      }}
                      className="w-11 py-0.5 text-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono font-bold text-[11px] text-[var(--text-main)]"
                      aria-label="Exact minute"
                    />
                    <button
                      type="button"
                      onClick={() => stepMinute(1)}
                      className="w-6 h-6 rounded-lg bg-black/[0.05] dark:bg-white/[0.08] font-black text-[var(--text-main)] hover:bg-[var(--primary)]/20"
                      title="+1 minute"
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {QUICK_MINUTES.map((min) => {
                    const active = parsed.minute === min;
                    return (
                      <button
                        key={min}
                        type="button"
                        onClick={() => setPart({ minute: min })}
                        className={`py-1.5 rounded-xl font-mono text-[11px] font-bold transition-all ${
                          active
                            ? 'bg-gradient-to-r from-sky-500 to-cyan-500 text-white shadow-sm'
                            : 'bg-black/[0.04] dark:bg-white/[0.06] text-[var(--text-main)] hover:bg-sky-500/15'
                        }`}
                      >
                        :{min}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setOpen(false)}
                className="w-full py-2 rounded-full bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-md hover:brightness-110 transition-all"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Apply Time</span>
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
