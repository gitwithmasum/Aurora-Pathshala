'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Droplets,
  Library,
  Wrench,
  Bell,
  ShieldCheck,
  Phone,
  Mail,
  Send,
  Trash2,
  Calculator,
  Pin,
  ExternalLink,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Search,
  Printer,
  Copy,
  Check,
  Bookmark,
  Play,
  Pause,
  RotateCcw,
  Timer,
  Link2,
  Plus,
  FileText,
  HeartPulse,
  Bus,
  CheckCheck,
} from 'lucide-react';
import { NoticeItem, SchoolSettings, Student } from '@/types';
import { calculateBangladeshGrade } from '@/components/academics/academics-store';
import {
  AnonymousBloodGroupStat,
  normalizeAdmissionKey,
  ScholarLeaveRequest,
  ScholarSubjectItem,
} from './scholar-data';

function escHtml(val?: string | number | null): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ============================================================================
// 1. PRIVACY-SAFE BLOOD SEARCH + COMPATIBILITY MATRIX + EMERGENCY REQUEST DESK
// ============================================================================
const BLOOD_COMPATIBILITY: Record<string, { receiveFrom: string[]; donateTo: string[] }> = {
  'O-': {
    receiveFrom: ['O-'],
    donateTo: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
  },
  'O+': {
    receiveFrom: ['O-', 'O+'],
    donateTo: ['O+', 'A+', 'B+', 'AB+'],
  },
  'A-': {
    receiveFrom: ['O-', 'A-'],
    donateTo: ['A-', 'A+', 'AB-', 'AB+'],
  },
  'A+': {
    receiveFrom: ['O-', 'O+', 'A-', 'A+'],
    donateTo: ['A+', 'AB+'],
  },
  'B-': {
    receiveFrom: ['O-', 'B-'],
    donateTo: ['B-', 'B+', 'AB-', 'AB+'],
  },
  'B+': {
    receiveFrom: ['O-', 'O+', 'B-', 'B+'],
    donateTo: ['B+', 'AB+'],
  },
  'AB-': {
    receiveFrom: ['O-', 'A-', 'B-', 'AB-'],
    donateTo: ['AB-', 'AB+'],
  },
  'AB+': {
    receiveFrom: ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
    donateTo: ['AB+'],
  },
};

