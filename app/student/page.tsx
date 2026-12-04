'use client';

import React, { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { useAuth } from '@/lib/auth-context';
import { AuroraBackground } from '@/components/layout/AuroraBackground';
import { StudentPortalLoginView } from '@/components/auth/StudentPortalLoginView';

const AuroraScholarWorkspace = dynamic(
  () =>
    import('@/components/student-portal/AuroraScholarWorkspace').then(
      (m) => m.AuroraScholarWorkspace
    ),
  {
    loading: () => (
      <div className="min-h-screen relative flex items-center justify-center p-6 overflow-x-clip">
        <AuroraBackground />
        <div className="relative z-10 glass-panel rounded-[28px] px-7 py-6 text-center max-w-xs w-full space-y-2">
          <p className="text-sm font-black text-[var(--text-main)]">Aurora Scholar Portal</p>
          <p className="text-[11px] text-[var(--text-muted)]">Loading your personal campus...</p>
        </div>
      </div>
    ),
  }
);

function StudentPortalGate() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { authReady, isDemoMode, showLoginScreen, user, activeSchool } = useAuth();

  const codeParam = searchParams.get('code') || '';
  const idParam = searchParams.get('id') || '';

  const isScholarRole =
    activeSchool?.role === 'student' || activeSchool?.role === 'parent';

  // If a Staff / Admin is already authenticated and visits /student, route them cleanly to /
  useEffect(() => {
    if (authReady && !isDemoMode && !showLoginScreen && user && activeSchool && !isScholarRole) {
      router.replace('/');
    }
  }, [authReady, isDemoMode, showLoginScreen, user, activeSchool, isScholarRole, router]);

  if (!authReady) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-6 overflow-x-clip">
        <AuroraBackground />
        <div className="relative z-10 glass-panel rounded-[28px] px-7 py-6 flex flex-col items-center gap-3 text-center max-w-xs w-full">
          <div className="w-12 h-12 rounded-full overflow-hidden ring-2 ring-sky-400/50 bg-[#000317] shadow-lg">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/icon.png"
              alt="Aurora Pathshala"
              className="w-full h-full object-cover scale-110"
            />
          </div>
          <div>
            <p className="text-sm font-black text-[var(--text-main)]">Student &amp; Parent Portal</p>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Connecting secure scholar session...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Student / Parent -> Exclusive Aurora Scholar Workspace
  if (!showLoginScreen && !isDemoMode && user && activeSchool && isScholarRole) {
    return <AuroraScholarWorkspace />;
  }

  // Otherwise show Exclusive Student & Parent Login Portal (Zero Admin / Staff / Google / Demo)
  return (
    <div className="min-h-screen relative overflow-x-clip">
      <AuroraBackground />
      <StudentPortalLoginView initialSchoolCode={codeParam} initialAdmissionNo={idParam} />
    </div>
  );
}

export default function StudentPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen relative flex items-center justify-center p-6 overflow-x-clip">
          <AuroraBackground />
        </div>
      }
    >
      <StudentPortalGate />
    </Suspense>
  );
}
