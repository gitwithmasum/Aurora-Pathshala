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
} from 'lucide-react';
import { StatCards } from './StatCards';
import { useAcademic } from '@/lib/academic-context';
import { sampleExamsList, sampleNotices } from '@/lib/data/initial-data';

export const AdministrativeDashboard: React.FC = () => {
  const { setActiveView, setSelectedStudent, students } = useAcademic();

  const monthlyCollections = [
    { month: 'Jan', amount: 1250000 },
    { month: 'Feb', amount: 1420000 },
    { month: 'Mar', amount: 1380000 },
    { month: 'Apr', amount: 1540000 },
    { month: 'May', amount: 1610000 },
    { month: 'Jun', amount: 1220500 },
  ];

  const maxCollection = Math.max(...monthlyCollections.map((c) => c.amount));

  return (
    <div className="space-y-6 animate-fade-in">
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
              Session 2027-28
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
