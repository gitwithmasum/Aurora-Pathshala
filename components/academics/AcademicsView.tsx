'use client';

import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  ClipboardList,
  Award,
  FileSpreadsheet,
  BookOpen,
  CalendarDays,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  AcademicsBundle,
  getDefaultAcademicsBundle,
  loadAcademicsBundle,
  saveAcademicsBundle,
} from './academics-store';
import { AttendanceTab } from './AttendanceTab';
import { ExamsScheduleTab } from './ExamsScheduleTab';
import { MarksResultsTab } from './MarksResultsTab';
import { SubjectsMapTab } from './SubjectsMapTab';

type AcademicsTabKey =
  | 'attendance'
  | 'attendance-report'
  | 'exams'
  | 'marks-entry'
  | 'class-result'
  | 'subjects';

function viewToTab(view: string): AcademicsTabKey {
  switch (view) {
    case 'attendance-report':
      return 'attendance-report';
    case 'exams':
    case 'exam-schedule':
      return 'exams';
    case 'marks-entry':
      return 'marks-entry';
    case 'class-result':
      return 'class-result';
    case 'subjects':
    case 'class-subject-map':
      return 'subjects';
    default:
      return 'attendance';
  }
}

function tabToView(tab: AcademicsTabKey): string {
  return tab;
}

export const AcademicsView: React.FC = () => {
  const { students, currentSession, schoolSettings, activeView, setActiveView } = useAcademic();

  const [bundle, setBundle] = useState<AcademicsBundle>(getDefaultAcademicsBundle);
  const [hydrated, setHydrated] = useState(false);

  const activeTab: AcademicsTabKey = viewToTab(activeView);

  useEffect(() => {
    setBundle(loadAcademicsBundle());
    setHydrated(true);
    return onCloudModuleSync('academics', () => setBundle(loadAcademicsBundle()));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    saveAcademicsBundle(bundle);
  }, [bundle, hydrated]);

  const tabs: {
    id: AcademicsTabKey;
    label: string;
    icon: React.ElementType;
    activeClass: string;
    iconClass: string;
  }[] = [
    {
      id: 'attendance',
      label: 'Daily Attendance',
      icon: CalendarCheck,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
    },
    {
      id: 'attendance-report',
      label: 'Attendance Report',
      icon: ClipboardList,
      activeClass: 'bg-cyan-500/15 text-cyan-400 border-cyan-400/40',
      iconClass: 'text-cyan-400',
    },
    {
      id: 'exams',
      label: 'Exams & Routine',
      icon: CalendarDays,
      activeClass: 'bg-amber-500/15 text-amber-400 border-amber-400/40',
      iconClass: 'text-amber-400',
    },
    {
      id: 'marks-entry',
      label: 'Marks Entry',
      icon: Award,
      activeClass: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconClass: 'text-sky-400',
    },
    {
      id: 'class-result',
      label: 'Class Result',
      icon: FileSpreadsheet,
      activeClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconClass: 'text-emerald-400',
    },
    {
      id: 'subjects',
      label: 'Subjects & Map',
      icon: BookOpen,
      activeClass: 'bg-violet-500/15 text-violet-400 border-violet-400/40',
      iconClass: 'text-violet-400',
    },
  ];

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* TOP HEADER + iOS SEGMENTED TAB BAR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500/20 via-emerald-500/20 to-violet-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0 shadow-sm">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Academics & Examination Suite
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Session {currentSession}
                </span>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                  NCTB 5.00 GPA
                </span>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Student & Staff attendance, exam routines, admit cards, live GPA marks entry & transcripts
              </p>
            </div>
          </div>
        </div>

        {/* iOS Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveView(tabToView(tab.id))}
                className={`flex-1 min-w-max px-3.5 py-2 rounded-full text-xs font-bold transition-all flex items-center justify-center gap-1.5 border ${
                  isActive
                    ? `${tab.activeClass} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconClass : 'opacity-75'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ACTIVE WORKSPACE */}
      {(activeTab === 'attendance' || activeTab === 'attendance-report') && (
        <AttendanceTab
          mode={activeTab === 'attendance-report' ? 'report' : 'daily'}
          students={students}
          attendance={bundle.attendance}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          onUpdateAttendance={(nextAttendance) =>
            setBundle((prev) => ({ ...prev, attendance: nextAttendance }))
          }
        />
      )}

      {activeTab === 'exams' && (
        <ExamsScheduleTab
          exams={bundle.exams}
          routines={bundle.examRoutines}
          subjects={bundle.subjects}
          students={students}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          onUpdateExams={(nextExams) => setBundle((prev) => ({ ...prev, exams: nextExams }))}
          onUpdateRoutines={(nextRoutines) =>
            setBundle((prev) => ({ ...prev, examRoutines: nextRoutines }))
          }
        />
      )}

      {(activeTab === 'marks-entry' || activeTab === 'class-result') && (
        <MarksResultsTab
          mode={activeTab === 'class-result' ? 'results' : 'marks'}
          exams={bundle.exams}
          subjects={bundle.subjects}
          classSubjectMap={bundle.classSubjectMap}
          students={students}
          marksLedger={bundle.marks}
          schoolSettings={schoolSettings}
          currentSession={currentSession}
          onUpdateMarks={(nextMarks) => setBundle((prev) => ({ ...prev, marks: nextMarks }))}
        />
      )}

      {activeTab === 'subjects' && (
        <SubjectsMapTab
          subjects={bundle.subjects}
          classSubjectMap={bundle.classSubjectMap}
          onUpdateSubjects={(nextSubjects) =>
            setBundle((prev) => ({ ...prev, subjects: nextSubjects }))
          }
          onUpdateMap={(nextMap) =>
            setBundle((prev) => ({ ...prev, classSubjectMap: nextMap }))
          }
        />
      )}
    </div>
  );
};
