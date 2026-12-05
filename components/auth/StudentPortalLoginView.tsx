'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  GraduationCap,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Sun,
  Sparkles,
  Moon,
  ArrowRight,
  ShieldCheck,
  Users,
  HelpCircle,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { useTheme } from '@/lib/theme-context';
import { useSchoolLookup } from './useSchoolLookup';

const REMEMBER_SCHOLAR_LS_KEY = 'aurora-annex-remember-scholar-v1';

interface StudentPortalLoginViewProps {
  initialSchoolCode?: string;
  initialAdmissionNo?: string;
}

const PILL_INPUT_CLASS =
  'w-full pl-10 pr-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)] transition-colors';

export const StudentPortalLoginView: React.FC<StudentPortalLoginViewProps> = ({
  initialSchoolCode = '',
  initialAdmissionNo = '',
}) => {
  const { signInWithStudentId } = useAuth();
  const { theme, setTheme } = useTheme();

  const [roleView, setRoleView] = useState<'student' | 'parent'>('student');
  const [schoolCode, setSchoolCode] = useState(initialSchoolCode.toUpperCase());
  const [admissionNo, setAdmissionNo] = useState(initialAdmissionNo.toUpperCase());
  const [portalPin, setPortalPin] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [rememberIds, setRememberIds] = useState(true);
  const [showForgotTip, setShowForgotTip] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const pinInputRef = useRef<HTMLInputElement>(null);
  const isAutoFilled = Boolean(initialSchoolCode && initialAdmissionNo);
  const schoolLookup = useSchoolLookup(schoolCode);

  // Hydrate remembered School Code & Student ID (NEVER stores PIN!)
  useEffect(() => {
    if (initialSchoolCode || initialAdmissionNo) return;
    try {
      const raw = localStorage.getItem(REMEMBER_SCHOLAR_LS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as { schoolCode?: string; admissionNo?: string };
        if (parsed.schoolCode) setSchoolCode(parsed.schoolCode.toUpperCase());
        if (parsed.admissionNo) setAdmissionNo(parsed.admissionNo.toUpperCase());
      }
    } catch {
      // ignore
    }
  }, [initialSchoolCode, initialAdmissionNo]);

  useEffect(() => {
    if (initialSchoolCode) setSchoolCode(initialSchoolCode.toUpperCase());
    if (initialAdmissionNo) setAdmissionNo(initialAdmissionNo.toUpperCase());
    if (initialSchoolCode && initialAdmissionNo) {
      window.setTimeout(() => pinInputRef.current?.focus(), 120);
    }
  }, [initialSchoolCode, initialAdmissionNo]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!schoolCode.trim() || !admissionNo.trim() || !portalPin.trim()) {
      setErrorMsg('Please enter your School Code, Student ID, and Portal Code / PIN.');
      return;
    }
    try {
      if (rememberIds) {
        localStorage.setItem(
          REMEMBER_SCHOLAR_LS_KEY,
          JSON.stringify({
            schoolCode: schoolCode.trim().toUpperCase(),
            admissionNo: admissionNo.trim().toUpperCase(),
          })
        );
      } else {
        localStorage.removeItem(REMEMBER_SCHOLAR_LS_KEY);
      }
    } catch {
      // ignore
    }
    setBusy(true);
    const res = await signInWithStudentId(schoolCode.trim(), admissionNo.trim(), portalPin.trim());
    setBusy(false);
    if (!res.ok && res.error) {
      setErrorMsg(res.error);
    }
  };

  return (
    <div className="min-h-screen w-full relative flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto">
      {/* Top-Right Compact iOS Theme Switcher Pill */}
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

      {/* Main Centered Futuristic iOS Glass Card */}
      <div className="w-full max-w-md relative z-10 animate-fade-in">
        <div className="glass-panel rounded-[34px] p-6 sm:p-7 space-y-5 relative overflow-hidden">
          {/* Top Neon Specular Edge */}
          <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-sky-400 via-emerald-400 to-amber-400 pointer-events-none" />

          {/* Aurora Brand Crest Pod */}
          <div className="text-center space-y-3">
            <div className="inline-flex items-center justify-center px-6 py-2.5 rounded-[22px] bg-[#041B22] border border-cyan-400/30 shadow-[0_14px_32px_-8px_rgba(4,27,34,0.45)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/logos/aurora_pathshala_brand.png"
                alt="Aurora Pathshala"
                className="h-14 sm:h-16 w-auto object-contain filter drop-shadow-[0_4px_14px_rgba(245,158,11,0.35)]"
              />
            </div>

            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-400/35">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Aurora Annex • Student &amp; Parent</span>
              </div>
              <p className="text-[11.5px] text-[var(--text-muted)]">
                Access your Attendance, Results, Fee Receipts &amp; Digital Smart ID
              </p>
            </div>
          </div>

          {/* Student vs Parent iOS Segmented Pill (NO Admin / Staff / Google) */}
          <div className="flex items-center p-1 rounded-full bg-slate-200/75 dark:bg-white/[0.05] border border-[var(--border-subtle)] text-xs font-bold">
            <button
              type="button"
              onClick={() => setRoleView('student')}
              className={`flex-1 py-2 rounded-full flex items-center justify-center gap-1.5 border transition-all ${
                roleView === 'student'
                  ? 'bg-white dark:bg-sky-500/20 text-sky-700 dark:text-sky-300 border-sky-400/50 shadow-sm'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              <GraduationCap className="w-3.5 h-3.5" />
              <span>Student</span>
            </button>
            <button
              type="button"
              onClick={() => setRoleView('parent')}
              className={`flex-1 py-2 rounded-full flex items-center justify-center gap-1.5 border transition-all ${
                roleView === 'parent'
                  ? 'bg-white dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-400/50 shadow-sm'
                  : 'border-transparent text-[var(--text-muted)]'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Parent / Guardian</span>
            </button>
          </div>

          {/* Auto-Fill Confirmation Strip (when opened from Welcome Email link) */}
          {isAutoFilled && !errorMsg && (
            <div className="p-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-300 dark:border-emerald-400/35 text-emerald-700 dark:text-emerald-200 text-[11px] font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>
                School Code &amp; Student ID auto-filled from your email — enter your Portal Code / PIN to continue.
              </span>
            </div>
          )}

          {/* Error Alert */}
          {errorMsg && (
            <div className="p-3 rounded-2xl bg-rose-50 dark:bg-rose-500/15 border border-rose-300 dark:border-rose-400/35 text-rose-700 dark:text-rose-200 text-xs font-medium flex items-start gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Dedicated 3-Field Scholar Credential Form */}
          <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
            <div className="space-y-1">
              <label className="block text-[10.5px] font-bold text-[var(--text-muted)] pl-3">
                School Code
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="organization"
                  value={schoolCode}
                  onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                  placeholder="e.g. 237652"
                  className={`${PILL_INPUT_CLASS} font-mono font-bold uppercase`}
                />
              </div>
              {schoolLookup.status === 'found' && (
                <p className="px-3 pt-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-300 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" />
                  <span>
                    {schoolLookup.name}
                    {schoolLookup.board ? ` • ${schoolLookup.board}` : ''}
                  </span>
                </p>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-[10.5px] font-bold text-[var(--text-muted)] pl-3">
                Student ID (Admission No)
              </label>
              <div className="relative">
                <GraduationCap className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  autoComplete="username"
                  value={admissionNo}
                  onChange={(e) => setAdmissionNo(e.target.value.toUpperCase())}
                  placeholder="e.g. ADM005"
                  className={`${PILL_INPUT_CLASS} font-mono font-bold uppercase`}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[10.5px] font-bold text-[var(--text-muted)] pl-3">
                Portal Code / PIN
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  ref={pinInputRef}
                  type={showPin ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  value={portalPin}
                  onChange={(e) => setPortalPin(e.target.value)}
                  placeholder="e.g. AP-365009"
                  className={`${PILL_INPUT_CLASS} pr-10 font-mono font-bold`}
                />
                <button
                  type="button"
                  onClick={() => setShowPin((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  aria-label="Toggle PIN visibility"
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember School Code & Student ID + Forgot PIN Help */}
            <div className="flex items-center justify-between gap-2 px-1 text-[11px]">
              <label className="inline-flex items-center gap-1.5 text-[var(--text-muted)] cursor-pointer select-none font-medium">
                <input
                  type="checkbox"
                  checked={rememberIds}
                  onChange={(e) => setRememberIds(e.target.checked)}
                  className="rounded border-[var(--border-strong)] accent-sky-500"
                />
                <span>Remember School &amp; ID</span>
              </label>
              <button
                type="button"
                onClick={() => setShowForgotTip((p) => !p)}
                className="inline-flex items-center gap-1 font-bold text-[var(--primary)] hover:underline"
              >
                <HelpCircle className="w-3 h-3" />
                <span>Forgot PIN?</span>
              </button>
            </div>

            {showForgotTip && (
              <div className="p-3 rounded-2xl bg-sky-50 dark:bg-sky-500/[0.1] border border-sky-200 dark:border-sky-400/30 text-[11px] text-sky-800 dark:text-sky-200">
                Please contact your school office — they can instantly generate &amp; email a fresh
                Portal Code / PIN for your Student ID.
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 rounded-full text-xs font-black bg-gradient-to-r from-sky-500 via-teal-500 to-emerald-500 hover:brightness-110 text-white shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:opacity-60 mt-1"
            >
              <span>
                {busy
                  ? 'Entering Aurora Annex...'
                  : roleView === 'parent'
                  ? 'Enter Aurora Annex (Parent)'
                  : 'Enter Aurora Annex'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* Privacy & Security Footer */}
          <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center justify-center gap-1.5 text-[10.5px] text-[var(--text-muted)]">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />
            <span>Private Student Sandbox • Zero Cross-Student Access</span>
          </div>
        </div>
      </div>
    </div>
  );
};
