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
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
                Monthly Fee Collection & Cash Flow
              </h3>
              <p className="text-xs text-[var(--text-muted)]">BDT (৳) Institutional Inflow Overview • 2027</p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              Total ৳8,420,500
            </span>
          </div>

          {/* Bar Chart Visualization */}
          <div className="h-52 flex items-end justify-between gap-3 pt-6 pb-2">
            {monthlyCollections.map((col) => {
              const heightPercent = Math.round((col.amount / maxCollection) * 100);
              return (
                <div key={col.month} className="flex-1 flex flex-col items-center group">
                  <span className="text-[10px] font-bold text-[var(--primary)] mb-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    ৳{(col.amount / 100000).toFixed(1)}L
                  </span>
                  <div className="w-full bg-black/5 dark:bg-white/5 rounded-2xl h-36 flex items-end overflow-hidden p-1">
                    <div
                      className="w-full rounded-xl bg-gradient-to-t from-[var(--primary)] to-[var(--secondary)] transition-all duration-700 group-hover:brightness-110 shadow-md"
                      style={{ height: `${heightPercent}%` }}
                    />
                  </div>
                  <span className="text-xs font-bold text-[var(--text-muted)] mt-2">{col.month}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Class-wise Student Distribution Widget */}
        <div className="lg:col-span-4 glass-panel rounded-3xl p-5 sm:p-6 flex flex-col justify-between">
          <div className="pb-3 border-b border-[var(--border-subtle)] flex items-center justify-between">
            <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
              Class Distribution
            </h3>
            <span className="text-[10px] font-bold text-[var(--text-muted)]">1,248 Enrolled</span>
          </div>

          <div className="space-y-3 my-4 text-xs">
            {[
              { cls: 'Class 10 (SSC Batch)', count: 240, percent: 19, color: 'bg-emerald-500' },
              { cls: 'Class 9', count: 230, percent: 18, color: 'bg-teal-500' },
              { cls: 'Class 8 (JSC)', count: 260, percent: 21, color: 'bg-blue-500' },
              { cls: 'Class 7', count: 258, percent: 21, color: 'bg-purple-500' },
              { cls: 'Class 6', count: 260, percent: 21, color: 'bg-amber-500' },
            ].map((c) => (
              <div key={c.cls} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-[var(--text-main)]">{c.cls}</span>
                  <span className="text-[var(--text-muted)]">{c.count} Students ({c.percent}%)</span>
                </div>
                <div className="w-full bg-black/5 dark:bg-white/5 rounded-full h-2 overflow-hidden">
                  <div className={`h-full rounded-full ${c.color}`} style={{ width: `${c.percent * 3}%` }} />
                </div>
              </div>
            ))}
          </div>

          <button
            onClick={() => setActiveView('all-students')}
            className="w-full py-2 rounded-xl text-xs font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] transition-all flex items-center justify-center space-x-1"
          >
            <span>View All Enrolled Students</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3. RECENT ADMISSIONS & UPCOMING EXAMS WIDGETS */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Recent Admissions Table */}
        <div className="lg:col-span-7 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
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
                className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 hover:bg-black/10 dark:hover:bg-white/10 transition-all flex items-center justify-between cursor-pointer border border-[var(--border-subtle)]"
              >
                <div className="flex items-center space-x-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={std.photoUrl} alt={std.name} className="w-10 h-10 rounded-xl object-cover ring-2 ring-emerald-500/20" />
                  <div>
                    <h4 className="font-bold text-xs text-[var(--text-main)]">{std.name}</h4>
                    <p className="text-[10px] text-[var(--text-muted)] font-mono">
                      ID: {std.admissionNo} • Class {std.class} ({std.section}) • Roll {std.roll}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-emerald-600 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                    {std.status}
                  </span>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1 font-semibold">Due: ৳{std.fees.balance}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Upcoming Examinations */}
        <div className="lg:col-span-5 glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-extrabold text-sm sm:text-base text-[var(--text-main)]">
              Upcoming Examinations
            </h3>
            <span className="text-[10px] font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded-full">
              Session 2027-28
            </span>
          </div>

          <div className="space-y-3">
            {sampleExamsList.map((ex) => (
              <div key={ex.id} className="p-3 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-xs text-[var(--text-main)]">{ex.name}</h4>
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                    ex.status === 'Completed' ? 'bg-emerald-500/15 text-emerald-500' : 'bg-blue-500/15 text-blue-500'
                  }`}>
                    {ex.status}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)] mt-2">
                  <span>Class: {ex.className}</span>
                  <span>{ex.startDate} to {ex.endDate}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
