'use client';

import React from 'react';
import { useAcademic } from '@/lib/academic-context';
import { Header } from '@/components/layout/Header';
import { Sidebar } from '@/components/layout/Sidebar';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { StudentProfileView } from '@/components/students/StudentProfileView';
import { AdministrativeDashboard } from '@/components/dashboard/AdministrativeDashboard';
import { AllStudentsView } from '@/components/students/AllStudentsView';
import { FeeManagementView } from '@/components/fees/FeeManagementView';
import { AcademicsView } from '@/components/academics/AcademicsView';
import { StaffManagementView } from '@/components/staff/StaffManagementView';
import { FinanceView } from '@/components/finance/FinanceView';
import { SchoolSettingsView } from '@/components/settings/SchoolSettingsView';
import { NoticeBoardView } from '@/components/notices/NoticeBoardView';

export default function Home() {
  const { activeView, sidebarCollapsed, selectedStudent } = useAcademic();

  const getViewTitleAndSubtitle = () => {
    switch (activeView) {
      case 'dashboard':
        return {
          title: 'Dashboard',
          subtitle: 'Real-time overview of operations',
        };
      case 'student-profile':
        return {
          title: 'Student Profile',
          subtitle: 'Student records & credentials',
        };
      case 'all-students':
      case 'new-admission':
        return {
          title: 'Student Directory',
          subtitle: 'Admissions and student records',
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
      case 'my-profile':
        return {
          title: 'Settings',
          subtitle: 'School configurations',
        };
      default:
        return {
          title: 'Student Profile',
          subtitle: 'Student records & credentials',
        };
    }
  };

  const { title, subtitle } = getViewTitleAndSubtitle();

  const renderCurrentView = () => {
    switch (activeView) {
      case 'dashboard':
        return <AdministrativeDashboard />;
      case 'student-profile':
        return <StudentProfileView />;
      case 'all-students':
      case 'new-admission':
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
      case 'my-profile':
      case 'password-change':
        return <SchoolSettingsView />;
      default:
        return <StudentProfileView />;
    }
  };

  return (
    <div className="min-h-screen relative flex">
      {/* Background Ambience for Dark Themes */}
      <AuroraBackground />

      {/* Persistent Responsive Sidebar */}
      <Sidebar />

      {/* Main Content Area */}
      <div
        className={`flex-1 flex flex-col min-h-screen transition-all duration-300 relative z-10 w-full min-w-0 ${
          sidebarCollapsed ? 'ml-0 lg:ml-24' : 'ml-0 lg:ml-72 sm:lg:ml-[284px]'
        }`}
      >
        <Header pageTitle={title} pageSubtitle={subtitle} />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
          {renderCurrentView()}
        </main>
      </div>
    </div>
  );
}
