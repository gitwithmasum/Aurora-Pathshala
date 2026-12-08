'use client';

import React, { useEffect } from 'react';
import dynamic from 'next/dynamic';
import { UserRole } from '@/types';
import { useAcademic, useSidebarState } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { canAccessView, getRoleAccessSummary, getRoleBadgeLabel } from '@/lib/rbac';
import { AuthPortalView } from '@/components/auth/AuthPortalView';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { MobileBottomNav } from '@/components/layout/MobileBottomNav';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { AdministrativeDashboard } from '@/components/dashboard/AdministrativeDashboard';

const ModuleSkeleton = () => (
  <div className="w-full space-y-5 animate-fade-in">
    <div className="glass-panel rounded-3xl p-6 h-28" />
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div className="glass-panel rounded-3xl h-28" />
      <div className="glass-panel rounded-3xl h-28" />
      <div className="glass-panel rounded-3xl h-28" />
      <div className="glass-panel rounded-3xl h-28" />
    </div>
    <div className="glass-panel rounded-3xl h-64" />
  </div>
);

const AllStudentsView = dynamic(
  () => import('@/components/students/AllStudentsView').then((m) => m.AllStudentsView),
  { loading: () => <ModuleSkeleton /> }
);
const FeeManagementView = dynamic(
  () => import('@/components/fees/FeeManagementView').then((m) => m.FeeManagementView),
  { loading: () => <ModuleSkeleton /> }
);
const AcademicsView = dynamic(
  () => import('@/components/academics/AcademicsView').then((m) => m.AcademicsView),
  { loading: () => <ModuleSkeleton /> }
);
const StaffManagementView = dynamic(
  () => import('@/components/staff/StaffManagementView').then((m) => m.StaffManagementView),
  { loading: () => <ModuleSkeleton /> }
);
const FinanceView = dynamic(
  () => import('@/components/finance/FinanceView').then((m) => m.FinanceView),
  { loading: () => <ModuleSkeleton /> }
);
const SchoolSettingsView = dynamic(
  () => import('@/components/settings/SchoolSettingsView').then((m) => m.SchoolSettingsView),
  { loading: () => <ModuleSkeleton /> }
);
const NoticeBoardView = dynamic(
  () => import('@/components/notices/NoticeBoardView').then((m) => m.NoticeBoardView),
  { loading: () => <ModuleSkeleton /> }
);
const AuroraAnnexView = dynamic(
  () => import('@/components/profile/AuroraAnnexView').then((m) => m.AuroraAnnexView),
  { loading: () => <ModuleSkeleton /> }
);
const AuroraScholarWorkspace = dynamic(
  () =>
    import('@/components/student-portal/AuroraScholarWorkspace').then(
      (m) => m.AuroraScholarWorkspace
    ),
  { loading: () => <ModuleSkeleton /> }
);
const TeacherDashboard = dynamic(
  () => import('@/components/dashboard/TeacherDashboard').then((m) => m.TeacherDashboard),
  { loading: () => <ModuleSkeleton /> }
);
const AccountantDashboard = dynamic(
  () => import('@/components/dashboard/AccountantDashboard').then((m) => m.AccountantDashboard),
  { loading: () => <ModuleSkeleton /> }
);
const FrontDeskDashboard = dynamic(
  () => import('@/components/dashboard/FrontDeskDashboard').then((m) => m.FrontDeskDashboard),
  { loading: () => <ModuleSkeleton /> }
);

class ModuleErrorBoundary extends React.Component<
  { viewKey: string; onReset: () => void; children: React.ReactNode },
  { hasError: boolean; isChunkError: boolean; message: string }
