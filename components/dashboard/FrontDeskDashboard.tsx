'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  UserPlus,
  Users,
  Receipt,
  MessageSquare,
  Bell,
  Sparkles,
  Zap,
  ArrowRight,
  Phone,
  CheckCircle2,
  AlertCircle,
  ClipboardList,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import {
  AdmissionEnquiry,
  loadStudentsMeta,
} from '@/components/students/students-store';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good Morning';
  if (h < 17) return 'Good Afternoon';
  return 'Good Evening';
}

/**
 * Dedicated Admissions & Fee Counter Dashboard for Front Desk / Receptionist.
 * STRICTLY hides school-wide Net Profit, Expenses, Budgets, Payroll & Admin Settings!
 */
export const FrontDeskDashboard: React.FC = () => {
  const {
    students,
    notices,
    schoolSettings,
    currentSession,
    currentUser,
    setActiveView,
    setSelectedStudent,
  } = useAcademic();

  const [enquiries, setEnquiries] = useState<AdmissionEnquiry[]>([]);

  useEffect(() => {
    const sync = () => {
      setEnquiries(loadStudentsMeta().enquiries || []);
    };
    sync();
    return onCloudModuleSync(['students_meta', 'students', 'notices'], sync);
  }, []);

  const todayIso = useMemo(() => new Date().toISOString().slice(0, 10), []);

  const stats = useMemo(() => {
    const active = students.filter((s) => s.status === 'Active');
    const dueStudents = active
      .filter((s) => s.fees.balance > 0)
      .sort((a, b) => b.fees.balance - a.fees.balance);

    let todayReceiptsCount = 0;
    let todayCounterCollected = 0;
    for (const s of active) {
      for (const tx of s.feeTransactions) {
        if (tx.date === todayIso) {
          todayReceiptsCount += 1;
          todayCounterCollected += tx.paid || 0;
        }
      }
    }

    const openEnquiries = enquiries.filter(
      (e) => e.status === 'New' || e.status === 'Follow-Up' || e.status === 'Interview'
    );

    return {
      activeCount: active.length,
      dueStudents,
      todayReceiptsCount,
      todayCounterCollected,
      openEnquiries,
    };
  }, [students, enquiries, todayIso]);

  const activeNotices = useMemo(() => notices.filter((n) => !n.isArchived).slice(0, 4), [notices]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. FRONT DESK RECEPTION HERO BANNER (ZERO PROFIT / PAYROLL / EXPENSES) */}
      <div className="dark-card-preserve rounded-[30px] overflow-hidden border border-sky-400/35 bg-gradient-to-br from-[#062338] via-[#083B54] to-[#064E59] text-white shadow-xl relative">
        <div className="h-1.5 w-full bg-gradient-to-r from-sky-400 via-cyan-300 to-emerald-400" />
        <div className="p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-sky-400/20 text-sky-200 border border-sky-300/40 inline-flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                <span>Front Desk &amp; Admissions Counter</span>
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-400/20 text-emerald-200 border border-emerald-300/35">
                Session {currentSession}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">
              {getGreeting()}, {currentUser.name}
            </h1>
            <p className="text-xs text-sky-100/85">
              {schoolSettings.schoolName} — Admissions CRM, Guardian Desk &amp; Quick Fee Counter
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setActiveView('new-admission')}
              className="px-4 py-2.5 rounded-full bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition-colors"
            >
              <UserPlus className="w-4 h-4" />
              <span>New Admission</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('quick-fee-collect')}
              className="px-4 py-2.5 rounded-full bg-white/15 hover:bg-white/20 text-white border border-white/25 text-xs font-black flex items-center gap-1.5 transition-colors"
            >
              <Zap className="w-4 h-4" />
              <span>Quick Fee Counter</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveView('admission-enquiry')}
              className="px-4 py-2.5 rounded-full bg-white/10 hover:bg-white/15 text-white border border-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors"
            >
              <ClipboardList className="w-4 h-4" />
              <span>Enquiries ({stats.openEnquiries.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* 2. 4 FRONT DESK KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setActiveView('all-students')}
          className="glass-panel rounded-3xl p-5 text-left border border-sky-500/25 hover:border-sky-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Active Students</span>
            <span className="w-9 h-9 rounded-2xl bg-sky-500/15 text-sky-500 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-sky-500">{stats.activeCount}</p>
          <p className="text-[11px] text-[var(--text-muted)]">Enrolled campus directory</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('admission-enquiry')}
          className="glass-panel rounded-3xl p-5 text-left border border-violet-500/25 hover:border-violet-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Open Enquiries</span>
            <span className="w-9 h-9 rounded-2xl bg-violet-500/15 text-violet-500 flex items-center justify-center">
              <UserPlus className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-violet-500">
            {stats.openEnquiries.length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">Leads awaiting admission</p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('fee-collection')}
          className="glass-panel rounded-3xl p-5 text-left border border-emerald-500/25 hover:border-emerald-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Today&apos;s Counter</span>
            <span className="w-9 h-9 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
              <Receipt className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-emerald-500">
            ৳{stats.todayCounterCollected.toLocaleString()}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">
            {stats.todayReceiptsCount} receipts issued today
          </p>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('whatsapp-reminder')}
          className="glass-panel rounded-3xl p-5 text-left border border-rose-500/25 hover:border-rose-400 transition-all space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[var(--text-muted)]">Due Follow-Ups</span>
            <span className="w-9 h-9 rounded-2xl bg-rose-500/15 text-rose-500 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </span>
          </div>
          <p className="text-2xl font-black font-mono text-rose-500">
            {stats.dueStudents.length}
          </p>
          <p className="text-[11px] text-[var(--text-muted)]">Students with pending dues</p>
        </button>
      </div>

      {/* 3. FRONT DESK QUICK DOCK */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'New Admission', view: 'new-admission', icon: UserPlus, color: 'text-emerald-500' },
          { label: 'Admission CRM', view: 'admission-enquiry', icon: ClipboardList, color: 'text-violet-500' },
          { label: 'All Students', view: 'all-students', icon: Users, color: 'text-sky-500' },
          { label: 'Fee Counter', view: 'fee-collection', icon: Receipt, color: 'text-teal-500' },
          { label: 'Due Reminders', view: 'whatsapp-reminder', icon: MessageSquare, color: 'text-rose-500' },
          { label: 'Notice Board', view: 'notices', icon: Bell, color: 'text-amber-500' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.view}
              type="button"
              onClick={() => setActiveView(item.view)}
              className="glass-panel rounded-2xl p-3.5 text-left hover:border-[var(--primary)] transition-all flex items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Icon className={`w-4 h-4 flex-shrink-0 ${item.color}`} />
                <span className="text-xs font-bold text-[var(--text-main)] truncate">
                  {item.label}
                </span>
              </div>
              <ArrowRight className="w-3.5 h-3.5 text-[var(--text-muted)] flex-shrink-0" />
            </button>
          );
        })}
      </div>

      {/* 4. OPEN ADMISSION ENQUIRIES + DUE COUNTER QUEUE */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-violet-500" />
                <span>Open Admission Enquiries ({stats.openEnquiries.length})</span>
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Prospective guardians to follow up &amp; convert to admission
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('admission-enquiry')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              Manage CRM →
            </button>
          </div>

          {stats.openEnquiries.length === 0 ? (
            <div className="p-6 rounded-2xl border border-dashed border-emerald-400/35 bg-emerald-500/[0.04] text-center space-y-1">
              <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto" />
              <p className="text-xs font-black text-[var(--text-main)]">All Enquiries Handled!</p>
            </div>
          ) : (
            <div className="space-y-2 text-xs max-h-60 overflow-y-auto ios-scroll pr-1">
              {stats.openEnquiries.slice(0, 6).map((enq) => (
                <div
                  key={enq.id}
                  className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-black text-[var(--text-main)] truncate">
                      {enq.studentName}{' '}
                      <span className="font-semibold text-violet-500">
                        (Class {enq.targetClass})
                      </span>
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)] flex items-center gap-2">
                      <span>{enq.parentName}</span>
                      <span className="font-mono inline-flex items-center gap-1">
                        <Phone className="w-3 h-3 text-sky-500" />
                        {enq.phone}
                      </span>
                    </p>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-violet-500/15 text-violet-500 border border-violet-400/30 flex-shrink-0">
                    {enq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fee Counter Due Queue */}
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-500" />
                <span>Fee Counter — Pending Balances</span>
              </h2>
              <p className="text-[11px] text-[var(--text-muted)]">
                Click any student to open their 360° profile &amp; issue receipt
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveView('fee-collection')}
              className="text-[11px] font-bold text-[var(--primary)] hover:underline"
            >
              Open Counter →
            </button>
          </div>

          <div className="space-y-2 text-xs max-h-60 overflow-y-auto ios-scroll pr-1">
            {stats.dueStudents.slice(0, 6).map((st) => (
              <button
                key={st.id}
                type="button"
                onClick={() => {
                  setSelectedStudent(st);
                  setActiveView('student-profile');
                }}
                className="w-full p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-emerald-400 flex items-center justify-between gap-3 text-left transition-colors"
              >
                <div className="min-w-0">
                  <p className="font-black text-[var(--text-main)] truncate">{st.name}</p>
                  <p className="text-[10.5px] font-mono text-[var(--text-muted)]">
                    Class {st.class} ({st.section}) • {st.admissionNo}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-500 border border-rose-400/30 font-mono text-[10.5px] font-black flex-shrink-0">
                  ৳{st.fees.balance.toLocaleString()}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 5. CAMPUS CIRCULARS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-black text-[var(--text-main)] flex items-center gap-2">
            <Bell className="w-4 h-4 text-amber-500" />
            <span>Campus Notices &amp; Front Desk Circulars</span>
          </h2>
          <button
            type="button"
            onClick={() => setActiveView('notices')}
            className="text-[11px] font-bold text-[var(--primary)] hover:underline"
          >
            Notice Board →
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {activeNotices.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setActiveView('notices')}
              className="p-3 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-[var(--border-subtle)] hover:border-[var(--primary)] text-left transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-bold text-[var(--text-main)] truncate">{n.title}</p>
                <span className="text-[10px] font-mono text-[var(--text-muted)]">{n.date}</span>
              </div>
              <p className="text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                {n.content}
              </p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
