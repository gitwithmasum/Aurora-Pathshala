'use client';

import React from 'react';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  GraduationCap,
  Archive,
  ArrowUpRight,
  FileSpreadsheet,
  Receipt,
  CreditCard,
  Zap,
  MessageSquare,
  Trash2,
  CalendarCheck,
  ClipboardList,
  Award,
  BookOpen,
  CalendarDays,
  DollarSign,
  TrendingUp,
  Briefcase,
  Sliders,
  ShieldCheck,
  KeyRound,
  LogOut,
  ChevronDown,
  Sparkles,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';

export const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    sidebarCollapsed,
    currentUser,
    schoolSettings,
  } = useAcademic();

  const navigationGroups = [
    {
      group: 'STUDENTS',
      items: [
        { id: 'admission-enquiry', label: 'Admission Enquiry', icon: UserPlus },
        { id: 'all-students', label: 'All Students', icon: Users },
        { id: 'new-admission', label: 'New Admission', icon: GraduationCap },
        { id: 'student-profile', label: 'Student Profile', icon: Users },
        { id: 'passed-out', label: 'Passed Out Archive', icon: Archive },
        { id: 'promotion', label: 'Promotion', icon: ArrowUpRight },
        { id: 'session-report', label: 'Session Report', icon: FileSpreadsheet },
      ],
    },
    {
      group: 'FEES',
      items: [
        { id: 'fee-structure', label: 'Fee Structure', icon: Receipt },
        { id: 'fee-collection', label: 'Fee Collection', icon: CreditCard },
        { id: 'quick-fee-collect', label: 'Quick Fee Collect', icon: Zap },
        { id: 'whatsapp-reminder', label: 'WhatsApp Reminder', icon: MessageSquare },
        { id: 'fee-deletion-log', label: 'Fee Deletion Log', icon: Trash2 },
      ],
    },
    {
      group: 'ACADEMICS',
      items: [
        { id: 'attendance', label: 'Attendance', icon: CalendarCheck },
        { id: 'attendance-report', label: 'Attendance Report', icon: ClipboardList },
        { id: 'exams', label: 'Exams', icon: Award },
        { id: 'marks-entry', label: 'Marks Entry', icon: ClipboardList },
        { id: 'class-result', label: 'Class Result', icon: FileSpreadsheet },
        { id: 'subjects', label: 'Subjects', icon: BookOpen },
        { id: 'class-subject-map', label: 'Class-Subject Map', icon: BookOpen },
        { id: 'exam-schedule', label: 'Exam Schedule', icon: CalendarDays },
      ],
    },
    {
      group: 'FINANCE',
      items: [
        { id: 'expenses', label: 'Expenses', icon: DollarSign },
        { id: 'financial-reports', label: 'Reports', icon: FileSpreadsheet },
        { id: 'income-vs-expense', label: 'Income vs Expense', icon: TrendingUp },
      ],
    },
    {
      group: 'STAFF / PAYROLL',
      items: [
        { id: 'staff-management', label: 'Staff Management', icon: Briefcase },
        { id: 'salary-management', label: 'Salary Management', icon: CreditCard },
        { id: 'salary-report', label: 'Salary Report', icon: FileSpreadsheet },
      ],
    },
    {
      group: 'COMMUNICATION',
      items: [
        { id: 'notices', label: 'Notices', icon: MessageSquare },
      ],
    },
    {
      group: 'ADMIN',
      items: [
        { id: 'admin-settings', label: 'Admin Settings', icon: Sliders },
        { id: 'system-settings', label: 'Settings', icon: ShieldCheck },
      ],
    },
    {
      group: 'ACCOUNT',
      items: [
        { id: 'password-change', label: 'Password Change', icon: KeyRound },
        { id: 'logout', label: 'Logout', icon: LogOut, isDanger: true },
      ],
    },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-40 transition-all duration-300 flex flex-col justify-between select-none ${
        sidebarCollapsed ? 'w-20' : 'w-64'
      }`}
      style={{
        backgroundColor: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--sidebar-border)',
      }}
    >
      {/* Top Branding & User Profile */}
      <div className="p-4 border-b border-[var(--sidebar-border)]">
        {/* School Brand Logo */}
        <div className="flex flex-col items-center justify-center mb-4 pt-1">
          {!sidebarCollapsed ? (
            <div className="w-full flex flex-col items-center justify-center group px-1">
              <div className="w-full flex items-center justify-center py-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/logos/aurora_pathshala_brand.png"
                  alt="Aurora Pathshala"
                  className="w-full h-auto max-h-24 sm:max-h-28 object-contain filter drop-shadow-[0_4px_16px_rgba(245,158,11,0.45)] transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              {/* Enhanced High-Contrast Tagline Badge */}
              <div className="mt-1.5 flex items-center justify-center space-x-1.5 px-3 py-1 rounded-full bg-black/40 border border-amber-400/30 shadow-md">
                <span className="text-[10px] font-black tracking-[0.22em] text-amber-300 uppercase">
                  LEARN <span className="text-emerald-400 mx-0.5">•</span> GROW <span className="text-emerald-400 mx-0.5">•</span> ACHIEVE
                </span>
              </div>
            </div>
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-yellow-200 flex items-center justify-center shadow-lg ring-2 ring-amber-300/30 flex-shrink-0">
              <span className="text-xl">🎓</span>
            </div>
          )}
        </div>

        {/* Current User Card */}
        <div
          className={`rounded-2xl p-2.5 flex items-center justify-between border border-white/10 transition-all ${
            sidebarCollapsed ? 'justify-center' : 'bg-black/20'
          }`}
        >
          <div className="flex items-center space-x-2.5">
            <div className="relative">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentUser.avatarUrl}
                alt={currentUser.name}
                className="w-8 h-8 rounded-full object-cover ring-1 ring-emerald-400/50"
              />
              <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-sidebar)]" />
            </div>
            {!sidebarCollapsed && (
              <div className="text-left overflow-hidden">
                <p className="text-xs font-bold text-white truncate leading-tight">
                  {currentUser.name}
                </p>
                <p className="text-[10px] text-emerald-300 leading-tight">Super Administrator</p>
                <div className="flex items-center space-x-1 mt-0.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span className="text-[9px] text-emerald-400 font-semibold uppercase">Online</span>
                </div>
              </div>
            )}
          </div>
          {!sidebarCollapsed && <ChevronDown className="w-3.5 h-3.5 text-emerald-300/70" />}
        </div>
      </div>

      {/* Main Navigation - Scrollable Area */}
      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        {/* Dashboard Highlighted Button */}
        <div>
          <button
            onClick={() => setActiveView('dashboard')}
            className={`w-full flex items-center space-x-3 px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-all shadow-md ${
              activeView === 'dashboard'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-400 text-white shadow-emerald-500/25 ring-1 ring-white/20'
                : 'text-[var(--sidebar-text)] hover:bg-white/10'
            } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
            title="Dashboard"
          >
            <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span>Dashboard</span>}
          </button>
        </div>

        {/* Grouped Modules */}
        {navigationGroups.map((grp) => (
          <div key={grp.group} className="space-y-1">
            {!sidebarCollapsed && (
              <h3 className="text-[10px] font-bold tracking-wider text-[var(--sidebar-muted)] px-3 uppercase">
                {grp.group}
              </h3>
            )}
            <div className="space-y-0.5">
              {grp.items.map((item) => {
                const IconComponent = item.icon;
                const isActive = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'logout') {
                        alert('Logged out safely (Demo mode)');
                      } else {
                        setActiveView(item.id);
                      }
                    }}
                    className={`w-full flex items-center space-x-2.5 px-3 py-2 rounded-xl text-xs transition-all ${
                      isActive
                        ? 'bg-[var(--sidebar-active)] text-white font-semibold shadow-sm border border-white/10'
                        : item.isDanger
                        ? 'text-red-400 hover:bg-red-500/10'
                        : 'text-[var(--sidebar-text)] hover:bg-white/10'
                    } ${sidebarCollapsed ? 'justify-center px-0' : ''}`}
                    title={item.label}
                  >
                    <IconComponent className="w-4 h-4 flex-shrink-0 opacity-80" />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Footer Aura Accent */}
      {!sidebarCollapsed && (
        <div className="p-3 text-center border-t border-[var(--sidebar-border)] bg-black/10">
          <div className="flex items-center justify-center space-x-1 text-[10px] text-emerald-300 font-semibold mb-1">
            <Sparkles className="w-3 h-3 text-emerald-400" />
            <span>School OS 2.0</span>
          </div>
          <p className="text-[9px] text-[var(--sidebar-muted)]">
            © 2027 Dream Valley Public School
          </p>
        </div>
      )}
    </aside>
  );
};