> {
  constructor(props: { viewKey: string; onReset: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, isChunkError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    const msg = error?.message || 'Module failed to render';
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      /Loading chunk|Failed to fetch dynamically imported module|Importing a module script failed/i.test(
        msg
      );
    return { hasError: true, isChunkError, message: msg };
  }

  componentDidCatch(error: Error) {
    const msg = error?.message || '';
    const isChunk =
      error?.name === 'ChunkLoadError' ||
      /Loading chunk|Failed to fetch dynamically imported module/i.test(msg);
    if (isChunk && typeof window !== 'undefined') {
      const key = 'aurora_chunk_autoreload_ts';
      const last = Number(window.sessionStorage.getItem(key) || '0');
      if (Date.now() - last > 15000) {
        window.sessionStorage.setItem(key, String(Date.now()));
        window.location.reload();
      }
    }
  }

  componentDidUpdate(prevProps: { viewKey: string }) {
    if (prevProps.viewKey !== this.props.viewKey && this.state.hasError) {
      this.setState({ hasError: false, isChunkError: false, message: '' });
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="max-w-md mx-auto mt-12 glass-panel rounded-[30px] p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-500 flex items-center justify-center mx-auto text-lg font-black">
            ↻
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-black text-[var(--text-main)]">
              {this.state.isChunkError
                ? 'New App Update Available'
                : 'Module Temporarily Unavailable'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">
              {this.state.isChunkError
                ? 'A fresh version of Aurora Pathshala was just deployed. Reload once to sync the latest modules.'
                : this.state.message}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
            >
              Reload App
            </button>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, isChunkError: false, message: '' });
                this.props.onReset();
              }}
              className="px-4 py-2.5 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            >
              Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const ActiveModuleView = React.memo(
  ({ activeView, userRole }: { activeView: string; userRole: UserRole }) => {
    const useFacultyDashboard =
      userRole === 'teacher' || userRole === 'librarian' || userRole === 'transport_manager';

    const renderRoleDashboard = () => {
      if (userRole === 'accountant') return <AccountantDashboard />;
      if (userRole === 'receptionist') return <FrontDeskDashboard />;
      if (useFacultyDashboard) return <TeacherDashboard />;
      return <AdministrativeDashboard />;
    };

    switch (activeView) {
      case 'dashboard':
        return renderRoleDashboard();
      case 'student-profile':
      case 'all-students':
      case 'new-admission':
      case 'admission-enquiry':
      case 'passed-out':
      case 'promotion':
      case 'session-report':
        return <AllStudentsView />;
      case 'fee-structure':
      case 'fee-collection':
      case 'quick-fee-collect':
      case 'whatsapp-reminder':
      case 'fee-deletion-log':
        return <FeeManagementView />;
      case 'attendance':
      case 'attendance-report':
      case 'exams':
      case 'marks-entry':
      case 'class-result':
      case 'subjects':
      case 'class-subject-map':
      case 'exam-schedule':
        return <AcademicsView />;
      case 'staff-management':
      case 'salary-management':
      case 'salary-report':
        return <StaffManagementView />;
      case 'expenses':
      case 'financial-reports':
      case 'income-vs-expense':
        return <FinanceView />;
      case 'notices':
        return <NoticeBoardView />;
      case 'admin-settings':
      case 'system-settings':
        return <SchoolSettingsView />;
      case 'my-profile':
        return <AuroraAnnexView initialTab="profile" />;
      case 'password-change':
        return <AuroraAnnexView initialTab="security" />;
      default:
        return renderRoleDashboard();
    }
  }
);
ActiveModuleView.displayName = 'ActiveModuleView';

export default function Home() {
  const { activeView, setActiveView, currentUser } = useAcademic();
  const { sidebarCollapsed } = useSidebarState();
  const {
    authReady,
    showLoginScreen,
    isCloudConfigured,
    isDemoMode,
    user,
    activeSchool,
  } = useAuth();

  // Silently prefetch all secondary modules during browser idle time for 0ms instant tab switching
  useEffect(() => {
    const prefetchModules = () => {
      void import('@/components/students/AllStudentsView');
      void import('@/components/fees/FeeManagementView');
      void import('@/components/academics/AcademicsView');
      void import('@/components/finance/FinanceView');
      void import('@/components/staff/StaffManagementView');
      void import('@/components/notices/NoticeBoardView');
      void import('@/components/settings/SchoolSettingsView');
      void import('@/components/profile/AuroraAnnexView');
    };

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(prefetchModules, { timeout: 2200 });
      return () => w.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchModules, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  if (!authReady) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-6 overflow-x-clip">
        <AuroraBackground />
        <div className="relative z-10 glass-panel rounded-[28px] px-7 py-6 flex flex-col items-center gap-3 text-center max-w-xs w-full">
          <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-cyan-400/50 bg-[#000317] shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="Aurora Pathshala"
              className="w-full h-full object-cover scale-110"
            />
          </div>
          <div>
            <p className="text-sm font-black text-[var(--text-main)]">Aurora Pathshala OS</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Connecting cloud session...
            </p>
          </div>
        </div>
      </div>
    );
  }

  const requiresAuthPortal =
    showLoginScreen || (isCloudConfigured && !isDemoMode && (!user || !activeSchool));

  if (requiresAuthPortal) {
    return (
      <div className="min-h-screen relative overflow-x-clip">
        <AuroraBackground />
        <AuthPortalView />
      </div>
    );
  }

  // Strict Role Isolation: Authenticated Students & Parents ALWAYS receive the exclusive Aurora Scholar Workspace
  if (
    !isDemoMode &&
    activeSchool &&
    (activeSchool.role === 'student' || activeSchool.role === 'parent')
  ) {
    return <AuroraScholarWorkspace />;
  }

  const getViewTitleAndSubtitle = () => {
    switch (activeView) {
      case 'dashboard':
        return {
          title: 'Dashboard',
          subtitle: 'Real-time overview of operations',
        };
      case 'student-profile':
      case 'all-students':
      case 'new-admission':
      case 'admission-enquiry':
      case 'passed-out':
      case 'promotion':
      case 'session-report':
        return {
          title: 'Students & Admissions',
          subtitle: 'Directory, 360° profiles & records',
        };
      case 'fee-structure':
      case 'fee-collection':
      case 'quick-fee-collect':
      case 'whatsapp-reminder':
      case 'fee-deletion-log':
        return {
          title: 'Fee Management',
          subtitle: 'Fee structures & collections',
        };
      case 'attendance':
      case 'attendance-report':
      case 'exams':
      case 'marks-entry':
      case 'class-result':
      case 'subjects':
      case 'exam-schedule':
        return {
          title: 'Academics & Exams',
          subtitle: 'Attendance, schedules & grades',
        };
      case 'staff-management':
      case 'salary-management':
      case 'salary-report':
        return {
          title: 'Staff & Payroll',
          subtitle: 'Faculty and salary records',
        };
      case 'expenses':
      case 'financial-reports':
      case 'income-vs-expense':
        return {
          title: 'Finance & Ledger',
          subtitle: 'Vouchers & transactions',
        };
      case 'notices':
        return {
          title: 'Notice Board',
          subtitle: 'Official circulars & announcements',
        };
      case 'admin-settings':
      case 'system-settings':
        return {
          title: 'Settings',
          subtitle: 'School configurations',
        };
      case 'my-profile':
      case 'password-change':
        return {
          title: 'Aurora Annex',
          subtitle: 'Profile, schools & security',
        };
      default:
        if (currentUser.role === 'accountant') {
          return {
            title: 'Accounts Dashboard',
            subtitle: 'Fee collection, vouchers, ledger & payroll',
          };
        }
        if (currentUser.role === 'receptionist') {
          return {
            title: 'Front Desk',
            subtitle: 'Admissions CRM, guardian desk & fee counter',
          };
        }
        return currentUser.role === 'teacher' ||
          currentUser.role === 'librarian' ||
          currentUser.role === 'transport_manager'
          ? {
              title: 'Faculty Dashboard',
              subtitle: 'Academic overview, attendance & exam duty',
            }
          : {
              title: 'Dashboard',
              subtitle: 'Real-time overview of operations',
            };
    }
  };

  const { title, subtitle } = getViewTitleAndSubtitle();

  return (
    <div className="min-h-screen relative flex overflow-x-clip">
      {/* Background Ambience for Dark Themes */}
      <AuroraBackground />

      {/* Persistent Responsive Sidebar (Desktop + Slide-in Mobile Drawer) */}
      <Sidebar />

      {/* Main Content Area (Lockstep 280ms Apple spring glide synced with Sidebar width) */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-[padding] duration-[280ms] ease-[cubic-bezier(0.22,1,0.36,1)] relative z-10 w-full min-w-0 max-w-full ${
          sidebarCollapsed ? 'pl-0 lg:pl-[92px]' : 'pl-0 lg:pl-[280px]'
        }`}
      >
        <Header pageTitle={title} pageSubtitle={subtitle} />

        <main className="flex-1 px-3 pt-2.5 pb-28 sm:p-6 sm:pb-28 lg:p-8 max-w-[1600px] w-full mx-auto min-w-0">
          {canAccessView(currentUser.role, activeView) ? (
            <ModuleErrorBoundary
              viewKey={`${activeSchool?.schoolId || 'demo'}-${activeView}`}
              onReset={() => setActiveView('dashboard')}
            >
              <ActiveModuleView
                key={activeSchool?.schoolId || 'demo'}
                activeView={activeView}
                userRole={currentUser.role}
              />
            </ModuleErrorBoundary>
          ) : (
            <div className="max-w-md mx-auto mt-12 glass-panel rounded-[30px] p-7 text-center space-y-4 animate-fade-in">
              <div className="w-14 h-14 rounded-full bg-amber-500/15 border border-amber-400/40 text-amber-500 flex items-center justify-center mx-auto text-xl font-black">
                🔒
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-black text-[var(--text-main)]">
                  Module Restricted for {getRoleBadgeLabel(currentUser.role)}
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Your current role grants access to: {getRoleAccessSummary(currentUser.role)}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveView('dashboard')}
                className="px-5 py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
              >
                Return to Dashboard
              </button>
            </div>
          )}
        </main>
      </div>

      {/* Mobile-Only Floating iOS Glassmorphic Bottom Navbar & All-Modules Sheet */}
      <MobileBottomNav />
    </div>
  );
}
