'use client';

import React from 'react';
import {
  Users,
  CheckCircle2,
  Wallet,
  Calendar,
  Award,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  FileText,
  Sliders,
  MapPin,
} from 'lucide-react';
import { StatCards } from './StatCards';
import { useAcademic } from '@/lib/academic-context';
import { sampleExamsList, sampleNotices } from '@/lib/data/initial-data';

export const AdministrativeDashboard: React.FC = () => {
  const { setActiveView, setSelectedStudent, students, schoolSettings, currentSession } = useAcademic();

  const monthlyCollections = [
    { month: 'Jan', amount: 1250000 },
    { month: 'Feb', amount: 1420000 },
    { month: 'Mar', amount: 1380000 },
    { month: 'Apr', amount: 1540000 },
    { month: 'May', amount: 1610000 },
    { month: 'Jun', amount: 1220500 },
  ];

  const maxCollection = Math.max(...monthlyCollections.map((c) => c.amount));
  const showBanner = schoolSettings.showDashboardBanner !== false;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 0. SCHOOL HERO BANNER WITH iOS-INSPIRED CIRCULAR LOGO POD */}
      {showBanner && (
        <section className="relative w-full rounded-[32px] overflow-hidden border border-[var(--border-subtle)] shadow-2xl min-h-[170px] sm:min-h-[205px] flex items-center group">
          {/* Background Image or Default Aurora Institutional Gradient */}
          {schoolSettings.bannerUrl ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={schoolSettings.bannerUrl}
                alt={`${schoolSettings.schoolName} Banner`}
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.02]"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-slate-950/88 via-slate-950/60 to-slate-950/30 backdrop-blur-[1px]" />
            </>
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-[#042428] via-[#0B4D54] to-[#061822]">
              <div className="absolute -top-16 -right-12 w-72 h-72 rounded-full bg-emerald-400/20 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-20 left-1/3 w-64 h-64 rounded-full bg-cyan-400/15 blur-3xl pointer-events-none" />
              <div className="absolute top-1/2 left-10 w-40 h-40 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
            </div>
          )}

          {/* Subtle iOS top glass specular highlight */}
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/35 to-transparent pointer-events-none" />

          {/* Customize Banner Shortcut Pill */}
          <button
            type="button"
            onClick={() => setActiveView('admin-settings')}
            className="absolute top-3.5 right-3.5 sm:top-4 sm:right-4 z-20 px-3 py-1.5 rounded-full bg-black/35 hover:bg-black/55 backdrop-blur-xl border border-white/20 text-[10.5px] font-bold text-white/90 hover:text-white flex items-center gap-1.5 transition-all shadow-lg"
            title="Edit School Name, Logo & Hero Banner in Settings"
          >
            <Sliders className="w-3 h-3 text-emerald-300" />
            <span className="hidden sm:inline">Edit Banner & Logo</span>
          </button>

          {/* Hero Content */}
          <div className="relative z-10 w-full px-5 sm:px-8 py-5 sm:py-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
            {/* iOS-Inspired Circular School Logo Pod */}
            <div className="relative flex-shrink-0">
              <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full p-1.5 bg-white/15 backdrop-blur-2xl ring-2 ring-white/40 shadow-[0_14px_38px_rgba(0,0,0,0.45)] flex items-center justify-center overflow-hidden transition-transform duration-300 group-hover:scale-105">
                {schoolSettings.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={schoolSettings.schoolLogoUrl}
                    alt={`${schoolSettings.schoolName} Logo`}
                    className="w-full h-full rounded-full object-cover bg-white/95"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-400 flex items-center justify-center text-white font-black text-2xl sm:text-3xl tracking-tight shadow-inner">
                    {schoolSettings.schoolName
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase() || 'AP'}
                  </div>
                )}
              </div>
              {/* Active Live Dot on iOS Circle */}
              <span
                className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-emerald-400 ring-2 ring-slate-950 shadow-[0_0_10px_#34d399]"
                title="Campus Active"
              />
            </div>

            {/* Institutional Text & Badges */}
            <div className="min-w-0 flex-1 text-white space-y-1.5 sm:pr-32">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 backdrop-blur-md text-[10px] font-bold text-emerald-200">
                  <Calendar className="w-3 h-3" />
                  <span>Session {currentSession}</span>
                </span>
                {schoolSettings.eiin && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[10px] font-mono font-bold text-white/90">
                    EIIN: {schoolSettings.eiin}
                  </span>
                )}
                {schoolSettings.board && (
                  <span className="px-2.5 py-0.5 rounded-full bg-white/12 border border-white/20 backdrop-blur-md text-[10px] font-semibold text-white/85">
                    {schoolSettings.board}
                  </span>
                )}
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-black tracking-tight leading-tight drop-shadow-sm truncate">
                {schoolSettings.schoolName}
              </h2>

              <p className="text-xs sm:text-sm text-white/85 font-medium line-clamp-1">
                {schoolSettings.tagline}
              </p>

              {schoolSettings.address && (
                <p className="text-[11px] text-white/70 flex items-center gap-1.5 pt-0.5 truncate">
                  <MapPin className="w-3 h-3 text-cyan-300 flex-shrink-0" />
                  <span className="truncate">{schoolSettings.address}</span>
                </p>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 1. KEY STATS CARDS */}
      <StatCards />

      {/* 2. CHARTS & FINANCIAL TRENDS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Fee Collection Trend Chart */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="font-black text-base sm:text-lg text-[var(--text-main)] tracking-tight">
                Monthly Fee Collection & Cash Flow
              </h3>
              <p className="text-xs text-[var(--text-muted)] font-medium">BDT (৳) Institutional Inflow Overview • 2027</p>
            </div>
            <span className="text-xs font-black px-3.5 py-1.5 rounded-2xl glass-pill text-emerald-400 border border-emerald-500/30 shadow-sm">
              Total ৳8,420,500
            </span>
          </div>

          {/* Bar Chart Visualization */}
          <div className="h-56 flex items-end justify-between gap-3 pt-6 pb-2">
            {monthlyCollections.map((col) => {
              const heightPercent = Math.round((col.amount / maxCollection) * 100);
              return (
                <div key={col.month} className="flex-1 flex flex-col items-center group/bar cursor-pointer">
                  <span className="text-[10px] font-black text-cyan-400 mb-1.5 opacity-0 group-hover/bar:opacity-100 transition-all duration-300 transform -translate-y-1 group-hover/bar:translate-y-0">
                    ৳{(col.amount / 100000).toFixed(1)}L
                  </span>
                  <div className="w-full bg-black/10 dark:bg-white/5 rounded-2xl h-40 flex items-end overflow-hidden p-1 shadow-inner border border-white/5">
                    <div
                      className="w-full rounded-xl bg-gradient-to-t from-[var(--primary)] via-emerald-400 to-cyan-300 transition-all duration-500 group-hover/bar:brightness-125 group-hover/bar:shadow-[0_0_15px_rgba(15,150,156,0.6)]"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[var(--text-muted)] mt-2 group-hover/bar:text-[var(--text-main)] transition-colors">
                    {col.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Class-wise Student Distribution Widget */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-7 flex flex-col justify-between relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
          <div className="pb-4 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h3 className="font-black text-base sm:text-lg text-[var(--text-main)] tracking-tight">
              Class Distribution
            </h3>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-xl glass-pill text-[var(--text-muted)]">1,248 Enrolled</span>
          </div>

          <div className="space-y-3.5 my-4 text-xs">
            {[
              { cls: 'Class 10 (SSC Batch)', count: 240, percent: 19, color: 'bg-emerald-400' },
              { cls: 'Class 9', count: 230, percent: 18, color: 'bg-teal-400' },
              { cls: 'Class 8 (JSC)', count: 260, percent: 21, color: 'bg-cyan-400' },
              { cls: 'Class 7', count: 258, percent: 21, color: 'bg-purple-400' },
              { cls: 'Class 6', count: 260, percent: 21, color: 'bg-amber-400' },
            ].map((c) => (
              <div key={c.cls} className="space-y-1.5">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[var(--text-main)]">{c.cls}</span>
                  <span className="text-[var(--text-muted)] font-mono">{c.count} Students ({c.percent}%)</span>
                </div>
                <div className="w-full bg-black/10 dark:bg-white/5 rounded-full h-2 overflow-hidden shadow-inner">
                  <div className={`h-full rounded-full ${c.color} shadow-sm transition-all duration-700`} style={{ width: `${c.percent * 3}%` }} />
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => setActiveView('all-students')}
            className="w-full py-2.5 rounded-2xl text-xs font-bold bg-gradient-to-r from-[var(--primary)] to-emerald-600 text-white hover:brightness-110 shadow-lg shadow-[var(--primary)]/20 transition-all flex items-center justify-center space-x-1.5 active:scale-98"
          >
            <span>View All Enrolled Students</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. RECENT ADMISSIONS & UPCOMING EXAMS WIDGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Admissions Table */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-subtle)]">
            <h3 className="font-black text-base sm:text-lg text-[var(--text-main)] tracking-tight">
              Recent Admissions
            </h3>
            <button
              onClick={() => setActiveView('all-students')}
              className="text-xs font-bold text-[var(--primary)] hover:underline flex items-center space-x-1"
            >
              <span>View Directory</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {students.slice(0, 3).map((std) => (
              <div
                key={std.id}
                onClick={() => {
                  setSelectedStudent(std);
                  setActiveView('student-profile');
                }}
                className="p-3.5 rounded-2xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-all duration-200 flex items-center justify-between cursor-pointer border border-[var(--border-subtle)] hover:border-[var(--primary)] hover:scale-[1.01] shadow-sm"
              >
                <div className="flex items-center space-x-3.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={std.photoUrl} alt={std.name} className="w-11 h-11 rounded-2xl object-cover ring-2 ring-emerald-500/30 shadow-md" />
                  <div>
                    <h4 className="font-bold text-xs sm:text-sm text-[var(--text-main)]">{std.name}</h4>
                    <p className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">
                      ID: {std.admissionNo} • Class {std.class} ({std.section}) • Roll {std.roll}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-emerald-400 bg-emerald-500/15 px-2.5 py-1 rounded-full border border-emerald-500/30">
                    {std.status}
                  </span>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1.5 font-bold">Due: ৳{std.fees.balance}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Examinations */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-7 relative overflow-hidden group">
          <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-subtle)]">
            <h3 className="font-black text-base sm:text-lg text-[var(--text-main)] tracking-tight">
              Upcoming Examinations
            </h3>
            <span className="text-[10px] font-bold text-amber-400 bg-amber-400/15 border border-amber-400/30 px-3 py-1 rounded-2xl glass-pill">
              Session {currentSession}
            </span>
          </div>

          <div className="space-y-3">
            {sampleExamsList.map((ex) => (
              <div key={ex.id} className="p-3.5 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] hover:border-white/20 transition-all">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs sm:text-sm text-[var(--text-main)]">{ex.name}</h4>
                  <span className={`text-[9px] font-bold px-2.5 py-0.5 rounded-full ${
                    ex.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30' : 'bg-blue-500/15 text-blue-400 border border-blue-500/30'
                  }`}>
                    {ex.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mt-2 font-medium">
                  <span>Class: {ex.className}</span>
                  <span className="font-mono">{ex.startDate} to {ex.endDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