export const ScholarBloodSearchTab: React.FC<{
  scholar: Student;
  bloodStats: AnonymousBloodGroupStat[];
  schoolSettings: SchoolSettings;
  schoolName: string;
}> = ({ scholar, bloodStats, schoolSettings, schoolName }) => {
  const [selectedGroup, setSelectedGroup] = useState<string>('ALL');
  const [compatGroup, setCompatGroup] = useState<string>(() => {
    const own = (scholar.bloodGroup || '').trim().toUpperCase().replace(/\s+/g, '');
    return BLOOD_COMPATIBILITY[own] ? own : 'O+';
  });

  // Emergency request builder (strictly routes to official school desk — zero private donor exposure)
  const [reqGroup, setReqGroup] = useState<string>('O+');
  const [reqUnits, setReqUnits] = useState<string>('1 Bag');
  const [reqHospital, setReqHospital] = useState<string>('');
  const [reqUrgency, setReqUrgency] = useState<'Critical (Immediate)' | 'Within 24 Hours' | 'Planned'>(
    'Critical (Immediate)'
  );
  const [copiedEmergency, setCopiedEmergency] = useState(false);

  const activeList = useMemo(
    () =>
      selectedGroup === 'ALL'
        ? bloodStats
        : bloodStats.filter((b) => b.group === selectedGroup),
    [bloodStats, selectedGroup]
  );

  const totalRegistered = bloodStats.reduce((sum, b) => sum + b.count, 0);
  const compat = BLOOD_COMPATIBILITY[compatGroup] || BLOOD_COMPATIBILITY['O+'];

  const emergencyMessage = `URGENT BLOOD COORDINATION REQUEST — ${schoolName}\nNeeded Group: ${reqGroup} (${reqUnits})\nUrgency: ${reqUrgency}\nHospital/Location: ${
    reqHospital.trim() || 'To be confirmed'
  }\nRequested By: ${scholar.name} (Student ID: ${scholar.admissionNo}, Class ${scholar.class})\nPlease assist via official school medical desk.`;

  const handleCopyEmergency = async () => {
    try {
      await navigator.clipboard.writeText(emergencyMessage);
      setCopiedEmergency(true);
      setTimeout(() => setCopiedEmergency(false), 2500);
    } catch {
      // ignore
    }
  };

  const handleWhatsAppDesk = () => {
    const digits = (schoolSettings.phone || '').replace(/\D/g, '');
    const base = digits ? `https://wa.me/${digits.startsWith('88') ? digits : `88${digits}`}?text=` : 'https://wa.me/?text=';
    window.open(`${base}${encodeURIComponent(emergencyMessage)}`, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Droplets className="w-5 h-5 text-rose-500" />
            <span>Campus Blood Availability &amp; Emergency Desk</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Privacy-protected anonymous campus blood registry &amp; compatibility reference
          </p>
        </div>

        <div className="px-4 py-2 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-xs font-black text-rose-700 dark:text-rose-300">
          My Blood Group:{' '}
          <span className="font-mono text-sm ml-1">{scholar.bloodGroup || 'Not Set'}</span>
        </div>
      </div>

      {/* Privacy Notice */}
      <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 flex items-start gap-3 text-xs">
        <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 flex-shrink-0 mt-0.5" />
        <p className="text-[var(--text-main)] leading-relaxed">
          <strong>Student Privacy Protected:</strong> Individual student/staff names and phone
          numbers are never exposed. Only anonymous group counts are displayed — use the Official{' '}
          <strong>{schoolName}</strong> Emergency Desk below for verified coordination.
        </p>
      </div>

      {/* Group Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedGroup('ALL')}
          className={`px-3.5 py-1.5 rounded-full text-xs font-black border transition-all ${
            selectedGroup === 'ALL'
              ? 'bg-rose-600 text-white border-transparent'
              : 'glass-panel text-[var(--text-main)]'
          }`}
        >
          All Groups ({totalRegistered})
        </button>
        {bloodStats.map((b) => (
          <button
            key={b.group}
            type="button"
            onClick={() => {
              setSelectedGroup(b.group);
              setCompatGroup(b.group);
            }}
            className={`px-3.5 py-1.5 rounded-full text-xs font-mono font-black border transition-all ${
              selectedGroup === b.group
                ? 'bg-rose-600 text-white border-transparent'
                : 'glass-panel text-[var(--text-main)]'
            }`}
          >
            {b.group}
          </button>
        ))}
      </div>

      {/* Anonymous Blood Group Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        {activeList.map((stat) => (
          <button
            key={stat.group}
            type="button"
            onClick={() => setCompatGroup(stat.group)}
            className={`glass-panel rounded-3xl p-5 text-center space-y-2 hover:border-rose-400/60 transition-all ${
              stat.isOwnGroup ? 'ring-2 ring-rose-500/60' : ''
            }`}
          >
            <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto font-mono text-base font-black">
              {stat.group}
            </div>
            <p className="text-2xl font-black text-[var(--text-main)]">{stat.count}</p>
            <p className="text-[10.5px] text-[var(--text-muted)]">
              {stat.count === 1 ? 'Registered Donor' : 'Registered Donors'}
            </p>
            {stat.isOwnGroup && (
              <span className="inline-block px-2 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-black uppercase">
                Your Group
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Blood Compatibility Matrix + Emergency Coordination Request Builder */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Interactive Compatibility Checker */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <HeartPulse className="w-4 h-4 text-rose-500" />
              <span>Blood Compatibility Checker</span>
            </h3>
            <select
              value={compatGroup}
              onChange={(e) => setCompatGroup(e.target.value)}
              aria-label="Check compatibility for blood group"
              className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-mono font-black text-rose-600 dark:text-rose-300"
            >
              {Object.keys(BLOOD_COMPATIBILITY).map((g) => (
                <option key={g} value={g}>
                  Group {g}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30 space-y-2">
              <p className="font-black text-emerald-700 dark:text-emerald-300">
                {compatGroup} Can Receive Blood From:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {compat.receiveFrom.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-mono text-[11px] font-black"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-sky-500/10 border border-sky-400/30 space-y-2">
              <p className="font-black text-sky-700 dark:text-sky-300">
                {compatGroup} Can Donate Blood To:
              </p>
              <div className="flex flex-wrap gap-1.5">
                {compat.donateTo.map((g) => (
                  <span
                    key={g}
                    className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-mono text-[11px] font-black"
                  >
                    {g}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Official Emergency Coordination Desk Builder */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5 border-rose-400/30">
          <div>
            <p className="text-[10px] font-black uppercase tracking-wider text-rose-600 dark:text-rose-400">
              Official Campus Medical Desk
            </p>
            <h3 className="text-sm font-black text-[var(--text-main)] mt-0.5">
              Quick Emergency Request Builder
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <select
              value={reqGroup}
              onChange={(e) => setReqGroup(e.target.value)}
              className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold"
            >
              {Object.keys(BLOOD_COMPATIBILITY).map((g) => (
                <option key={g} value={g}>
                  Need: {g}
                </option>
              ))}
            </select>
            <select
              value={reqUnits}
              onChange={(e) => setReqUnits(e.target.value)}
              className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            >
              <option value="1 Bag">1 Bag</option>
              <option value="2 Bags">2 Bags</option>
              <option value="3 Bags">3 Bags</option>
              <option value="4+ Bags">4+ Bags</option>
            </select>
            <input
              type="text"
              value={reqHospital}
              onChange={(e) => setReqHospital(e.target.value)}
              placeholder="Hospital / Clinic Name"
              className="col-span-2 px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
            <select
              value={reqUrgency}
              onChange={(e) =>
                setReqUrgency(
                  e.target.value as 'Critical (Immediate)' | 'Within 24 Hours' | 'Planned'
                )
              }
              className="col-span-2 px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            >
              <option value="Critical (Immediate)">Urgency: Critical (Immediate)</option>
              <option value="Within 24 Hours">Urgency: Within 24 Hours</option>
              <option value="Planned">Urgency: Planned Procedure</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {schoolSettings.phone && (
              <a
                href={`tel:${schoolSettings.phone}`}
                className="px-3.5 py-2 rounded-full bg-rose-600 hover:bg-rose-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Desk</span>
              </a>
            )}
            <button
              type="button"
              onClick={handleWhatsAppDesk}
              className="px-3.5 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>WhatsApp Desk</span>
            </button>
            <button
              type="button"
              onClick={() => void handleCopyEmergency()}
              className="px-3.5 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5"
            >
              {copiedEmergency ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-500" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Request</span>
                </>
              )}
            </button>
            {schoolSettings.email && (
              <a
                href={`mailto:${schoolSettings.email}?subject=Emergency%20Blood%20Request&body=${encodeURIComponent(
                  emergencyMessage
                )}`}
                className="px-3 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1"
              >
                <Mail className="w-3.5 h-3.5 text-sky-500" />
                <span>Email</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// 2. DIGITAL LIBRARY & STUDY HUB (POMODORO TIMER + PERSONAL BOOKMARKS + SYLLABUS)
// ============================================================================
interface StudyBookmark {
  id: string;
  title: string;
  url: string;
  subject: string;
}

const POMODORO_MODES = [
  { key: 'focus', label: 'Focus 25m', seconds: 25 * 60 },
  { key: 'short', label: 'Break 5m', seconds: 5 * 60 },
  { key: 'long', label: 'Long 15m', seconds: 15 * 60 },
] as const;

export const ScholarLibraryTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  schoolCode: string;
}> = ({ scholar, subjects, schoolCode }) => {
  const scope = `${(schoolCode || 'SCHOOL').trim().toUpperCase()}::${
    normalizeAdmissionKey(scholar.admissionNo) || 'SELF'
  }`;
  const studyKey = `aurora-scholar-study-progress::${schoolCode}::${scholar.admissionNo}`;
  const bookmarkKey = `aurora-scholar-bookmarks-v1::${scope}`;
  const pomoKey = `aurora-scholar-pomo-count::${scope}::${new Date().toISOString().slice(0, 10)}`;

  const [search, setSearch] = useState('');
  const [completedIds, setCompletedIds] = useState<string[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const raw = localStorage.getItem(studyKey);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Pomodoro state
  const [pomoMode, setPomoMode] = useState<'focus' | 'short' | 'long'>('focus');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [running, setRunning] = useState<boolean>(false);
  const [sessionsToday, setSessionsToday] = useState<number>(() => {
    if (typeof window === 'undefined') return 0;
    try {
      return Number(localStorage.getItem(pomoKey) || '0') || 0;
    } catch {
      return 0;
    }
  });

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          if (pomoMode === 'focus') {
            setSessionsToday((c) => {
              const next = c + 1;
              try {
                localStorage.setItem(pomoKey, String(next));
              } catch {
                // ignore
              }
              return next;
            });
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, pomoMode, pomoKey]);

  const switchPomoMode = (mode: 'focus' | 'short' | 'long') => {
    setRunning(false);
    setPomoMode(mode);
    const found = POMODORO_MODES.find((m) => m.key === mode) || POMODORO_MODES[0];
    setSecondsLeft(found.seconds);
  };

  // Personal Study Bookmarks
  const [bookmarks, setBookmarks] = useState<StudyBookmark[]>([]);
  const [bmTitle, setBmTitle] = useState('');
  const [bmUrl, setBmUrl] = useState('');
  const [bmSubject, setBmSubject] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(bookmarkKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setBookmarks(parsed as StudyBookmark[]);
      }
    } catch {
      // ignore
    }
  }, [bookmarkKey]);

  const saveBookmarks = (next: StudyBookmark[]) => {
    setBookmarks(next);
    try {
      localStorage.setItem(bookmarkKey, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleAddBookmark = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bmTitle.trim() || !bmUrl.trim()) return;
    let url = bmUrl.trim();
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const item: StudyBookmark = {
      id: `bm-${Date.now()}`,
      title: bmTitle.trim(),
      url,
      subject: bmSubject || subjects[0]?.name || 'General',
    };
    saveBookmarks([item, ...bookmarks]);
    setBmTitle('');
    setBmUrl('');
  };

  const toggleReady = (id: string) => {
    setCompletedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(studyKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const filteredSubjects = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return subjects;
    return subjects.filter(
      (s) => s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)
    );
  }, [subjects, search]);

  const progressPct =
    subjects.length > 0 ? Math.round((completedIds.length / subjects.length) * 100) : 0;

  const minsStr = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secsStr = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Library className="w-5 h-5 text-teal-500" />
            <span>Digital Library &amp; Focus Study Hub</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Personal Pomodoro study timer, saved study links &amp; Class {scholar.class} NCTB
            syllabus shelf
          </p>
        </div>
        <a
          href="https://nctb.gov.bd"
          target="_blank"
          rel="noopener noreferrer"
          className="px-4 py-2 rounded-full bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors"
        >
          <span>Official NCTB e-Books</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      {/* Top Interactive Duo: Pomodoro Focus Timer + Personal Study Bookmarks Vault */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Built-In Pomodoro Focus Timer */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Timer className="w-4 h-4 text-teal-500" />
              <span>Pomodoro Focus Timer</span>
            </h3>
            <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-black">
              {sessionsToday} Focus Session(s) Today
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            {POMODORO_MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                onClick={() => switchPomoMode(m.key)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  pomoMode === m.key
                    ? 'bg-teal-600 text-white border-transparent shadow-sm'
                    : 'glass-pill text-[var(--text-main)]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="py-4 rounded-2xl bg-black/[0.03] dark:bg-white/[0.04] border border-[var(--border-subtle)] text-center space-y-3">
            <p className="text-4xl sm:text-5xl font-mono font-black tracking-wider text-[var(--text-main)]">
              {minsStr}:{secsStr}
            </p>
            <div className="flex items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setRunning((r) => !r)}
                className="px-5 py-2 rounded-full bg-teal-600 hover:bg-teal-500 text-white text-xs font-black flex items-center gap-1.5 shadow-sm transition-colors"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{running ? 'Pause' : 'Start Focus'}</span>
              </button>
              <button
                type="button"
                onClick={() => switchPomoMode(pomoMode)}
                className="px-3.5 py-2 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            </div>
          </div>
        </div>

        {/* Personal Study Links & Bookmarks Vault */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-sky-500" />
              <span>My Saved Study Links ({bookmarks.length})</span>
            </h3>
            <span className="text-[10px] text-[var(--text-muted)]">Private Vault</span>
          </div>

          <form onSubmit={handleAddBookmark} className="space-y-2 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={bmTitle}
                onChange={(e) => setBmTitle(e.target.value)}
                placeholder="Resource title (e.g., Physics Ch-3 PDF)"
                className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
              />
              <select
                value={bmSubject}
                onChange={(e) => setBmSubject(e.target.value)}
                className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
              >
                <option value="">General</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                required
                value={bmUrl}
                onChange={(e) => setBmUrl(e.target.value)}
                placeholder="https://youtube.com/... or Google Drive link"
                className="flex-1 px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-2xl bg-[var(--primary)] text-white font-black flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Save</span>
              </button>
            </div>
          </form>

          {bookmarks.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-4 text-center">
              Save your favorite video classes, Drive notes, or PDF guides here for quick access.
            </p>
          ) : (
            <div className="space-y-2 max-h-40 overflow-y-auto ios-scroll pr-1">
              {bookmarks.map((bm) => (
                <div
                  key={bm.id}
                  className="p-2.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs"
                >
                  <a
                    href={bm.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-w-0 flex-1 hover:text-[var(--primary)] transition-colors"
                  >
                    <p className="font-bold text-[var(--text-main)] truncate flex items-center gap-1">
                      <span>{bm.title}</span>
                      <ExternalLink className="w-3 h-3 flex-shrink-0 text-sky-500" />
                    </p>
                    <p className="text-[10px] text-[var(--text-muted)] truncate">{bm.subject}</p>
                  </a>
                  <button
                    type="button"
                    onClick={() => saveBookmarks(bookmarks.filter((x) => x.id !== bm.id))}
                    className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                    title="Delete link"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Syllabus Revision Shelf */}
      <div className="glass-panel rounded-3xl p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-black text-[var(--text-main)]">
            My Exam Revision Readiness ({completedIds.length}/{subjects.length} subjects •{' '}
            {progressPct}%)
          </span>
          <div className="relative w-full sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter textbooks..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)]"
            />
          </div>
        </div>
        <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-teal-500 to-emerald-400 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredSubjects.map((sub) => {
          const done = completedIds.includes(sub.id);
          return (
            <div
              key={sub.id}
              className={`glass-panel rounded-3xl p-5 flex flex-col justify-between gap-4 border transition-all ${
                done ? 'border-emerald-400/50 bg-emerald-500/[0.04]' : ''
              }`}
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-700 dark:text-teal-300">
                    {sub.code}
                  </span>
                  <span className="text-[10px] text-[var(--text-muted)]">Class {scholar.class}</span>
                </div>
                <h3 className="text-sm font-black text-[var(--text-main)]">
                  {sub.name} — Textbook &amp; Guide
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Board syllabus • Full {sub.fullMarks} Marks • Instructor: {sub.teacherName}
                </p>
              </div>

              <button
                type="button"
                onClick={() => toggleReady(sub.id)}
                className={`w-full py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors ${
                  done
                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-400/40'
                    : 'bg-black/[0.03] dark:bg-white/[0.05] text-[var(--text-main)] border-[var(--border-subtle)] hover:border-[var(--primary)]'
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>{done ? 'Revision Complete' : 'Mark Revision Ready'}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. UTILITIES & LEAVE (FORMAL LEAVE LETTER PRINT + BONAFIDE GENERATOR + GPA)
// ============================================================================
export const ScholarUtilitiesTab: React.FC<{
  scholar: Student;
  subjects: ScholarSubjectItem[];
  leaves: ScholarLeaveRequest[];
  schoolName: string;
  schoolAddress?: string;
  currentSession: string;
  onAddLeave: (item: ScholarLeaveRequest) => void;
  onDeleteLeave: (id: string) => void;
}> = ({
  scholar,
  subjects,
  leaves,
  schoolName,
  schoolAddress,
  currentSession,
  onAddLeave,
  onDeleteLeave,
}) => {
  const [utilSubTab, setUtilSubTab] = useState<'leave' | 'bonafide' | 'gpa'>('leave');

  // Leave form state
  const [category, setCategory] = useState<ScholarLeaveRequest['category']>('Sick Leave');
  const [fromDate, setFromDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [toDate, setToDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState<string>('');
  const [guardianName, setGuardianName] = useState<string>(
    scholar.guardianName || scholar.fatherName || ''
  );
  const [leaveSavedMsg, setLeaveSavedMsg] = useState<string>('');

  // Bonafide / Studentship Certificate application generator
  const [bonafidePurpose, setBonafidePurpose] = useState<string>('Passport Application');
  const [bonafideNote, setBonafideNote] = useState<string>('');
  const [copiedBonafide, setCopiedBonafide] = useState(false);

  // GPA Calculator state
  const calcSubjects = useMemo(
    () =>
      subjects.length > 0
        ? subjects
        : [
            { id: 'c1', code: 'BNG', name: 'Bengali', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c2', code: 'ENG', name: 'English', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c3', code: 'MTH', name: 'Mathematics', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
            { id: 'c4', code: 'SCI', name: 'Science', type: 'Compulsory' as const, fullMarks: 100, passMarks: 33, teacherName: '' },
          ],
    [subjects]
  );

  const [simMarks, setSimMarks] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    calcSubjects.forEach((s) => {
      initial[s.id] = 82;
    });
    return initial;
  });

  const simSummary = useMemo(() => {
    let gpaSum = 0;
    let failed = false;
    calcSubjects.forEach((s) => {
      const m = Number(simMarks[s.id] ?? 80);
      const res = calculateBangladeshGrade(m, s.fullMarks);
      if (!res.passed) failed = true;
      gpaSum += res.gpa;
    });
    const avg = failed ? 0 : calcSubjects.length > 0 ? gpaSum / calcSubjects.length : 0;
    const grade = failed
      ? 'F'
      : avg >= 5
      ? 'A+'
      : avg >= 4
      ? 'A'
      : avg >= 3.5
      ? 'A-'
      : avg >= 3
      ? 'B'
      : avg >= 2
      ? 'C'
      : 'D';
    return { gpa: avg.toFixed(2), grade, failed };
  }, [calcSubjects, simMarks]);

  const printFormalLetter = (params: {
    docTitle: string;
    subjectLine: string;
    bodyParagraphs: string[];
    guardianLine?: string;
  }) => {
    if (typeof window === 'undefined') return;
    const todayStr = new Date().toLocaleDateString('en-GB');
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — ${escHtml(params.docTitle)}</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 20mm 18mm; font-family: Georgia, 'Times New Roman', serif; color: #0f172a; line-height: 1.7; font-size: 13.5px; }
  </style>
</head>
<body>
  <div style="max-width:680px;margin:0 auto;">
    <div style="text-align:right;font-family:-apple-system,sans-serif;font-size:12px;color:#475569;margin-bottom:20px;">Date: ${escHtml(todayStr)}</div>
    <p style="margin:0 0 16px;">
      To,<br/>
      <strong>The Principal / Head of Institution</strong><br/>
      ${escHtml(schoolName)}<br/>
      ${escHtml(schoolAddress || '')}
    </p>
    <p style="margin:0 0 18px;font-family:-apple-system,sans-serif;font-size:13px;">
      <strong>Subject: ${escHtml(params.subjectLine)}</strong>
    </p>
    <p style="margin:0 0 12px;">Respected Sir / Madam,</p>
    ${params.bodyParagraphs.map((p) => `<p style="margin:0 0 12px;text-align:justify;">${escHtml(p)}</p>`).join('')}
    <p style="margin:18px 0 36px;">
      Yours obediently,<br/>
      <strong>${escHtml(scholar.name)}</strong><br/>
      Student ID: ${escHtml(scholar.admissionNo)}<br/>
      Class: ${escHtml(scholar.class)} (${escHtml(scholar.section)}) | Roll: #${escHtml(scholar.roll)}<br/>
      Session: ${escHtml(currentSession)}
    </p>
    <div style="display:flex;justify-content:space-between;gap:30px;padding-top:26px;font-family:-apple-system,sans-serif;font-size:11px;color:#334155;">
      <div style="text-align:center;"><div style="width:150px;border-top:1px solid #475569;padding-top:5px;">Student Signature</div></div>
      ${
        params.guardianLine
          ? `<div style="text-align:center;"><div style="width:170px;border-top:1px solid #475569;padding-top:5px;">Guardian (${escHtml(
              params.guardianLine
            )})</div></div>`
          : ''
      }
      <div style="text-align:center;"><div style="width:150px;border-top:1px solid #475569;padding-top:5px;">Class Teacher / Principal</div></div>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=820,height=940');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  const handleSubmitLeave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    const start = new Date(`${fromDate}T00:00:00`);
    const end = new Date(`${toDate}T00:00:00`);
    const days =
      !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && end >= start
        ? Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1
        : 1;

    const newItem: ScholarLeaveRequest = {
      id: `lv-${Date.now()}`,
      category,
      fromDate,
      toDate: end >= start ? toDate : fromDate,
      days,
      reason: reason.trim(),
      guardianName: guardianName.trim() || 'Guardian',
      status: 'Submitted',
      createdAt: new Date().toLocaleDateString(),
    };
    onAddLeave(newItem);
    setReason('');
    setLeaveSavedMsg('Leave application saved — you can print the formal letter anytime.');
    setTimeout(() => setLeaveSavedMsg(''), 3500);
  };

  const bonafideText = `Date: ${new Date().toLocaleDateString('en-GB')}\n\nTo,\nThe Principal,\n${schoolName}\n\nSubject: Application for Bonafide / Studentship Certificate (${bonafidePurpose})\n\nRespected Sir / Madam,\n\nWith due respect, I beg to state that I am ${scholar.name}, a regular student of Class ${scholar.class} (Section ${scholar.section}), Roll #${scholar.roll}, Student ID ${scholar.admissionNo}, Academic Session ${currentSession} at ${schoolName}.\n\nI urgently require an official Bonafide / Studentship Certificate for the purpose of ${bonafidePurpose}.${
    bonafideNote.trim() ? ` ${bonafideNote.trim()}` : ''
  }\n\nI therefore kindly request you to issue me a Bonafide Certificate at your earliest convenience.\n\nYours obediently,\n${scholar.name}\nID: ${scholar.admissionNo} | Class ${scholar.class} (${scholar.section})`;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Wrench className="w-5 h-5 text-cyan-500" />
            <span>Student Utilities &amp; Formal Letters</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Printable Leave Application, Bonafide Certificate Request &amp; NCTB 5.00 GPA Simulator
          </p>
        </div>

        <div className="glass-pill p-1 rounded-2xl flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setUtilSubTab('leave')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              utilSubTab === 'leave'
                ? 'bg-[var(--primary)] text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            Leave Letter
          </button>
          <button
            type="button"
            onClick={() => setUtilSubTab('bonafide')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              utilSubTab === 'bonafide'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Bonafide Letter</span>
          </button>
          <button
            type="button"
            onClick={() => setUtilSubTab('gpa')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1 transition-all ${
              utilSubTab === 'gpa'
                ? 'bg-violet-600 text-white shadow-sm'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>GPA Calculator</span>
          </button>
        </div>
      </div>

      {utilSubTab === 'leave' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={handleSubmitLeave} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <h3 className="text-sm font-black text-[var(--text-main)]">New Leave Application</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  Leave Type
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as ScholarLeaveRequest['category'])}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                >
                  <option value="Sick Leave">Sick Leave</option>
                  <option value="Family Emergency">Family Emergency</option>
                  <option value="Academic / Competition">Academic / Competition</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  Guardian Name
                </label>
                <input
                  type="text"
                  value={guardianName}
                  onChange={(e) => setGuardianName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  From Date
                </label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                  To Date
                </label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Reason for Leave
              </label>
              <textarea
                rows={3}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Briefly explain the reason for absence..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] resize-none"
              />
            </div>

            {leaveSavedMsg && (
              <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{leaveSavedMsg}</span>
              </p>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 rounded-2xl bg-[var(--primary)] text-white text-xs font-black flex items-center justify-center gap-1.5 shadow-sm hover:brightness-110 transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Save Leave Request</span>
            </button>
          </form>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
            <h3 className="text-sm font-black text-[var(--text-main)]">
              My Leave History &amp; Formal Letters ({leaves.length})
            </h3>
            {leaves.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                Submit a leave request on the left to save it and print a formal Principal letter.
              </p>
            ) : (
              <div className="space-y-2.5 text-xs">
                {leaves.map((lv) => (
                  <div
                    key={lv.id}
                    className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-black text-[var(--text-main)]">
                        {lv.category} ({lv.days}d)
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            printFormalLetter({
                              docTitle: `Leave Application (${lv.category})`,
                              subjectLine: `Application for ${lv.category} (${lv.days} day${
                                lv.days > 1 ? 's' : ''
                              })`,
                              bodyParagraphs: [
                                `With due respect, I beg to state that I am ${scholar.name}, a student of Class ${scholar.class} (Section ${scholar.section}), Roll #${scholar.roll}, Student ID ${scholar.admissionNo} of your esteemed institution.`,
                                `I will be unable to attend my classes from ${lv.fromDate} to ${lv.toDate} (${lv.days} day${
                                  lv.days > 1 ? 's' : ''
                                }) due to the following reason: ${lv.reason}.`,
                                `I therefore kindly request you to grant me leave of absence for the mentioned period and oblige thereby.`,
                              ],
                              guardianLine: lv.guardianName,
                            })
                          }
                          className="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[10px] font-black flex items-center gap-1"
                        >
                          <Printer className="w-3 h-3" />
                          <span>Print Letter</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteLeave(lv.id)}
                          className="p-1 text-rose-500 hover:bg-rose-500/10 rounded-lg"
                          title="Delete"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[11px] font-mono text-[var(--text-muted)]">
                      {lv.fromDate} → {lv.toDate} • Guardian: {lv.guardianName}
                    </p>
                    <p className="text-[11px] text-[var(--text-main)]">{lv.reason}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {utilSubTab === 'bonafide' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
            <h3 className="text-sm font-black text-[var(--text-main)]">
              Bonafide / Studentship Certificate Application
            </h3>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Purpose of Certificate
              </label>
              <select
                value={bonafidePurpose}
                onChange={(e) => setBonafidePurpose(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
              >
                <option value="Passport Application">Passport Application</option>
                <option value="Student Bank Account Opening">Student Bank Account Opening</option>
                <option value="Education Scholarship / Stipend">
                  Education Scholarship / Stipend
                </option>
                <option value="National Olympiad / Competition Registration">
                  National Olympiad / Competition Registration
                </option>
                <option value="Official Identity Verification">
                  Official Identity Verification
                </option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">
                Additional Note (Optional)
              </label>
              <textarea
                rows={3}
                value={bonafideNote}
                onChange={(e) => setBonafideNote(e.target.value)}
                placeholder="Any specific wording or submission deadline..."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] resize-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() =>
                  printFormalLetter({
                    docTitle: 'Bonafide Certificate Application',
                    subjectLine: `Application for Bonafide / Studentship Certificate (${bonafidePurpose})`,
                    bodyParagraphs: [
                      `With due respect, I beg to state that I am ${scholar.name}, a regular student of Class ${scholar.class} (Section ${scholar.section}), Roll #${scholar.roll}, Student ID ${scholar.admissionNo}, Academic Session ${currentSession} at ${schoolName}.`,
                      `I urgently require an official Bonafide / Studentship Certificate for the purpose of ${bonafidePurpose}.${
                        bonafideNote.trim() ? ` ${bonafideNote.trim()}` : ''
                      }`,
                      `I therefore kindly request you to issue me a Bonafide Certificate at your earliest convenience.`,
                    ],
                  })
                }
                className="flex-1 py-2.5 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black flex items-center justify-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Formal Letter</span>
              </button>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(bonafideText);
                    setCopiedBonafide(true);
                    setTimeout(() => setCopiedBonafide(false), 2500);
                  } catch {
                    // ignore
                  }
                }}
                className="px-4 py-2.5 rounded-2xl glass-pill text-xs font-bold text-[var(--text-main)] flex items-center gap-1.5"
              >
                {copiedBonafide ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-2">
            <p className="text-[11px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Live Letter Preview
            </p>
            <pre className="whitespace-pre-wrap font-serif text-xs text-[var(--text-main)] bg-black/[0.025] dark:bg-white/[0.04] p-4 rounded-2xl border border-[var(--border-subtle)] leading-relaxed">
              {bonafideText}
            </pre>
          </div>
        </div>
      )}

      {utilSubTab === 'gpa' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-violet-600/15 via-sky-500/10 to-emerald-500/10 border border-violet-400/30">
            <div>
              <p className="text-[10.5px] font-black uppercase tracking-wider text-violet-600 dark:text-violet-300 flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Projected NCTB 5.00 Result</span>
              </p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Adjust expected marks below to estimate your target GPA
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-2xl font-mono font-black text-[var(--text-main)]">
                  GPA {simSummary.gpa}
                </p>
                <p className="text-[10.5px] font-bold text-emerald-600 dark:text-emerald-400">
                  {simSummary.failed ? '1+ Subject Below Pass' : 'Passed All Subjects'}
                </p>
              </div>
              <span
                className={`w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-black ${
                  simSummary.failed
                    ? 'bg-rose-500 text-white'
                    : 'bg-gradient-to-br from-emerald-500 to-teal-500 text-white'
                }`}
              >
                {simSummary.grade}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {calcSubjects.map((sub) => {
              const val = simMarks[sub.id] ?? 80;
              const g = calculateBangladeshGrade(val, sub.fullMarks);
              return (
                <div
                  key={sub.id}
                  className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-main)]">{sub.name}</span>
                    <span className="font-mono font-black text-[var(--text-main)]">
                      {val}/{sub.fullMarks}{' '}
                      <span
                        className={`ml-1 px-1.5 py-0.5 rounded-md text-[10px] ${
                          g.passed
                            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                            : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        }`}
                      >
                        {g.grade}
                      </span>
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={sub.fullMarks}
                    value={val}
                    onChange={(e) =>
                      setSimMarks((prev) => ({ ...prev, [sub.id]: Number(e.target.value) }))
                    }
                    className="w-full accent-violet-500"
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// 4. CAMPUS NOTICES (CATEGORY CHIPS + SAVED BOOKMARKS + MARK ALL READ + PRINT)
// ============================================================================
export const ScholarNoticesTab: React.FC<{
  notices: NoticeItem[];
  scholar: Student;
  schoolCode: string;
  schoolName: string;
  onMarkRead: (id: string) => void;
}> = ({ notices, scholar, schoolCode, schoolName, onMarkRead }) => {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'pinned' | 'saved'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  const savedKey = `aurora-scholar-saved-notices::${(schoolCode || 'SCHOOL')
    .trim()
    .toUpperCase()}::${normalizeAdmissionKey(scholar.admissionNo) || 'SELF'}`;
  const [savedIds, setSavedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(savedKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setSavedIds(parsed as string[]);
      }
    } catch {
      // ignore
    }
  }, [savedKey]);

  const toggleSaveNotice = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        localStorage.setItem(savedKey, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleMarkAllRead = () => {
    notices.forEach((n) => {
      if (!n.isRead) onMarkRead(n.id);
    });
  };

  const handlePrintNotice = (n: NoticeItem) => {
    if (typeof window === 'undefined') return;
    const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${escHtml(schoolName)} — Official Circular</title>
  <style>
    @page { size: A4 portrait; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
    body { margin: 0; padding: 16mm 15mm; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a; }
  </style>
</head>
<body>
  <div style="max-width:700px;margin:0 auto;border:1.5px solid #cbd5e1;border-radius:18px;overflow:hidden;">
    <div style="background:#063D3A;color:#fff;padding:18px 22px;border-bottom:4px solid #f59e0b;">
      <h1 style="margin:0;font-size:20px;font-weight:900;text-transform:uppercase;">${escHtml(schoolName)}</h1>
      <p style="margin:4px 0 0;font-size:11.5px;color:#fcd34d;font-weight:700;">OFFICIAL CAMPUS CIRCULAR • ${escHtml(
        n.category || 'General'
      )}</p>
    </div>
    <div style="padding:22px;">
      <div style="display:flex;justify-content:space-between;font-size:11px;color:#64748b;margin-bottom:14px;font-family:ui-monospace,monospace;">
        <span>Date: ${escHtml(n.date)}</span>
        <span>Audience: ${escHtml(n.targetRole)}</span>
      </div>
      <h2 style="margin:0 0 14px;font-size:18px;font-weight:900;color:#0f172a;">${escHtml(n.title)}</h2>
      <p style="margin:0;font-size:13.5px;line-height:1.75;color:#334155;white-space:pre-wrap;">${escHtml(
        n.content
      )}</p>
    </div>
  </div>
  <script>window.onload=function(){setTimeout(function(){window.print();},250);};</script>
</body>
</html>`;
    const popup = window.open('', '_blank', 'width=820,height=880');
    if (popup) {
      popup.document.open();
      popup.document.write(html);
      popup.document.close();
    }
  };

  const categories = ['All', 'Academic', 'Exam', 'Holiday', 'Fee', 'Urgent', 'General'];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notices.filter((n) => {
      if (filter === 'unread' && n.isRead) return false;
      if (filter === 'pinned' && !n.isPinned) return false;
      if (filter === 'saved' && !savedIds.includes(n.id)) return false;
      if (categoryFilter !== 'All' && (n.category || 'General') !== categoryFilter) return false;
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q) ||
        (n.category || '').toLowerCase().includes(q)
      );
    });
  }, [notices, search, filter, categoryFilter, savedIds]);

  const unreadCount = notices.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-[var(--text-main)] flex items-center gap-2">
              <Bell className="w-5 h-5 text-sky-500" />
              <span>Campus Notices &amp; Circulars</span>
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Official announcements published for Students &amp; Parents
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:border-emerald-400 flex items-center gap-1"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark All Read</span>
              </button>
            )}
            <div className="relative w-48 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search notices..."
                className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)]"
              />
            </div>
          </div>
        </div>

        {/* Status + Category Chips */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { k: 'all', label: 'All' },
                { k: 'unread', label: `Unread (${unreadCount})` },
                { k: 'pinned', label: 'Pinned' },
                { k: 'saved', label: `Saved (${savedIds.length})` },
              ] as const
            ).map((f) => (
              <button
                key={f.k}
                type="button"
                onClick={() => setFilter(f.k)}
                className={`px-3 py-1 rounded-full text-[11px] font-bold border transition-all ${
                  filter === f.k
                    ? 'bg-[var(--primary)] text-white border-transparent'
                    : 'glass-pill text-[var(--text-main)]'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-1 rounded-full text-[10.5px] font-bold border transition-all ${
                  categoryFilter === cat
                    ? 'bg-sky-600 text-white border-transparent'
                    : 'glass-pill text-[var(--text-muted)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
        {filtered.length === 0 ? (
          <p className="text-xs text-[var(--text-muted)] py-8 text-center">
            No matching student or parent notices right now.
          </p>
        ) : (
          filtered.map((n) => {
            const isSaved = savedIds.includes(n.id);
            return (
              <div
                key={n.id}
                onClick={() => onMarkRead(n.id)}
                className={`p-4 rounded-2xl border cursor-pointer transition-colors ${
                  !n.isRead
                    ? 'bg-sky-500/[0.08] border-sky-400/40'
                    : 'bg-black/[0.025] dark:bg-white/[0.04] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-black text-[var(--text-main)] flex items-center gap-1.5">
                    {n.isPinned && <Pin className="w-3.5 h-3.5 text-amber-500" />}
                    {!n.isRead ? (
                      <AlertCircle className="w-3.5 h-3.5 text-sky-500" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                    )}
                    <span>{n.title}</span>
                  </p>
                  <div
                    className="flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {n.category && (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-sky-500/15 text-sky-700 dark:text-sky-300">
                        {n.category}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-[var(--text-muted)]">{n.date}</span>
                    <button
                      type="button"
                      onClick={() => toggleSaveNotice(n.id)}
                      className={`p-1.5 rounded-full transition-colors ${
                        isSaved
                          ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300'
                          : 'text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                      title={isSaved ? 'Remove Bookmark' : 'Save Notice'}
                    >
                      <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handlePrintNotice(n)}
                      className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-emerald-600 hover:bg-emerald-500/10 transition-colors"
                      title="Print Circular"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-[11.5px] text-[var(--text-muted)] mt-2 leading-relaxed">
                  {n.content}
                </p>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

// ============================================================================
// 5. SMART ID & PROFILE: EMERGENCY MEDICAL & CAMPUS PASS QUICK STRIP
// ============================================================================
export const ScholarProfileQuickStrip: React.FC<{
  scholar: Student;
}> = ({ scholar }) => {
  const [copied, setCopied] = useState(false);

  const handleCopyMedical = async () => {
    const text = `Student Emergency Card — ${scholar.name} (${scholar.admissionNo})\nBlood Group: ${
      scholar.bloodGroup || 'On File'
    }\nEmergency Contact: ${scholar.guardianName || scholar.fatherName} (${
      scholar.emergencyContact || scholar.contact
    })\nMedical Notes: ${scholar.medicalNotes || 'None reported'}\nTransport Route: ${
      scholar.transportRoute || 'Self / Guardian Drop'
    }`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3 text-xs">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-rose-500/10 border border-rose-400/30">
          <HeartPulse className="w-4 h-4 text-rose-500" />
          <span>
            Blood: <strong className="font-mono text-rose-600 dark:text-rose-300">{scholar.bloodGroup || 'On File'}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-sky-500/10 border border-sky-400/30">
          <Phone className="w-3.5 h-3.5 text-sky-500" />
          <span>
            Emergency: <strong className="font-mono">{scholar.emergencyContact || scholar.contact}</strong>
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/30">
          <Bus className="w-3.5 h-3.5 text-emerald-500" />
          <span>
            Transport: <strong>{scholar.transportRoute || 'Self / Campus'}</strong>
          </span>
        </div>
        {scholar.medicalNotes && (
          <span className="px-3 py-1.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 font-semibold text-amber-700 dark:text-amber-300">
            Note: {scholar.medicalNotes}
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={() => void handleCopyMedical()}
        className="px-3.5 py-1.5 rounded-full glass-pill text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] flex items-center gap-1.5"
      >
        {copied ? (
          <>
            <Check className="w-3.5 h-3.5 text-emerald-500" />
            <span className="text-emerald-600 dark:text-emerald-400">Copied!</span>
          </>
        ) : (
          <>
            <Copy className="w-3.5 h-3.5" />
            <span>Copy Emergency Card</span>
          </>
        )}
      </button>
    </div>
  );
};
