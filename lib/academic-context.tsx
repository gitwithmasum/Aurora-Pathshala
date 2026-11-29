'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { Student, SchoolSettings, UserProfile } from '@/types';
import {
  initialSchoolSettings,
  initialCurrentUser,
  initialStudentRajKumar,
  sampleStudentsList,
} from '@/lib/data/initial-data';

interface AcademicContextType {
  schoolSettings: SchoolSettings;
  updateSchoolSettings: (settings: Partial<SchoolSettings>) => void;
  currentUser: UserProfile;
  currentSession: string;
  setCurrentSession: (session: string) => void;
  sessions: string[];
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
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
}

const AcademicContext = createContext<AcademicContextType | undefined>(undefined);

export function AcademicProvider({ children }: { children: React.ReactNode }) {
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(initialSchoolSettings);
  const [currentUser] = useState<UserProfile>(initialCurrentUser);
  const [currentSession, setCurrentSession] = useState<string>('2027-28');
  const sessions = ['2027-28', '2026-27', '2025-26'];
  const [students, setStudents] = useState<Student[]>(sampleStudentsList);
  const [selectedStudent, setSelectedStudent] = useState<Student>(initialStudentRajKumar);
  const [activeView, setActiveView] = useState<string>('student-profile'); // Default to Student Profile matching screenshots
  const [language, setLanguage] = useState<'en' | 'bn'>('en');
  const [globalSearch, setGlobalSearch] = useState<string>('');
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);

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

  const updateSchoolSettings = (settings: Partial<SchoolSettings>) => {
    setSchoolSettings((prev) => ({ ...prev, ...settings }));
  };

  const addNewStudent = (newStd: Student) => {
    setStudents((prev) => [newStd, ...prev]);
    setSelectedStudent(newStd);
  };

  const updateStudent = (updated: Student) => {
    setStudents((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    if (selectedStudent.id === updated.id) {
      setSelectedStudent(updated);
    }
  };

  return (
    <AcademicContext.Provider
      value={{
        schoolSettings,
        updateSchoolSettings,
        currentUser,
        currentSession,
        setCurrentSession,
        sessions,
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
        sidebarCollapsed,
        setSidebarCollapsed,
      }}
    >
      {children}
    </AcademicContext.Provider>
  );
}

export function useAcademic() {
  const context = useContext(AcademicContext);
  if (!context) {
    throw new Error('useAcademic must be used within an AcademicProvider');
  }
  return context;
}
