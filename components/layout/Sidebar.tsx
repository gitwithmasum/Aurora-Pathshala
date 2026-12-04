'use client';

import React, { useState } from 'react';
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
  Sparkles,
  Check,
  Rows3,
  LayoutGrid,
  SlidersHorizontal,
  Bell,
  Search,
  X,
  UserCheck,
  UserCircle2,
  ExternalLink,
} from 'lucide-react';
import { useAcademic, useSidebarState } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';

interface BentoModule {
  id: string;
  label: string;
  shortLabel: string;
  category: string;
  icon: React.ElementType;
  colorClass: string;
  glowClass: string;
  badge?: string;
}

export const Sidebar: React.FC = () => {
  const {
    activeView,
    setActiveView,
    schoolSettings,
    unreadNoticeCount,
  } = useAcademic();
  const { sidebarCollapsed, setSidebarCollapsed } = useSidebarState();
  const { signOut, activeSchool, syncStatus } = useAuth();

  const [sidebarMode, setSidebarMode] = useState<'pods' | 'grid'>('pods');
  const [showFilterInput, setShowFilterInput] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');

  const handleNavClick = (id: string) => {
    if (id === 'logout') {
      void signOut();
    } else {
      setActiveView(id);
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setSidebarCollapsed(true);
      }
    }
  };

  // 18 Bento Grid Modules (MODULES // BENTO GRID)
  const bentoModules: BentoModule[] = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      shortLabel: 'Overview',
      category: 'MAIN',
      icon: LayoutDashboard,
      colorClass: 'from-emerald-400 to-teal-500 text-white',
      glowClass: 'shadow-emerald-500/30',
      badge: 'Live',
    },
    {
      id: 'all-students',
      label: 'All Students',
      shortLabel: 'Directory',
      category: 'STUDENTS',
      icon: Users,
      colorClass: 'from-blue-400 to-cyan-500 text-white',
      glowClass: 'shadow-blue-500/30',
      badge: '1.2k',
    },
    {
      id: 'new-admission',
      label: 'New Admission',
      shortLabel: 'Enrollment',
      category: 'STUDENTS',
      icon: GraduationCap,
      colorClass: 'from-indigo-400 to-sky-400 text-white',
      glowClass: 'shadow-indigo-500/30',
      badge: 'New',
    },
    {
      id: 'student-profile',
      label: 'Student Bio',
      shortLabel: 'Profile 360°',
      category: 'STUDENTS',
      icon: UserCheck,
      colorClass: 'from-teal-400 to-emerald-400 text-white',
      glowClass: 'shadow-teal-500/30',
    },
    {
      id: 'fee-collection',
      label: 'Fee Collect',
      shortLabel: 'Counter POS',
      category: 'FEES',
      icon: CreditCard,
      colorClass: 'from-emerald-500 to-green-400 text-white',
      glowClass: 'shadow-emerald-500/30',
      badge: '৳ Cash',
    },
    {
      id: 'quick-fee-collect',
      label: 'Quick Pay',
      shortLabel: 'Instant Due',
      category: 'FEES',
      icon: Zap,
      colorClass: 'from-amber-400 to-orange-400 text-white',
      glowClass: 'shadow-amber-500/30',
      badge: 'Fast',
    },
    {
      id: 'fee-structure',
      label: 'Fee Structure',
      shortLabel: 'Heads & Dues',
      category: 'FEES',
      icon: Receipt,
      colorClass: 'from-teal-500 to-cyan-400 text-white',
      glowClass: 'shadow-teal-500/30',
    },
    {
      id: 'whatsapp-reminder',
      label: 'Reminders',
      shortLabel: 'WhatsApp',
      category: 'FEES',
      icon: MessageSquare,
      colorClass: 'from-green-500 to-emerald-400 text-white',
      glowClass: 'shadow-green-500/30',
    },
    {
      id: 'attendance',
      label: 'Attendance',
      shortLabel: 'Roll Call',
      category: 'ACADEMICS',
      icon: CalendarCheck,
      colorClass: 'from-cyan-400 to-blue-500 text-white',
      glowClass: 'shadow-cyan-500/30',
      badge: '95%',
    },
    {
      id: 'exams',
      label: 'Exams & Routine',
      shortLabel: 'Term Tests',
      category: 'ACADEMICS',
      icon: CalendarDays,
      colorClass: 'from-amber-400 to-yellow-300 text-slate-950',
      glowClass: 'shadow-amber-500/30',
    },
    {
      id: 'marks-entry',
      label: 'Marks Entry',
      shortLabel: 'Grade Book',
      category: 'ACADEMICS',
      icon: ClipboardList,
      colorClass: 'from-purple-400 to-indigo-500 text-white',
      glowClass: 'shadow-purple-500/30',
    },
    {
      id: 'class-result',
      label: 'Class Results',
      shortLabel: 'Tabulation',
      category: 'ACADEMICS',
      icon: FileSpreadsheet,
      colorClass: 'from-pink-500 to-rose-400 text-white',
      glowClass: 'shadow-pink-500/30',
    },
    {
      id: 'subjects',
      label: 'Subjects & Map',
      shortLabel: 'Curriculum',
      category: 'ACADEMICS',
      icon: BookOpen,
      colorClass: 'from-sky-400 to-teal-400 text-white',
      glowClass: 'shadow-sky-500/30',
    },
    {
      id: 'staff-management',
      label: 'Staff Faculty',
      shortLabel: 'HR Directory',
      category: 'STAFF',
      icon: Briefcase,
      colorClass: 'from-violet-400 to-purple-500 text-white',
      glowClass: 'shadow-violet-500/30',
    },
    {
      id: 'salary-management',
      label: 'Staff Payroll',
      shortLabel: 'Disbursement',
      category: 'STAFF',
      icon: DollarSign,
      colorClass: 'from-emerald-400 to-teal-400 text-white',
      glowClass: 'shadow-emerald-500/30',
    },
    {
      id: 'expenses',
      label: 'Cashbook',
      shortLabel: 'Inflow & Vouchers',
      category: 'FINANCE',
      icon: TrendingUp,
      colorClass: 'from-rose-400 to-amber-400 text-white',
      glowClass: 'shadow-rose-500/30',
    },
    {
      id: 'notices',
      label: 'Notice Board',
      shortLabel: 'Circulars',
      category: 'COMMUNICATION',
      icon: Bell,
      colorClass: 'from-blue-400 to-indigo-400 text-white',
      glowClass: 'shadow-blue-500/30',
      badge: unreadNoticeCount > 0 ? `${unreadNoticeCount} New` : undefined,
    },
    {
      id: 'admin-settings',
      label: 'Admin Settings',
      shortLabel: 'Control Center',
      category: 'ADMIN',
      icon: ShieldCheck,
      colorClass: 'from-slate-400 to-teal-500 text-white',
      glowClass: 'shadow-slate-500/30',
    },
    {
      id: 'my-profile',
      label: 'Aurora Annex',
      shortLabel: 'Profile & Account',
      category: 'ACCOUNT',
      icon: UserCircle2,
      colorClass: 'from-cyan-400 to-emerald-500 text-white',
      glowClass: 'shadow-cyan-500/30',
      badge: 'Profile',
    },
  ];

  // Pods Navigation Groups (NAVIGATION // PODS)
  const navigationGroups = [
    {
      group: 'STUDENTS',
      items: [
        { id: 'all-students', label: 'All Students', icon: Users },
        { id: 'student-profile', label: 'Student Profile 360°', icon: UserCheck },
        { id: 'admission-enquiry', label: 'Admission Enquiry', icon: UserPlus },
        { id: 'promotion', label: 'Promotion & Archive', icon: ArrowUpRight },
        { id: 'session-report', label: 'Session Report', icon: FileSpreadsheet },
      ],
    },
    {
      group: 'FEES',
      items: [
        { id: 'fee-collection', label: 'Fee Collection', icon: CreditCard },
        { id: 'whatsapp-reminder', label: 'Defaulters & Reminders', icon: MessageSquare },
        { id: 'fee-structure', label: 'Fee Structure', icon: Receipt },
        { id: 'fee-deletion-log', label: 'Reversal Logs', icon: Trash2 },
      ],
    },
    {
      group: 'ACADEMICS',
      items: [
        { id: 'attendance', label: 'Daily Attendance', icon: CalendarCheck },
        { id: 'attendance-report', label: 'Attendance Report', icon: ClipboardList },
        { id: 'exams', label: 'Exams & Routine', icon: CalendarDays },
        { id: 'marks-entry', label: 'Marks Entry', icon: Award },
        { id: 'class-result', label: 'Class Result', icon: FileSpreadsheet },
        { id: 'subjects', label: 'Subjects & Map', icon: BookOpen },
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
      ],
    },
    {
      group: 'ACCOUNT',
      items: [
        { id: 'my-profile', label: 'Aurora Annex', icon: UserCircle2 },
        { id: 'password-change', label: 'Password Change', icon: KeyRound },
        { id: 'logout', label: 'Logout', icon: LogOut, isDanger: true },
      ],
    },
  ];

  // Filtering for Bento modules
  const filteredBentoModules = bentoModules.filter((m) =>
    filterQuery.trim() === ''
      ? true
      : m.label.toLowerCase().includes(filterQuery.toLowerCase()) ||
        m.shortLabel.toLowerCase().includes(filterQuery.toLowerCase()) ||
        m.category.toLowerCase().includes(filterQuery.toLowerCase())
  );

  return (
    <>
      {/* Mobile Drawer Backdrop Overlay (Zero full-screen GPU blur for 60fps slide) */}
      {!sidebarCollapsed && (
        <div
          onClick={() => setSidebarCollapsed(true)}
          className="fixed inset-0 bg-black/55 z-30 lg:hidden animate-fade-in"
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-3 left-3 bottom-3 z-40 transition-[transform,width] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] flex flex-col justify-between select-none rounded-[32px] overflow-hidden will-change-[transform,width] ${
          sidebarCollapsed
            ? '-translate-x-[120%] lg:translate-x-0 lg:w-[80px]'
            : 'translate-x-0 w-[calc(100vw-24px)] max-w-[280px] sm:w-[268px] lg:w-[268px]'
        }`}
        style={{
          backgroundColor: 'var(--bg-sidebar)',
          backdropFilter: 'blur(14px) saturate(150%)',
          WebkitBackdropFilter: 'blur(14px) saturate(150%)',
          border: '1px solid var(--sidebar-border)',
          boxShadow:
            '0 18px 42px -10px rgba(0, 0, 0, 0.45), inset 0 1px 1px 0 rgba(255, 255, 255, 0.22)',
        }}
      >
        {/* Top Branding & Mode Toggle Segment */}
        <div className="p-3.5 border-b border-[var(--sidebar-border)] relative">
          {/* Mobile Close Button */}
          {!sidebarCollapsed && (
            <button
              onClick={() => setSidebarCollapsed(true)}
              className="lg:hidden absolute top-3 right-3 p-1.5 rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors z-10"
              title="Close Sidebar"
              aria-label="Close navigation sidebar"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* School Brand Logo — Smooth Crossfade & Height Glide (Click to Collapse / Expand) */}
          <div
            className={`relative flex items-center justify-center mb-3 pt-0.5 transition-[height] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              sidebarCollapsed ? 'h-[44px]' : 'h-[88px]'
            }`}
          >
            {/* Expanded Full Aurora Brand Logo */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title="Click to collapse sidebar"
              aria-label="Collapse sidebar"
              tabIndex={sidebarCollapsed ? -1 : 0}
              className={`absolute inset-0 flex items-center justify-center px-1 cursor-pointer rounded-2xl focus:outline-none focus:ring-2 focus:ring-cyan-400/40 group transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed
                  ? 'opacity-0 scale-90 pointer-events-none'
                  : 'opacity-100 scale-100'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/aurora_pathshala_brand.png"
                alt="Aurora Pathshala"
                className="w-full h-full max-h-[84px] object-contain filter drop-shadow-[0_6px_18px_rgba(245,158,11,0.4)] transition-transform duration-200 group-hover:scale-[1.03] active:scale-95"
              />
            </button>

            {/* Collapsed Circular Aurora Icon */}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((prev) => !prev)}
              title="Click to expand sidebar"
              aria-label="Expand sidebar"
              tabIndex={sidebarCollapsed ? 0 : -1}
              className={`w-10 h-10 rounded-full overflow-hidden shadow-xl ring-2 ring-emerald-400/45 flex-shrink-0 cursor-pointer bg-[#000317] flex items-center justify-center focus:outline-none focus:ring-2 focus:ring-cyan-400/60 transition-[opacity,transform] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed
                  ? 'opacity-100 scale-100 hover:scale-110 active:scale-95'
                  : 'opacity-0 scale-75 pointer-events-none'
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/icon.png"
                alt="Aurora Pathshala"
                className="w-full h-full rounded-full object-cover scale-110"
              />
            </button>
          </div>

        {/* Sidebar Segmented Toggle: [ ✓ Pods | Grid ] + Settings Button (Matching Screenshot 2) */}
        {!sidebarCollapsed ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-1.5">
              {/* Capsule Segmented Control */}
              <div className="flex-1 rounded-full bg-black/40 border border-white/10 p-1 flex items-center justify-between shadow-inner">
                {/* Pods Mode Button */}
                <button
                  onClick={() => setSidebarMode('pods')}
                  className={`flex-1 py-1 px-2.5 rounded-full text-xs transition-all duration-200 flex items-center justify-center space-x-1.5 ${
                    sidebarMode === 'pods'
                      ? 'bg-[#38BDF8] text-[#05161A] shadow-md shadow-[#38BDF8]/30 font-black scale-[1.02]'
                      : 'text-[var(--sidebar-muted)] hover:text-white font-medium'
                  }`}
                  title="Pods View (Tactile Rows)"
                >
                  {sidebarMode === 'pods' && <Check className="w-3 h-3 stroke-[3]" />}
                  <Rows3 className="w-3.5 h-3.5" />
                  <span>Pods</span>
                </button>

                {/* Grid Mode Button */}
                <button
                  onClick={() => setSidebarMode('grid')}
                  className={`flex-1 py-1 px-2.5 rounded-full text-xs transition-all duration-200 flex items-center justify-center space-x-1.5 ${
                    sidebarMode === 'grid'
                      ? 'bg-[#38BDF8] text-[#05161A] shadow-md shadow-[#38BDF8]/30 font-black scale-[1.02]'
                      : 'text-[var(--sidebar-muted)] hover:text-white font-medium'
                  }`}
                  title="Bento Grid View (2-Column Tiles)"
                >
                  {sidebarMode === 'grid' && <Check className="w-3 h-3 stroke-[3]" />}
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Grid</span>
                </button>
              </div>

              {/* Circular Sliders / Filter Button */}
              <button
                onClick={() => setShowFilterInput((prev) => !prev)}
                className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all duration-200 shadow-sm flex-shrink-0 active:scale-95 ${
                  showFilterInput || filterQuery
                    ? 'border-amber-400 bg-amber-400 text-slate-950 font-bold shadow-[0_0_12px_rgba(245,158,11,0.5)]'
                    : 'border-amber-400/40 bg-amber-400/10 text-amber-300 hover:bg-amber-400/20 hover:border-amber-400/70'
                }`}
                title="Filter & Quick Search Modules"
                aria-label="Filter navigation modules"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Filter Search Capsule */}
            {showFilterInput && (
              <div className="relative animate-fade-in pt-0.5">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-amber-300" />
                <input
                  type="text"
                  placeholder="Filter modules..."
                  value={filterQuery}
                  onChange={(e) => setFilterQuery(e.target.value)}
                  autoFocus
                  className="w-full pl-8 pr-7 py-1 text-xs rounded-xl bg-black/40 border border-amber-400/40 text-white placeholder:text-amber-200/50 focus:outline-none focus:ring-1 focus:ring-amber-400 shadow-inner"
                />
                {filterQuery && (
                  <button
                    onClick={() => setFilterQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-amber-200/60 hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )}
          </div>
        ) : (
          /* Collapsed Mode Mini Toggle */
          <div className="flex justify-center">
            <button
              onClick={() => setSidebarMode((prev) => (prev === 'pods' ? 'grid' : 'pods'))}
              className="p-2 rounded-xl bg-black/30 border border-white/10 text-cyan-400 hover:border-cyan-400 transition-all shadow-sm"
              title={`Switch to ${sidebarMode === 'pods' ? 'Grid' : 'Pods'} Mode`}
            >
              {sidebarMode === 'pods' ? <Rows3 className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
            </button>
          </div>
        )}
      </div>

      {/* Main Navigation - Scrollable Area */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden ios-scroll px-3 py-3 space-y-3">
        {/* ======================================================== */}
        {/* MODE 1: PODS MODE (NAVIGATION // PODS)                  */}
        {/* ======================================================== */}
        {sidebarMode === 'pods' && (
          <div className="space-y-3">
            {/* Header label for Pods Mode (Smooth Height Glide) */}
            <div
              className={`flex items-center justify-between px-2 overflow-hidden transition-[max-height,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                sidebarCollapsed ? 'max-h-0 opacity-0 mb-0' : 'max-h-6 opacity-100 pb-1'
              }`}
            >
              <div className="flex items-center space-x-1.5 whitespace-nowrap">
                <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                <span className="text-[10px] font-black tracking-widest text-[var(--sidebar-muted)] uppercase">
                  NAVIGATION // PODS
                </span>
              </div>
              <span className="text-[9px] font-mono text-[var(--sidebar-muted)] whitespace-nowrap">
                TACTILE
              </span>
            </div>

            {/* Dashboard Highlighted Pod (Fixed Icon Rail + Smooth Label Glide) */}
            <div>
              <button
                onClick={() => handleNavClick('dashboard')}
                className={`w-full flex items-center px-3.5 py-2.5 rounded-2xl text-xs font-bold transition-[background-color,box-shadow,transform] duration-200 shadow-md ${
                  activeView === 'dashboard'
                    ? 'bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 text-white shadow-emerald-500/30 ring-1 ring-white/30'
                    : 'text-[var(--sidebar-text)] hover:bg-white/10'
                }`}
                title="Dashboard"
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors duration-200 ${
                    activeView === 'dashboard'
                      ? 'bg-white/20 text-white shadow-sm'
                      : 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/20'
                  }`}
                >
                  <LayoutDashboard className="w-4 h-4 flex-shrink-0" />
                </div>
                <span
                  className={`font-bold whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                    sidebarCollapsed ? 'max-w-0 opacity-0 ml-0' : 'max-w-[165px] opacity-100 ml-3'
                  }`}
                >
                  Dashboard
                </span>
              </button>
            </div>

            {/* Grouped Tactile Pod Rows (Fixed Icon Rail + Smooth Label & Header Glide) */}
            {navigationGroups.map((grp) => {
              const filteredItems = grp.items.filter((item) =>
                filterQuery.trim() === ''
                  ? true
                  : item.label.toLowerCase().includes(filterQuery.toLowerCase())
              );

              if (filteredItems.length === 0) return null;

              return (
                <div key={grp.group} className="space-y-0.5">
                  <h3
                    className={`text-[10px] font-black tracking-widest text-[var(--sidebar-muted)] px-3 uppercase whitespace-nowrap overflow-hidden transition-[max-height,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      sidebarCollapsed ? 'max-h-0 opacity-0 mb-0' : 'max-h-5 opacity-90 mb-1'
                    }`}
                  >
                    {grp.group}
                  </h3>
                  <div className="space-y-0.5">
                    {filteredItems.map((item) => {
                      const IconComponent = item.icon;
                      const isActive = activeView === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => handleNavClick(item.id)}
                          className={`w-full flex items-center px-3.5 py-1.5 rounded-xl text-xs transition-[background-color,border-color,color] duration-150 group ${
                            isActive
                              ? 'bg-[var(--sidebar-active)] text-white font-bold shadow-md border border-white/20'
                              : item.isDanger
                              ? 'text-red-400 hover:bg-red-500/15 border border-transparent'
                              : 'text-[var(--sidebar-text)] hover:bg-white/10 border border-transparent'
                          }`}
                          title={item.label}
                        >
                          {/* Glowing Icon Pod pinned at exact fixed horizontal offset */}
                          <div
                            className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors duration-150 flex-shrink-0 ${
                              isActive
                                ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-[0_0_12px_rgba(16,185,129,0.5)] border border-white/20'
                                : 'bg-white/5 border border-white/10 text-[var(--sidebar-muted)] group-hover:text-white group-hover:bg-white/10 group-hover:border-white/20'
                            }`}
                          >
                            <IconComponent className="w-3.5 h-3.5" />
                          </div>
                          <span
                            className={`truncate font-semibold whitespace-nowrap overflow-hidden transition-[max-width,opacity,margin] duration-[240ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              sidebarCollapsed
                                ? 'max-w-0 opacity-0 ml-0'
                                : 'max-w-[165px] opacity-100 ml-2.5'
                            }`}
                          >
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ======================================================== */}
        {/* MODE 2: GRID MODE (MODULES // BENTO GRID)               */}
        {/* ======================================================== */}
        {sidebarMode === 'grid' && (
          <div className="space-y-3 animate-fade-in">
            {/* Header label for Bento Grid Mode */}
            {!sidebarCollapsed && (
              <div className="flex items-center justify-between px-2 pt-0.5 pb-1">
                <div className="flex items-center space-x-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                  <span className="text-[10px] font-black tracking-widest text-[var(--sidebar-muted)] uppercase">
                    MODULES // BENTO GRID
                  </span>
                </div>
                <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-emerald-500/15 text-emerald-300 font-bold border border-emerald-500/20">
                  {filteredBentoModules.length} TILES
                </span>
              </div>
            )}

            {/* 2-Column Bento Grid Container */}
            {!sidebarCollapsed ? (
              <div className="grid grid-cols-2 gap-2">
                {filteredBentoModules.map((mod) => {
                  const IconComponent = mod.icon;
                  const isActive = activeView === mod.id;

                  return (
                    <button
                      key={mod.id}
                      onClick={() => handleNavClick(mod.id)}
                      className={`p-2.5 rounded-2xl flex flex-col justify-between text-left transition-all duration-200 relative group overflow-hidden ${
                        isActive
                          ? 'bg-gradient-to-br from-emerald-500/25 via-teal-500/20 to-black/30 border-2 border-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.35)] scale-[1.02]'
                          : 'bg-black/25 dark:bg-white/5 border border-white/10 hover:border-emerald-400/50 hover:bg-black/35 hover:scale-[1.02] shadow-sm'
                      }`}
                      title={`${mod.label} (${mod.category})`}
                    >
                      {/* Top Row: Squircle Glowing Icon Pod + Badge */}
                      <div className="flex items-center justify-between mb-2 w-full">
                        <div
                          className={`w-8 h-8 rounded-xl bg-gradient-to-tr ${mod.colorClass} flex items-center justify-center shadow-md ${mod.glowClass} group-hover:scale-110 transition-transform`}
                        >
                          <IconComponent className="w-4 h-4" />
                        </div>
                        {mod.badge && (
                          <span className="text-[9px] font-black px-1.5 py-0.5 rounded-md bg-white/10 text-emerald-300 border border-white/10">
                            {mod.badge}
                          </span>
                        )}
                        {isActive && !mod.badge && (
                          <span className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                        )}
                      </div>

                      {/* Bottom Row: Label & Category */}
                      <div className="w-full overflow-hidden">
                        <p className="text-xs font-black text-white leading-tight truncate group-hover:text-emerald-300 transition-colors">
                          {mod.label}
                        </p>
                        <p className="text-[9px] text-[var(--sidebar-muted)] truncate font-mono mt-0.5">
                          {mod.shortLabel}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Collapsed Bento Column */
              <div className="space-y-1.5">
                {filteredBentoModules.map((mod) => {
                  const IconComponent = mod.icon;
                  const isActive = activeView === mod.id;
                  return (
                    <button
                      key={mod.id}
                      onClick={() => handleNavClick(mod.id)}
                      className={`w-full py-2 flex items-center justify-center rounded-xl transition-all ${
                        isActive
                          ? 'bg-gradient-to-tr from-emerald-500 to-teal-400 text-white shadow-md'
                          : 'text-[var(--sidebar-text)] hover:bg-white/10'
                      }`}
                      title={mod.label}
                    >
                      <IconComponent className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Footer: iOS-inspired Glassmorphic Institution Card (Zero nested blur lag) */}
      {!sidebarCollapsed ? (
        <div className="p-2.5 border-t border-[var(--sidebar-border)] bg-black/15">
          <div className="rounded-2xl p-2.5 bg-black/30 dark:bg-white/5 border border-white/10 shadow-[0_8px_20px_rgba(0,0,0,0.3)] relative overflow-hidden group hover:border-emerald-400/40 transition-colors duration-200">
            {/* Subtle top light reflection line */}
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            {/* School Crest + Brand info */}
            <div className="flex items-center space-x-2.5">
              {/* Crest Pod */}
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400/20 via-emerald-500/20 to-teal-400/20 border border-amber-400/40 flex-shrink-0 flex items-center justify-center text-sm shadow-md relative group-hover:scale-105 transition-transform duration-200 overflow-hidden">
                {schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={schoolSettings.schoolName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>🎓</span>
                )}
              </div>

              {/* Title & EIIN */}
              <div className="flex-1 min-w-0">
                <h4 className="text-[11px] font-black text-white truncate leading-tight group-hover:text-emerald-300 transition-colors">
                  {schoolSettings.schoolName}
                </h4>
                <p className="text-[9px] text-[var(--sidebar-muted)] font-mono truncate leading-none mt-0.5">
                  EIIN: {schoolSettings.eiin || '134521'} • {schoolSettings.board || 'Dhaka Board'}
                </p>
              </div>
            </div>

            {/* Campus & Cloud Sync Status row */}
            <div className="flex items-center justify-between mt-2 pt-1.5 border-t border-white/10 text-[9px]">
              <div className="flex items-center space-x-1.5 min-w-0">
                <span
                  className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${
                    syncStatus === 'synced'
                      ? 'bg-emerald-400 shadow-[0_0_6px_#34d399]'
                      : syncStatus === 'syncing' || syncStatus === 'connecting'
                      ? 'bg-cyan-400 shadow-[0_0_6px_#22d3ee]'
                      : 'bg-amber-400 shadow-[0_0_6px_#fbbf24]'
                  }`}
                />
                <span className="font-bold text-emerald-300 truncate">
                  {syncStatus === 'synced'
                    ? `Cloud Live • ${activeSchool?.schoolCode || 'Synced'}`
                    : syncStatus === 'syncing' || syncStatus === 'connecting'
                    ? 'Cloud Syncing...'
                    : activeSchool?.schoolCode || 'Main Campus, Dhaka'}
                </span>
              </div>
              <a
                href={schoolSettings.website || '#'}
                target="_blank"
                rel="noreferrer"
                className="px-1.5 py-0.5 rounded-md bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-300 font-bold flex items-center space-x-0.5 transition-colors flex-shrink-0"
                title="Open School Public Portal"
              >
                <span>Portal</span>
                <ExternalLink className="w-2.5 h-2.5 inline" />
              </a>
            </div>

            {/* Bottom micro-attribution */}
            <div className="mt-1.5 pt-1 border-t border-white/5 flex items-center justify-between text-[8px] text-[var(--sidebar-muted)]">
              <span className="flex items-center space-x-1">
                <Sparkles className="w-2.5 h-2.5 text-emerald-400 inline" />
                <span>Powered by <strong className="text-white/90">Aurora Pathshala</strong></span>
              </span>
              <span className="font-mono text-[7.5px] px-1 py-0.2 rounded bg-black/40 text-emerald-300/80">v2.0</span>
            </div>
          </div>
        </div>
      ) : (
        /* Collapsed Mode School Crest */
        <div className="p-2 border-t border-[var(--sidebar-border)] flex justify-center bg-black/15">
          <div
            className="w-10 h-10 rounded-full bg-gradient-to-tr from-amber-400/20 via-emerald-500/20 to-teal-400/20 border border-amber-400/40 flex items-center justify-center shadow-md relative cursor-pointer hover:scale-105 transition-transform overflow-hidden"
            title={`${schoolSettings.schoolName} (EIIN: ${schoolSettings.eiin || '134521'})`}
          >
            {schoolSettings.schoolLogoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={schoolSettings.schoolLogoUrl}
                alt={schoolSettings.schoolName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-base">🎓</span>
            )}
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-400 ring-2 ring-[#05161A]" />
          </div>
        </div>
      )}
    </aside>
  </>
  );
};
