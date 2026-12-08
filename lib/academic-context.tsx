'use client';

import React, { createContext, useContext, useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { Student, SchoolSettings, UserProfile, NoticeItem } from '@/types';
import {
  initialSchoolSettings,
  initialCurrentUser,
  initialStudentRajKumar,
  sampleStudentsList,
  sampleNotices,
} from '@/lib/data/initial-data';
import { useAuth } from '@/lib/auth-context';
import {
  deleteNoticeRow,
  fetchSchoolNoticesRows,
  fetchSchoolStudentsRows,
  insertFeeTransactionRow,
  subscribeToRowLevelRealtime,
  upsertNoticeRow,
  upsertNoticesBatchRows,
  upsertStudentRow,
  upsertStudentsBatchRows,
} from '@/lib/supabase/row-sync';

export type SessionStartMonth = 'jul' | 'jan';

export interface SessionItem {
  id: string;
  isAuto: boolean;
  isCurrentAuto: boolean;
  isUpcoming: boolean;
  isPinned: boolean;
  isArchived: boolean;
}

const SESSION_STORAGE_KEY = 'aurora-pathshala-session-config-v1';
const SCHOOL_SETTINGS_STORAGE_KEY = 'aurora-pathshala-school-settings-v1';
const NOTICES_STORAGE_KEY = 'aurora-pathshala-notices-v1';
const STUDENTS_STORAGE_KEY = 'aurora-pathshala-students-v1';

interface StoredSessionConfig {
  currentSession?: string;
  sessionStartMonth?: SessionStartMonth;
  autoGenerateSessions?: boolean;
  customSessions?: string[];
  pinnedSessions?: string[];
  archivedSessions?: string[];
}

function getCurrentAcademicStartYear(mode: SessionStartMonth, date: Date = new Date()): number {
  const year = date.getFullYear();
  const month = date.getMonth() + 1; // 1-12
  if (mode === 'jan') return year;
  // Bangladesh Jul-Jun academic year: July (7) starts the new academic year
  return month >= 7 ? year : year - 1;
}

export function formatSessionLabel(startYear: number, mode: SessionStartMonth): string {
  if (mode === 'jan') {
    return String(startYear);
  }
  return `${startYear}-${String(startYear + 1).slice(-2)}`;
}

function parseSessionStartYear(label: string): number {
  const match = label.match(/\d{4}/);
  return match ? parseInt(match[0], 10) : 0;
}

function buildAutoSessions(mode: SessionStartMonth, futureYears = 2, pastYears = 5): string[] {
  const currentStartYear = getCurrentAcademicStartYear(mode);
  const list: string[] = [];
  for (let offset = futureYears; offset >= -pastYears; offset--) {
    list.push(formatSessionLabel(currentStartYear + offset, mode));
  }
  return list;
}

interface AcademicContextType {
  schoolSettings: SchoolSettings;
  updateSchoolSettings: (settings: Partial<SchoolSettings>) => void;
  currentUser: UserProfile;
  currentSession: string;
  setCurrentSession: (session: string) => void;
  sessions: string[];
  allSessions: SessionItem[];
  autoDetectedSession: string;
  sessionStartMonth: SessionStartMonth;
  setSessionStartMonth: (mode: SessionStartMonth) => void;
  autoGenerateSessions: boolean;
  setAutoGenerateSessions: (enabled: boolean) => void;
  pinnedSessions: string[];
  addCustomSession: (session: string) => { ok: boolean; error?: string };
  removeCustomSession: (session: string) => void;
  togglePinSession: (session: string) => void;
  toggleArchiveSession: (session: string) => void;
  resetSessionsToAuto: () => void;
  notices: NoticeItem[];
  unreadNoticeCount: number;
  addNotice: (notice: NoticeItem) => void;
  updateNotice: (notice: NoticeItem) => void;
  deleteNotice: (id: string) => void;
  togglePinNotice: (id: string) => void;
  toggleArchiveNotice: (id: string) => void;
  markNoticeRead: (id: string) => void;
  markAllNoticesRead: () => void;
  students: Student[];
  selectedStudent: Student;
  setSelectedStudent: (student: Student) => void;
  addNewStudent: (student: Student) => void;
  updateStudent: (student: Student) => void;
  activeView: string;
  setActiveView: (view: string) => void;
  language: 'en' | 'bn';
  setLanguage: (lang: 'en' | 'bn') => void;
  globalSearch: string;
  setGlobalSearch: (search: string) => void;
}

interface SidebarContextType {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
}

const AcademicContext = createContext<AcademicContextType | undefined>(undefined);
const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

export function AcademicProvider({ children }: { children: React.ReactNode }) {
  const {
    user: authUser,
    activeSchool,
    pushCloudModule,
    syncActiveSchoolName,
    lastRemoteSyncAt,
    isDemoMode,
  } = useAuth();

  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(initialSchoolSettings);
  const currentUser = useMemo<UserProfile>(() => {
    if (!authUser) return initialCurrentUser;
    return {
      ...initialCurrentUser,
      id: authUser.id,
      name: authUser.fullName || initialCurrentUser.name,
      email: authUser.email || initialCurrentUser.email,
      role: activeSchool?.role || initialCurrentUser.role,
      avatarUrl: authUser.avatarUrl || initialCurrentUser.avatarUrl,
      status: 'online',
    };
  }, [authUser, activeSchool?.role]);

  const skipSessionPushRef = useRef<boolean>(false);
  const skipStudentsPushRef = useRef<boolean>(false);

  const [sessionStartMonth, setSessionStartMonthState] = useState<SessionStartMonth>('jul');
  const [autoGenerateSessions, setAutoGenerateSessions] = useState<boolean>(true);
  const [customSessions, setCustomSessions] = useState<string[]>([]);
  const [pinnedSessions, setPinnedSessions] = useState<string[]>([]);
  const [archivedSessions, setArchivedSessions] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState<boolean>(false);

  const autoDetectedSession = useMemo(
    () => formatSessionLabel(getCurrentAcademicStartYear(sessionStartMonth), sessionStartMonth),
    [sessionStartMonth]
  );

  const [currentSession, setCurrentSessionState] = useState<string>(() =>
    formatSessionLabel(getCurrentAcademicStartYear('jul'), 'jul')
  );

  const [notices, setNotices] = useState<NoticeItem[]>(sampleNotices);
  const [students, setStudents] = useState<Student[]>(sampleStudentsList);
  const [selectedStudent, setSelectedStudent] = useState<Student>(initialStudentRajKumar);
  const [activeView, setActiveView] = useState<string>('dashboard'); // Open Dashboard by default on PC, laptop & mobile
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

  const hydrateFromLocalCache = useCallback((isRemoteSync = false) => {
    if (isRemoteSync) {
      skipSessionPushRef.current = true;
      skipStudentsPushRef.current = true;
    }

    try {
      const rawSettings = localStorage.getItem(SCHOOL_SETTINGS_STORAGE_KEY);
      if (rawSettings) {
        const parsedSettings = JSON.parse(rawSettings);
        if (parsedSettings && typeof parsedSettings === 'object') {
          setSchoolSettings((prev) => ({ ...prev, ...parsedSettings }));
        }
      } else if (isRemoteSync) {
        setSchoolSettings(initialSchoolSettings);
      }
    } catch {
      // Ignore storage read errors
    }

    try {
      const rawNotices = localStorage.getItem(NOTICES_STORAGE_KEY);
      if (rawNotices) {
        const parsedNotices = JSON.parse(rawNotices);
        if (Array.isArray(parsedNotices)) {
          setNotices(parsedNotices);
        }
      } else if (isRemoteSync) {
        setNotices(sampleNotices);
      }
    } catch {
      // Ignore storage read errors
    }

    try {
      const rawStudents = localStorage.getItem(STUDENTS_STORAGE_KEY);
      if (rawStudents) {
        const parsedStudents = JSON.parse(rawStudents);
        if (Array.isArray(parsedStudents) && parsedStudents.length > 0) {
          setStudents(parsedStudents);
          setSelectedStudent((prev) => parsedStudents.find((s: Student) => s.id === prev.id) || parsedStudents[0]);
        }
      } else if (isRemoteSync) {
        setStudents(sampleStudentsList);
        setSelectedStudent(sampleStudentsList[0]);
      }
    } catch {
      // Ignore storage read errors
    }

    try {
      const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw) {
        const parsed: StoredSessionConfig = JSON.parse(raw);
        const mode: SessionStartMonth = parsed.sessionStartMonth === 'jan' ? 'jan' : 'jul';
        setSessionStartMonthState(mode);
        if (typeof parsed.autoGenerateSessions === 'boolean') {
          setAutoGenerateSessions(parsed.autoGenerateSessions);
        }
        if (Array.isArray(parsed.customSessions)) {
          setCustomSessions(parsed.customSessions.filter((s) => typeof s === 'string'));
        }
        if (Array.isArray(parsed.pinnedSessions)) {
          setPinnedSessions(parsed.pinnedSessions.filter((s) => typeof s === 'string'));
        }
        if (Array.isArray(parsed.archivedSessions)) {
          setArchivedSessions(parsed.archivedSessions.filter((s) => typeof s === 'string'));
        }
        if (typeof parsed.currentSession === 'string' && parsed.currentSession.trim()) {
          setCurrentSessionState(parsed.currentSession);
        } else {
          setCurrentSessionState(formatSessionLabel(getCurrentAcademicStartYear(mode), mode));
        }
      }
    } catch {
      // Ignore storage read errors
    }
  }, []);

  // Load persisted session & school settings on client mount
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      setSidebarCollapsed(true);
    }
    hydrateFromLocalCache(false);
    setHydrated(true);
  }, [hydrateFromLocalCache]);

  // Live <300ms Realtime Cloud Sync: re-hydrate when another device pushes updates or school switches
  useEffect(() => {
    if (!hydrated || lastRemoteSyncAt === 0) return;
    hydrateFromLocalCache(true);
  }, [hydrated, lastRemoteSyncAt, hydrateFromLocalCache]);

  const cloudSchoolId = !isDemoMode && activeSchool?.schoolId ? activeSchool.schoolId : null;
  const isScholarRole =
    activeSchool?.role === 'student' || activeSchool?.role === 'parent';

  // Phase 2: Row-Level PostgreSQL Hydration & <300ms Per-Row Realtime Merging
  // Eliminates concurrent Last-Write-Wins overwrites across 100+ teachers & accountants!
  useEffect(() => {
    if (!hydrated || !cloudSchoolId) return;
    let active = true;

    const loadNormalizedRows = async () => {
      const [studentRows, noticeRows] = await Promise.all([
        fetchSchoolStudentsRows(cloudSchoolId),
        fetchSchoolNoticesRows(cloudSchoolId),
      ]);
      if (!active) return;

      if (studentRows && studentRows.length > 0) {
        skipStudentsPushRef.current = true;
        setStudents(studentRows);
        setSelectedStudent((prev) => studentRows.find((s) => s.id === prev.id) || studentRows[0]);
        try {
          localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(studentRows));
        } catch {
          // ignore
        }
      } else if (studentRows && studentRows.length === 0 && !isScholarRole) {
        // First-time seamless migration (staff/admin only): seed existing cached students into row-level table once
        try {
          const raw = localStorage.getItem(STUDENTS_STORAGE_KEY);
          const cached = raw ? (JSON.parse(raw) as Student[]) : [];
          if (Array.isArray(cached) && cached.length > 0) {
            void upsertStudentsBatchRows(cloudSchoolId, cached);
          }
        } catch {
          // ignore
        }
      }

      if (noticeRows && noticeRows.length > 0) {
        setNotices(noticeRows);
        try {
          localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(noticeRows));
        } catch {
          // ignore
        }
      } else if (noticeRows && noticeRows.length === 0 && !isScholarRole) {
        try {
          const raw = localStorage.getItem(NOTICES_STORAGE_KEY);
          const cached = raw ? (JSON.parse(raw) as NoticeItem[]) : [];
          if (Array.isArray(cached) && cached.length > 0) {
            void upsertNoticesBatchRows(cloudSchoolId, cached);
          }
        } catch {
          // ignore
        }
      }
    };

    void loadNormalizedRows();

    const unsubscribeRows = subscribeToRowLevelRealtime(cloudSchoolId, {
      onStudentUpsert: (remoteStudent) => {
        if (!active) return;
        skipStudentsPushRef.current = true;
        setStudents((prev) => {
          const exists = prev.some((s) => s.id === remoteStudent.id);
          const next = exists
            ? prev.map((s) => (s.id === remoteStudent.id ? remoteStudent : s))
            : [remoteStudent, ...prev];
          try {
            localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
        setSelectedStudent((prev) => (prev.id === remoteStudent.id ? remoteStudent : prev));
      },
      onStudentDelete: (deletedId) => {
        if (!active) return;
        skipStudentsPushRef.current = true;
        setStudents((prev) => {
          const next = prev.filter((s) => s.id !== deletedId);
          try {
            localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      },
      onNoticeUpsert: (remoteNotice) => {
        if (!active) return;
        setNotices((prev) => {
          const exists = prev.some((n) => n.id === remoteNotice.id);
          const next = exists
            ? prev.map((n) => (n.id === remoteNotice.id ? remoteNotice : n))
            : [remoteNotice, ...prev];
          try {
            localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      },
      onNoticeDelete: (deletedId) => {
        if (!active) return;
        setNotices((prev) => {
          const next = prev.filter((n) => n.id !== deletedId);
          try {
            localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore
          }
          return next;
        });
      },
    });

    return () => {
      active = false;
      unsubscribeRows();
    };
  }, [hydrated, cloudSchoolId, isScholarRole]);

  // Only seed active cloud school's name when local settings still hold the default demo placeholder;
  // NEVER overwrite a renamed custom schoolSettings.schoolName with a stale activeSchool.schoolName!
  useEffect(() => {
    if (!isDemoMode && activeSchool?.schoolName) {
      setSchoolSettings((prev) => {
        const cur = (prev.schoolName || '').trim();
        const isPlaceholder = !cur || cur === initialSchoolSettings.schoolName;
        if (isPlaceholder && cur !== activeSchool.schoolName) {
          return { ...prev, schoolName: activeSchool.schoolName };
        }
        return prev;
      });
    }
  }, [isDemoMode, activeSchool?.schoolName]);

  // Whenever schoolSettings.schoolName updates (locally or via Realtime sync), mirror into auth membership state
  useEffect(() => {
    if (!isDemoMode && cloudSchoolId && schoolSettings.schoolName?.trim()) {
      const nextName = schoolSettings.schoolName.trim();
      if (
        nextName !== initialSchoolSettings.schoolName &&
        activeSchool?.schoolName &&
        activeSchool.schoolName !== nextName
      ) {
        syncActiveSchoolName(cloudSchoolId, nextName, false);
      }
    }
  }, [isDemoMode, cloudSchoolId, schoolSettings.schoolName, activeSchool?.schoolName, syncActiveSchoolName]);

  // Persist session settings whenever they change after hydration
  useEffect(() => {
    if (!hydrated) return;
    try {
      const payload: StoredSessionConfig = {
        currentSession,
        sessionStartMonth,
        autoGenerateSessions,
        customSessions,
        pinnedSessions,
        archivedSessions,
      };
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(payload));
      if (skipSessionPushRef.current) {
        skipSessionPushRef.current = false;
      } else if (!isScholarRole) {
        pushCloudModule('session_config', payload);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [
    hydrated,
    currentSession,
    sessionStartMonth,
    autoGenerateSessions,
    customSessions,
    pinnedSessions,
    archivedSessions,
    isScholarRole,
    pushCloudModule,
  ]);

  // Persist students to fast local cache AND dual-write snapshot for staff/admin so Student Portal stays 100% live
  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STUDENTS_STORAGE_KEY, JSON.stringify(students));
      if (skipStudentsPushRef.current) {
        skipStudentsPushRef.current = false;
      } else if (!isScholarRole) {
        pushCloudModule('students', students);
      }
    } catch {
      // Ignore storage write errors
    }
  }, [hydrated, students, isScholarRole, pushCloudModule]);

  const autoSessions = useMemo(
    () => (autoGenerateSessions ? buildAutoSessions(sessionStartMonth, 2, 5) : []),
    [autoGenerateSessions, sessionStartMonth]
  );

  const allSessions = useMemo<SessionItem[]>(() => {
    const autoSet = new Set(autoSessions);
    const pinnedSet = new Set(pinnedSessions);
    const archivedSet = new Set(archivedSessions);
    const currentStartYear = getCurrentAcademicStartYear(sessionStartMonth);

    const merged = Array.from(new Set([...autoSessions, ...customSessions]));
    // Always ensure at least the current auto session exists if everything was turned off
    if (merged.length === 0) {
      merged.push(autoDetectedSession);
    }

    const items: SessionItem[] = merged.map((id) => {
      const startYear = parseSessionStartYear(id);
      return {
        id,
        isAuto: autoSet.has(id),
        isCurrentAuto: id === autoDetectedSession,
        isUpcoming: startYear > currentStartYear,
        isPinned: pinnedSet.has(id),
        isArchived: archivedSet.has(id),
      };
    });

    // Sort: Pinned first, then by start year descending, then lexicographically descending
    return items.sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      const yearDiff = parseSessionStartYear(b.id) - parseSessionStartYear(a.id);
      if (yearDiff !== 0) return yearDiff;
      return b.id.localeCompare(a.id);
    });
  }, [autoSessions, customSessions, pinnedSessions, archivedSessions, sessionStartMonth, autoDetectedSession]);

  // Visible active sessions shown in the minimalist top header dropdown
  const sessions = useMemo<string[]>(() => {
    const visible = allSessions.filter((item) => !item.isArchived).map((item) => item.id);
    if (visible.length === 0) {
      return [autoDetectedSession];
    }
    return visible;
  }, [allSessions, autoDetectedSession]);

  const setCurrentSession = useCallback((session: string) => {
    setCurrentSessionState(session);
    // Unarchive if user explicitly selects an archived session
    setArchivedSessions((prev) => prev.filter((s) => s !== session));
  }, []);

  const setSessionStartMonth = useCallback((mode: SessionStartMonth) => {
    setSessionStartMonthState(mode);
    const nextAutoCurrent = formatSessionLabel(getCurrentAcademicStartYear(mode), mode);
    setCurrentSessionState(nextAutoCurrent);
  }, []);

  const addCustomSession = useCallback(
    (rawInput: string): { ok: boolean; error?: string } => {
      const cleaned = rawInput.trim();
      if (!cleaned) {
        return { ok: false, error: 'Please enter a session (e.g. 2029-30 or 2029).' };
      }
      const validPattern = /^(\d{4}-\d{2}|\d{4}|\d{4}-\d{4})$/;
      if (!validPattern.test(cleaned)) {
        return { ok: false, error: 'Use format YYYY-YY (e.g. 2029-30) or YYYY (e.g. 2029).' };
      }
      const exists = allSessions.some((s) => s.id.toLowerCase() === cleaned.toLowerCase());
      if (exists) {
        if (archivedSessions.includes(cleaned)) {
          setArchivedSessions((prev) => prev.filter((s) => s !== cleaned));
          return { ok: true };
        }
        return { ok: false, error: `Session "${cleaned}" already exists.` };
      }
      setCustomSessions((prev) => [cleaned, ...prev]);
      return { ok: true };
    },
    [allSessions, archivedSessions]
  );

  const removeCustomSession = useCallback(
    (session: string) => {
      setCustomSessions((prev) => prev.filter((s) => s !== session));
      setPinnedSessions((prev) => prev.filter((s) => s !== session));
      setArchivedSessions((prev) => prev.filter((s) => s !== session));
      if (currentSession === session) {
        setCurrentSessionState(autoDetectedSession);
      }
    },
    [currentSession, autoDetectedSession]
  );

  const togglePinSession = useCallback((session: string) => {
    setPinnedSessions((prev) =>
      prev.includes(session) ? prev.filter((s) => s !== session) : [...prev, session]
    );
  }, []);

  const toggleArchiveSession = useCallback(
    (session: string) => {
      setArchivedSessions((prev) => {
        const isCurrentlyArchived = prev.includes(session);
        if (isCurrentlyArchived) {
          return prev.filter((s) => s !== session);
        }
        if (sessions.length <= 1 && sessions.includes(session)) {
          return prev;
        }
        const next = [...prev, session];
        if (currentSession === session) {
          const fallback = sessions.find((s) => s !== session) || autoDetectedSession;
          setCurrentSessionState(fallback);
        }
        return next;
      });
    },
    [sessions, currentSession, autoDetectedSession]
  );

  const resetSessionsToAuto = useCallback(() => {
    setAutoGenerateSessions(true);
    setCustomSessions([]);
    setPinnedSessions([]);
    setArchivedSessions([]);
    setCurrentSessionState(
      formatSessionLabel(getCurrentAcademicStartYear(sessionStartMonth), sessionStartMonth)
    );
  }, [sessionStartMonth]);

  useEffect(() => {
    const handleResize = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      }
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const updateSchoolSettings = useCallback(
    (settings: Partial<SchoolSettings>) => {
      setSchoolSettings((prev) => {
        const next = { ...prev, ...settings };
        try {
          localStorage.setItem(SCHOOL_SETTINGS_STORAGE_KEY, JSON.stringify(next));
          pushCloudModule('school_settings', next);
        } catch {
          // Ignore storage quota errors
        }
        return next;
      });
      if (!isDemoMode && cloudSchoolId && settings.schoolName?.trim()) {
        syncActiveSchoolName(cloudSchoolId, settings.schoolName.trim(), true);
      }
    },
    [pushCloudModule, isDemoMode, cloudSchoolId, syncActiveSchoolName]
  );

  const persistNotices = useCallback(
    (next: NoticeItem[]) => {
      try {
        localStorage.setItem(NOTICES_STORAGE_KEY, JSON.stringify(next));
        if (!isScholarRole) {
          pushCloudModule('notices', next);
        }
      } catch {
        // Ignore storage quota errors
      }
    },
    [isScholarRole, pushCloudModule]
  );

  const unreadNoticeCount = useMemo(
    () => notices.filter((n) => !n.isArchived && !n.isRead).length,
    [notices]
  );

  const addNotice = useCallback(
    (notice: NoticeItem) => {
      setNotices((prev) => {
        const next = [notice, ...prev];
        persistNotices(next);
        return next;
      });
      if (cloudSchoolId) {
        void upsertNoticeRow(cloudSchoolId, notice);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const updateNotice = useCallback(
    (updated: NoticeItem) => {
      setNotices((prev) => {
        const next = prev.map((n) => (n.id === updated.id ? updated : n));
        persistNotices(next);
        return next;
      });
      if (cloudSchoolId) {
        void upsertNoticeRow(cloudSchoolId, updated);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const deleteNotice = useCallback(
    (id: string) => {
      setNotices((prev) => {
        const next = prev.filter((n) => n.id !== id);
        persistNotices(next);
        return next;
      });
      if (cloudSchoolId) {
        void deleteNoticeRow(cloudSchoolId, id);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const togglePinNotice = useCallback(
    (id: string) => {
      let modified: NoticeItem | null = null;
      setNotices((prev) => {
        const next = prev.map((n) => {
          if (n.id === id) {
            modified = { ...n, isPinned: !n.isPinned };
            return modified;
          }
          return n;
        });
        persistNotices(next);
        return next;
      });
      if (cloudSchoolId && modified) {
        void upsertNoticeRow(cloudSchoolId, modified);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const toggleArchiveNotice = useCallback(
    (id: string) => {
      let modified: NoticeItem | null = null;
      setNotices((prev) => {
        const next = prev.map((n) => {
          if (n.id === id) {
            modified = {
              ...n,
              isArchived: !n.isArchived,
              isPinned: n.isArchived ? n.isPinned : false,
            };
            return modified;
          }
          return n;
        });
        persistNotices(next);
        return next;
      });
      if (cloudSchoolId && modified) {
        void upsertNoticeRow(cloudSchoolId, modified);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const markNoticeRead = useCallback(
    (id: string) => {
      let modified: NoticeItem | null = null;
      setNotices((prev) => {
        let changed = false;
        const next = prev.map((n) => {
          if (n.id === id && !n.isRead) {
            changed = true;
            modified = { ...n, isRead: true, views: (n.views || 0) + 1 };
            return modified;
          }
          return n;
        });
        if (changed) persistNotices(next);
        return next;
      });
      if (cloudSchoolId && modified) {
        void upsertNoticeRow(cloudSchoolId, modified);
      }
    },
    [persistNotices, cloudSchoolId]
  );

  const markAllNoticesRead = useCallback(() => {
    let updatedList: NoticeItem[] = [];
    setNotices((prev) => {
      const next = prev.map((n) => ({ ...n, isRead: true }));
      updatedList = next;
      persistNotices(next);
      return next;
    });
    if (cloudSchoolId && updatedList.length > 0) {
      void upsertNoticesBatchRows(cloudSchoolId, updatedList);
    }
  }, [persistNotices, cloudSchoolId]);

  const addNewStudent = useCallback(
    (newStd: Student) => {
      setStudents((prev) => [newStd, ...prev]);
      setSelectedStudent(newStd);
      if (cloudSchoolId) {
        void upsertStudentRow(cloudSchoolId, newStd);
      }
    },
    [cloudSchoolId]
  );

  const updateStudent = useCallback(
    (updated: Student) => {
      let newTransactions: Student['feeTransactions'] = [];
      setStudents((prev) => {
        const existing = prev.find((s) => s.id === updated.id);
        if (existing) {
          const existingTxIds = new Set((existing.feeTransactions || []).map((t) => t.id));
          newTransactions = (updated.feeTransactions || []).filter(
            (t) => !existingTxIds.has(t.id)
          );
        }
        return prev.map((s) => (s.id === updated.id ? updated : s));
      });
      setSelectedStudent((prev) => (prev.id === updated.id ? updated : prev));
      if (cloudSchoolId) {
        void upsertStudentRow(cloudSchoolId, updated);
        for (const tx of newTransactions) {
          void insertFeeTransactionRow(cloudSchoolId, updated.id, tx);
        }
      }
    },
    [cloudSchoolId]
  );

  const academicValue = useMemo<AcademicContextType>(
    () => ({
      schoolSettings,
      updateSchoolSettings,
      currentUser,
      currentSession,
      setCurrentSession,
      sessions,
      allSessions,
      autoDetectedSession,
      sessionStartMonth,
      setSessionStartMonth,
      autoGenerateSessions,
      setAutoGenerateSessions,
      pinnedSessions,
      addCustomSession,
      removeCustomSession,
      togglePinSession,
      toggleArchiveSession,
      resetSessionsToAuto,
      notices,
      unreadNoticeCount,
      addNotice,
      updateNotice,
      deleteNotice,
      togglePinNotice,
      toggleArchiveNotice,
      markNoticeRead,
      markAllNoticesRead,
      students,
      selectedStudent,
      setSelectedStudent,
      addNewStudent,
      updateStudent,
      activeView,
      setActiveView,
      language,
      setLanguage,
      globalSearch,
      setGlobalSearch,
    }),
    [
      schoolSettings,
      updateSchoolSettings,
      currentUser,
      currentSession,
      setCurrentSession,
      sessions,
      allSessions,
      autoDetectedSession,
      sessionStartMonth,
      setSessionStartMonth,
      autoGenerateSessions,
      pinnedSessions,
      addCustomSession,
      removeCustomSession,
      togglePinSession,
      toggleArchiveSession,
      resetSessionsToAuto,
      notices,
      unreadNoticeCount,
      addNotice,
      updateNotice,
      deleteNotice,
      togglePinNotice,
      toggleArchiveNotice,
      markNoticeRead,
      markAllNoticesRead,
      students,
      selectedStudent,
      addNewStudent,
      updateStudent,
      activeView,
      language,
      globalSearch,
    ]
  );

  const sidebarValue = useMemo<SidebarContextType>(
    () => ({
      sidebarCollapsed,
      setSidebarCollapsed,
    }),
    [sidebarCollapsed]
  );

  return (
    <AcademicContext.Provider value={academicValue}>
      <SidebarContext.Provider value={sidebarValue}>{children}</SidebarContext.Provider>
    </AcademicContext.Provider>
  );
}

export function useSidebarState() {
  const ctx = useContext(SidebarContext);
  if (!ctx) {
    throw new Error('useSidebarState must be used within an AcademicProvider');
  }
  return ctx;
}

export function useAcademic() {
  const context = useContext(AcademicContext);
  if (!context) {
    throw new Error('useAcademic must be used within an AcademicProvider');
  }
  return context;
}
