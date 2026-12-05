'use client';

import React, { useState } from 'react';
import {
  ShieldCheck,
  Mail,
  Lock,
  User,
  Building2,
  KeyRound,
  GraduationCap,
  Sparkles,
  RefreshCw,
  LogOut,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Clock,
  Eye,
  EyeOff,
  Sun,
  Moon,
  HelpCircle,
} from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { useSchoolLookup } from './useSchoolLookup';

function evaluatePasswordStrength(pw: string): { label: string; score: number; barClass: string } {
  if (!pw) return { label: '', score: 0, barClass: 'bg-slate-400' };
  let score = 0;
  if (pw.length >= 6) score += 1;
  if (pw.length >= 10) score += 1;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) score += 1;
  if (score <= 1) return { label: 'Weak', score: 25, barClass: 'bg-rose-500' };
  if (score === 2) return { label: 'Fair', score: 55, barClass: 'bg-amber-500' };
  if (score === 3) return { label: 'Good', score: 80, barClass: 'bg-sky-500' };
  return { label: 'Strong', score: 100, barClass: 'bg-emerald-500' };
}

const PILL_INPUT_CLASS =
  'w-full pl-10 pr-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]';

const PILL_TRIGGER_CLASS =
  'w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

const GoogleIcon = () => (
  <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const AuthPortalView: React.FC = () => {
  const {
    isCloudConfigured,
    user,
    activeSchool,
    pendingMemberships,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resendConfirmationEmail,
    sendPasswordResetEmail,
    signInWithStudentId,
    createSchoolWorkspace,
    requestJoinSchool,
    refreshMemberships,
    enterDemoWorkspace,
    signOut,
  } = useAuth();
  const { theme, setTheme } = useTheme();

  // Login Screen State
  const [portalTab, setPortalTab] = useState<'staff' | 'student'>('staff');
  const [authSubMode, setAuthSubMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showStaffPass, setShowStaffPass] = useState(false);

  // Student Portal Login State
  const [stuSchoolCode, setStuSchoolCode] = useState('');
  const [stuAdmissionNo, setStuAdmissionNo] = useState('');
  const [stuPin, setStuPin] = useState('');
  const [showStuPin, setShowStuPin] = useState(false);
  const [showStuForgotTip, setShowStuForgotTip] = useState(false);

  // Multi-School Onboarding State (shown after cloud login when user has no active school yet)
  const [onboardTab, setOnboardTab] = useState<'create' | 'join'>('create');
  const [newSchoolName, setNewSchoolName] = useState('');
  const [newSchoolCode, setNewSchoolCode] = useState('');
  const [newEiin, setNewEiin] = useState('');
  const [newBoard, setNewBoard] = useState('Dhaka Board');
  const [newAddress, setNewAddress] = useState('Dhaka, Bangladesh');

  const [joinCode, setJoinCode] = useState('');
  const [joinRole, setJoinRole] = useState<UserRole>('teacher');
  const [joinAdmissionNo, setJoinAdmissionNo] = useState('');

  const [busy, setBusy] = useState(false);
  const [pendingVerifyEmail, setPendingVerifyEmail] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const studentSchoolLookup = useSchoolLookup(stuSchoolCode);
  const joinSchoolLookup = useSchoolLookup(joinCode);
  const passwordStrength = evaluatePasswordStrength(password);

  const handleGoogle = async () => {
    setBusy(true);
    setFeedback(null);
    const res = await signInWithGoogle();
    setBusy(false);
    if (!res.ok && res.error) {
      setFeedback({ type: 'error', text: res.error });
    }
  };

  const handleStaffEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    if (authSubMode === 'forgot') {
      const res = await sendPasswordResetEmail(email);
      setBusy(false);
      if (!res.ok && res.error) {
        setFeedback({ type: 'error', text: res.error });
      } else {
        setFeedback({
          type: 'success',
          text: `Password reset link sent to ${email.trim()}. Check your inbox (and spam folder).`,
        });
      }
      return;
    }
    if (authSubMode === 'signin') {
      const res = await signInWithEmail(email, password);
      setBusy(false);
      if (!res.ok && res.error) setFeedback({ type: 'error', text: res.error });
    } else {
      const res = await signUpWithEmail(fullName || 'School Admin', email, password);
      setBusy(false);
      if (!res.ok && res.error) {
        setPendingVerifyEmail(null);
        setFeedback({ type: 'error', text: res.error });
      } else if (res.needsVerify) {
        setPendingVerifyEmail(email.trim());
        setFeedback({
          type: 'success',
          text: `Confirmation link sent to ${email.trim()}. Check Inbox & Spam, or tap Resend below.`,
        });
      }
    }
  };

  const handleResendVerify = async () => {
    if (!pendingVerifyEmail) return;
    setBusy(true);
    const res = await resendConfirmationEmail(pendingVerifyEmail);
    setBusy(false);
    if (!res.ok && res.error) {
      setFeedback({ type: 'error', text: res.error });
    } else {
      setFeedback({
        type: 'success',
        text: `Confirmation email re-sent to ${pendingVerifyEmail}. Check your Spam folder too.`,
      });
    }
  };

  const handleStudentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await signInWithStudentId(stuSchoolCode, stuAdmissionNo, stuPin);
    setBusy(false);
    if (!res.ok && res.error) setFeedback({ type: 'error', text: res.error });
  };

  const handleCreateSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await createSchoolWorkspace({
      name: newSchoolName,
      schoolCode: newSchoolCode,
      eiin: newEiin,
      board: newBoard,
      address: newAddress,
    });
    setBusy(false);
    if (!res.ok && res.error) setFeedback({ type: 'error', text: res.error });
  };

  const handleJoinSchool = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    const res = await requestJoinSchool({
      schoolCode: joinCode,
      requestedRole: joinRole,
      admissionNo: joinAdmissionNo,
    });
    setBusy(false);
    if (!res.ok && res.error) {
      setFeedback({ type: 'error', text: res.error });
    } else {
      setFeedback({
        type: 'success',
        text: 'Join request sent! Waiting for the School Principal to approve your access.',
      });
    }
  };

  // CASE A: Authenticated in Cloud Mode, waiting for Principal Approval
  const isWaitingApproval = Boolean(
    isCloudConfigured && user && !activeSchool && pendingMemberships.length > 0
  );

  // CASE B: Authenticated in Cloud Mode, no school workspace created/joined yet
  const isOnboarding = Boolean(
    isCloudConfigured && user && !activeSchool && pendingMemberships.length === 0
  );

  return (
    <div className="min-h-screen w-full relative flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Top-Right Compact iOS 3-Theme Switcher */}
      <div className="fixed top-4 right-4 z-20 flex items-center glass-pill p-1 rounded-full shadow-lg">
        <button
          type="button"
          onClick={() => setTheme('white')}
          className={`p-1.5 rounded-full transition-all ${
            theme === 'white'
              ? 'bg-amber-100 text-amber-600 shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
          }`}
          title="White Theme"
          aria-label="White Theme"
        >
          <Sun className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setTheme('aurora')}
          className={`p-1.5 rounded-full transition-all ${
            theme === 'aurora'
              ? 'bg-gradient-to-r from-teal-500 to-emerald-400 text-white shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
          }`}
          title="Hybrid Aurora Theme"
          aria-label="Hybrid Aurora Theme"
        >
          <Sparkles className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={() => setTheme('ocean')}
          className={`p-1.5 rounded-full transition-all ${
            theme === 'ocean'
              ? 'bg-gradient-to-r from-sky-500 to-blue-500 text-white shadow-sm'
              : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
          }`}
          title="Ocean Blue Theme"
          aria-label="Ocean Blue Theme"
        >
          <Moon className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="w-full max-w-md space-y-4 relative z-10 animate-fade-in">
        {/* Main Frosted Glass Card */}
        <div className="glass-panel rounded-[32px] p-6 sm:p-7 space-y-5 relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-cyan-400/60 to-transparent pointer-events-none" />

          {/* Brand Logo Pod Inside Card (Replaces Multi-School Cloud Sign In Title Block) */}
          <div className="text-center">
            <div className="inline-flex items-center justify-center px-6 py-2.5 rounded-[22px] bg-[#041B22] border border-cyan-400/30 shadow-[0_14px_32px_-8px_rgba(4,27,34,0.45)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/aurora_pathshala_brand.png"
                alt="Aurora Pathshala"
                className="h-14 sm:h-16 w-auto object-contain filter drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)]"
              />
            </div>
          </div>

          {/* Feedback Alert */}
          {feedback && (
            <div
              className={`p-3.5 rounded-2xl border text-xs font-medium flex items-start gap-2.5 ${
                feedback.type === 'error'
                  ? 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-400/35 text-rose-700 dark:text-rose-200'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-200'
              }`}
            >
              {feedback.type === 'error' ? (
                <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              )}
              <div className="space-y-1.5 flex-1">
                <span className="block">{feedback.text}</span>
                {feedback.type === 'success' && pendingVerifyEmail && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleResendVerify()}
                    className="inline-flex items-center gap-1 text-[11px] font-black underline hover:opacity-80 disabled:opacity-50"
                  >
                    <RefreshCw className="w-3 h-3" />
                    <span>Resend Confirmation Email</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* ==================== VIEW 1: PENDING APPROVAL ==================== */}
          {isWaitingApproval && (
            <div className="text-center space-y-5 py-2">
              <div className="w-14 h-14 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-400 flex items-center justify-center mx-auto">
                <Clock className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-black text-[var(--text-main)]">
                  Awaiting Principal Approval
                </h2>
                <p className="text-xs text-[var(--text-muted)]">
                  Signed in as <strong className="text-[var(--text-main)]">{user?.email}</strong>.
                  Your access is securely locked until approved.
                </p>
              </div>

              <div className="space-y-2 text-left text-xs">
                {pendingMemberships.map((m) => (
                  <div
                    key={m.membershipId}
                    className="p-3.5 rounded-2xl bg-amber-500/[0.06] border border-amber-400/25 flex items-center justify-between"
                  >
                    <div>
                      <p className="font-bold text-[var(--text-main)]">{m.schoolName}</p>
                      <p className="text-[11px] font-mono text-[var(--text-muted)]">
                        Code: {m.schoolCode} • Role: {m.role}
                      </p>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400">
                      Pending
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => void refreshMemberships()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] text-white shadow-md"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Check Approval</span>
                </button>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}

          {/* ==================== VIEW 2: MULTI-SCHOOL ONBOARDING ==================== */}
          {isOnboarding && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-[var(--text-main)]">
                    Welcome, {user?.fullName}
                  </h2>
                  <p className="text-xs text-[var(--text-muted)]">
                    Create your school cloud workspace or join an existing campus
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="w-8 h-8 rounded-full border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] hover:text-rose-400"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Create vs Join Segmented Toggle */}
              <div className="flex items-center p-1 rounded-full bg-slate-200/75 dark:bg-white/[0.05] border border-[var(--border-subtle)] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setOnboardTab('create')}
                  className={`flex-1 py-2 rounded-full border transition-all ${
                    onboardTab === 'create'
                      ? 'bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-400/50 shadow-sm'
                      : 'border-transparent text-[var(--text-muted)]'
                  }`}
                >
                  Create New School
                </button>
                <button
                  type="button"
                  onClick={() => setOnboardTab('join')}
                  className={`flex-1 py-2 rounded-full border transition-all ${
                    onboardTab === 'join'
                      ? 'bg-white dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-400/50 shadow-sm'
                      : 'border-transparent text-[var(--text-muted)]'
                  }`}
                >
                  Join by School Code
                </button>
              </div>

              {onboardTab === 'create' ? (
                <form onSubmit={handleCreateSchool} className="space-y-3 text-xs">
                  <div className="relative">
                    <Building2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={newSchoolName}
                      onChange={(e) => setNewSchoolName(e.target.value)}
                      placeholder="School Name (e.g. Dream Valley Public School)"
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={newSchoolCode}
                        onChange={(e) => setNewSchoolCode(e.target.value.toUpperCase())}
                        placeholder="School Code (DVPS)"
                        className={`${PILL_INPUT_CLASS} font-mono uppercase`}
                      />
                    </div>
                    <input
                      type="text"
                      value={newEiin}
                      onChange={(e) => setNewEiin(e.target.value)}
                      placeholder="EIIN (e.g. 134521)"
                      className="w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-mono focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <GlassSelect
                      value={newBoard}
                      onChange={setNewBoard}
                      options={[
                        'Dhaka Board',
                        'Chattogram Board',
                        'Rajshahi Board',
                        'Sylhet Board',
                        'Cumilla Board',
                        'Jashore Board',
                        'Madrasah Board',
                        'Cambridge / Edexcel',
                      ]}
                      className={PILL_TRIGGER_CLASS}
                      ariaLabel="Select education board"
                    />
                    <input
                      type="text"
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      placeholder="City / Address"
                      className="w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{busy ? 'Creating Cloud Workspace...' : 'Create School & Launch OS'}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleJoinSchool} className="space-y-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="Enter School Code (e.g. 237652)"
                        className={`${PILL_INPUT_CLASS} font-mono uppercase`}
                      />
                    </div>
                    {joinSchoolLookup.status === 'found' && (
                      <p className="px-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>
                          {joinSchoolLookup.name}
                          {joinSchoolLookup.board ? ` • ${joinSchoolLookup.board}` : ''}
                        </span>
                      </p>
                    )}
                  </div>
                  <GlassSelect
                    value={joinRole}
                    onChange={(v) => setJoinRole(v as UserRole)}
                    options={[
                      { value: 'teacher', label: 'Teacher / Faculty' },
                      { value: 'accountant', label: 'Accountant / Accounts Desk' },
                      { value: 'receptionist', label: 'Front Desk / Admissions' },
                      { value: 'parent', label: 'Parent / Guardian' },
                      { value: 'student', label: 'Student' },
                    ]}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Requested role"
                  />
                  {(joinRole === 'student' || joinRole === 'parent') && (
                    <input
                      type="text"
                      value={joinAdmissionNo}
                      onChange={(e) => setJoinAdmissionNo(e.target.value.toUpperCase())}
                      placeholder="Student Admission ID (e.g. ADM002)"
                      className="w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-mono focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  )}
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <ArrowRight className="w-4 h-4" />
                    <span>{busy ? 'Submitting Request...' : 'Request Access to School'}</span>
                  </button>
                </form>
              )}
            </div>
          )}

          {/* ==================== VIEW 3: MAIN LOGIN PORTAL ==================== */}
          {!isWaitingApproval && !isOnboarding && (
            <div className="space-y-5">
              {/* Dual Portal Segmented Switch: Staff (Google/Email) vs Student/Parent (ID+PIN) */}
              <div className="flex items-center p-1 rounded-full bg-slate-200/75 dark:bg-white/[0.05] border border-[var(--border-subtle)] text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setPortalTab('staff');
                    setFeedback(null);
                  }}
                  className={`flex-1 py-2 rounded-full flex items-center justify-center gap-1.5 border transition-all ${
                    portalTab === 'staff'
                      ? 'bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-400/50 shadow-sm'
                      : 'border-transparent text-[var(--text-muted)]'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Staff &amp; Admin</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPortalTab('student');
                    setFeedback(null);
                  }}
                  className={`flex-1 py-2 rounded-full flex items-center justify-center gap-1.5 border transition-all ${
                    portalTab === 'student'
                      ? 'bg-white dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-400/50 shadow-sm'
                      : 'border-transparent text-[var(--text-muted)]'
                  }`}
                >
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>Student / Parent</span>
                </button>
              </div>

              {portalTab === 'staff' ? (
                <div className="space-y-4">
                  {/* Primary Google OAuth Button */}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleGoogle()}
                    className="w-full py-2.5 px-4 rounded-full bg-white text-slate-900 hover:bg-slate-50 border border-slate-200/90 dark:border-transparent font-bold text-xs flex items-center justify-center gap-2.5 shadow-md transition-all active:scale-[0.98] disabled:opacity-60"
                  >
                    <GoogleIcon />
                    <span>Continue with Google</span>
                  </button>

                  <div className="flex items-center gap-3 text-[10px] text-[var(--text-muted)] uppercase font-bold">
                    <span className="flex-1 h-[1px] bg-[var(--border-subtle)]" />
                    <span>or Email</span>
                    <span className="flex-1 h-[1px] bg-[var(--border-subtle)]" />
                  </div>

                  <form onSubmit={handleStaffEmailSubmit} className="space-y-3 text-xs">
                    {authSubMode === 'signup' && (
                      <div className="relative">
                        <User className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          required
                          autoComplete="name"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Full Name (e.g. Prof. Mahfuzur Rahman)"
                          className={PILL_INPUT_CLASS}
                        />
                      </div>
                    )}
                    <div className="relative">
                      <Mail className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="principal@school.edu.bd"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    {authSubMode !== 'forgot' && (
                      <div className="space-y-1.5">
                        <div className="relative">
                          <Lock className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showStaffPass ? 'text' : 'password'}
                            required
                            minLength={6}
                            autoComplete={
                              authSubMode === 'signup' ? 'new-password' : 'current-password'
                            }
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="Password (min 6 chars)"
                            className={`${PILL_INPUT_CLASS} pr-10`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowStaffPass((p) => !p)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                            aria-label="Toggle password visibility"
                          >
                            {showStaffPass ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>

                        {authSubMode === 'signup' && password && (
                          <div className="px-2 space-y-1">
                            <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${passwordStrength.barClass}`}
                                style={{ width: `${passwordStrength.score}%` }}
                              />
                            </div>
                            <p className="text-[10px] font-bold text-[var(--text-muted)]">
                              Password Strength: {passwordStrength.label}
                            </p>
                          </div>
                        )}

                        {authSubMode === 'signin' && (
                          <div className="flex justify-end pr-2">
                            <button
                              type="button"
                              onClick={() => {
                                setAuthSubMode('forgot');
                                setFeedback(null);
                              }}
                              className="text-[10.5px] font-bold text-[var(--primary)] hover:underline"
                            >
                              Forgot Password?
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={busy}
                      className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all disabled:opacity-60"
                    >
                      {busy
                        ? authSubMode === 'forgot'
                          ? 'Sending Reset Link...'
                          : 'Authenticating...'
                        : authSubMode === 'forgot'
                        ? 'Send Password Reset Link'
                        : authSubMode === 'signin'
                        ? 'Sign In to Cloud Workspace'
                        : 'Create Cloud Account'}
                    </button>

                    <p className="text-center text-[11px] text-[var(--text-muted)]">
                      {authSubMode === 'forgot' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setAuthSubMode('signin');
                            setFeedback(null);
                          }}
                          className="font-bold text-[var(--primary)] hover:underline"
                        >
                          ← Back to Sign In
                        </button>
                      ) : (
                        <>
                          {authSubMode === 'signin'
                            ? "Don't have an account? "
                            : 'Already registered? '}
                          <button
                            type="button"
                            onClick={() => {
                              setAuthSubMode(authSubMode === 'signin' ? 'signup' : 'signin');
                              setFeedback(null);
                            }}
                            className="font-bold text-[var(--primary)] hover:underline"
                          >
                            {authSubMode === 'signin' ? 'Create Account' : 'Sign In'}
                          </button>
                        </>
                      )}
                    </p>
                  </form>
                </div>
              ) : (
                <form onSubmit={handleStudentSubmit} className="space-y-3 text-xs">
                  <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-500/[0.1] border border-sky-200 dark:border-sky-400/30 text-[11px] font-medium text-sky-800 dark:text-sky-200">
                    Sign in anytime using the <strong>School Code</strong>, <strong>Student ID</strong>,
                    and <strong>Portal Code / PIN</strong> sent to your admission email.
                  </div>
                  <div className="space-y-1.5">
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        required
                        autoComplete="organization"
                        value={stuSchoolCode}
                        onChange={(e) => setStuSchoolCode(e.target.value.toUpperCase())}
                        placeholder="School Code (e.g. 237652)"
                        className={`${PILL_INPUT_CLASS} font-mono uppercase`}
                      />
                    </div>
                    {studentSchoolLookup.status === 'found' && (
                      <p className="px-3 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>
                          {studentSchoolLookup.name}
                          {studentSchoolLookup.board ? ` • ${studentSchoolLookup.board}` : ''}
                        </span>
                      </p>
                    )}
                  </div>
                  <div className="relative">
                    <GraduationCap className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      autoComplete="username"
                      value={stuAdmissionNo}
                      onChange={(e) => setStuAdmissionNo(e.target.value.toUpperCase())}
                      placeholder="Student ID (e.g. ADM004)"
                      className={`${PILL_INPUT_CLASS} font-mono uppercase`}
                    />
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type={showStuPin ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={stuPin}
                      onChange={(e) => setStuPin(e.target.value)}
                      placeholder="Portal Code / PIN (e.g. AP-648291)"
                      className={`${PILL_INPUT_CLASS} pr-10 font-mono`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowStuPin((p) => !p)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                      aria-label="Toggle Portal Code visibility"
                    >
                      {showStuPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 rounded-full text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white shadow-lg transition-all disabled:opacity-60"
                  >
                    {busy ? 'Opening Aurora Annex...' : 'Open Aurora Annex'}
                  </button>
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setShowStuForgotTip((p) => !p)}
                      className="inline-flex items-center gap-1 text-[10.5px] font-bold text-[var(--text-muted)] hover:text-[var(--primary)]"
                    >
                      <HelpCircle className="w-3 h-3" />
                      <span>Forgot Portal Code / PIN?</span>
                    </button>
                    {showStuForgotTip && (
                      <p className="mt-1.5 p-2.5 rounded-2xl bg-black/[0.04] dark:bg-white/[0.04] border border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)]">
                        Contact your School Admin / Office Desk — they can issue a new Portal Code
                        to your email in 5 seconds.
                      </p>
                    )}
                  </div>
                </form>
              )}

              {/* Interactive Demo Mode Fallback Strip */}
              <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2.5">
                <button
                  type="button"
                  onClick={() => enterDemoWorkspace('super_admin')}
                  className="w-full py-2.5 px-4 rounded-full text-xs font-bold bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-400/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-600 hover:text-white flex items-center justify-center gap-2 transition-all"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Continue in Interactive Demo Mode</span>
                </button>
                <p className="text-[10px] text-center text-[var(--text-muted)]">
                  Multi-Tenant PostgreSQL RLS • Google OAuth 2.0 • Sub-Second Cloud Sync
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
