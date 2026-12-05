'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ShieldCheck,
  Loader2,
  KeyRound,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { AuroraBackground } from '@/components/layout/AuroraBackground';

function getPasswordStrength(pw: string): { label: string; score: number; barClass: string } {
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

export default function AuthCallbackPage() {
  const router = useRouter();
  const [statusText, setStatusText] = useState('Completing secure cloud sign-in...');
  const [needsManualSignIn, setNeedsManualSignIn] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(
    null
  );

  useEffect(() => {
    let active = true;

    const finalize = async () => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        router.replace('/');
        return;
      }

      const params = new URLSearchParams(window.location.search);
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
      const code = params.get('code');
      const tokenHash = params.get('token_hash');
      const otpType = params.get('type') || hashParams.get('type') || '';
      const isRecovery = otpType === 'recovery';

      // Wait briefly for Supabase's built-in detectSessionInUrl auto-exchange to finish first
      await new Promise((resolve) => setTimeout(resolve, 250));
      if (!active) return;

      const { data: existing } = await supabase.auth.getSession();
      if (existing.session) {
        if (isRecovery) {
          setRecoveryMode(true);
        } else {
          router.replace('/');
        }
        return;
      }

      // Support direct token_hash links (works cleanly across different browsers/devices)
      if (tokenHash && (otpType === 'signup' || otpType === 'recovery' || otpType === 'email')) {
        const { error: otpErr } = await supabase.auth.verifyOtp({
          token_hash: tokenHash,
          type: otpType as 'signup' | 'recovery' | 'email',
        });
        if (!active) return;
        if (!otpErr) {
          if (isRecovery) {
            setRecoveryMode(true);
          } else {
            router.replace('/');
          }
          return;
        }
      }

      // Exchange PKCE code only if auto-detect has not already established a session
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (!active) return;
        if (error) {
          // Check once more in case an overlapping exchange succeeded cleanly
          const { data: recheck } = await supabase.auth.getSession();
          if (recheck.session) {
            if (isRecovery) {
              setRecoveryMode(true);
            } else {
              router.replace('/');
            }
            return;
          }

          if (error.message.toLowerCase().includes('code verifier')) {
            setNeedsManualSignIn(true);
            setStatusText(
              'Link opened in a different browser or tab. Your email verification is ready — please sign in with your email and password.'
            );
            return;
          }

          setStatusText(`Sign-in note: ${error.message}. Redirecting...`);
          setTimeout(() => router.replace('/'), 2400);
          return;
        }
      }

      if (isRecovery) {
        setRecoveryMode(true);
        return;
      }

      router.replace('/');
    };

    void finalize();
    return () => {
      active = false;
    };
  }, [router]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (newPassword.length < 6) {
      setFeedback({ type: 'error', text: 'Password must be at least 6 characters long.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setFeedback({ type: 'error', text: 'Passwords do not match. Please re-enter.' });
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setSaving(true);
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setSaving(false);

    if (error) {
      setFeedback({ type: 'error', text: error.message });
      return;
    }

    setFeedback({
      type: 'success',
      text: 'Password updated! Launching your Aurora Pathshala workspace...',
    });
    setTimeout(() => router.replace('/'), 1300);
  };

  const strength = getPasswordStrength(newPassword);

  if (recoveryMode) {
    return (
      <div className="min-h-screen relative flex items-center justify-center p-4 overflow-x-clip">
        <AuroraBackground />
        <div className="relative z-10 glass-panel rounded-[32px] p-6 sm:p-7 max-w-md w-full space-y-5 animate-fade-in">
          <div className="text-center space-y-2">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-500 flex items-center justify-center mx-auto">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-base font-black text-[var(--text-main)]">
              Set Your New Cloud Password
            </h1>
            <p className="text-xs text-[var(--text-muted)]">
              Enter a strong password to regain access to your Aurora Pathshala account.
            </p>
          </div>

          {feedback && (
            <div
              className={`p-3 rounded-2xl border text-xs font-medium flex items-start gap-2 ${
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
              <span>{feedback.text}</span>
            </div>
          )}

          <form onSubmit={handleUpdatePassword} className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="relative">
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  minLength={6}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New Password (min 6 chars)"
                  className="w-full pl-4 pr-10 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  aria-label="Toggle password visibility"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {newPassword && (
                <div className="px-2 space-y-1">
                  <div className="h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${strength.barClass}`}
                      style={{ width: `${strength.score}%` }}
                    />
                  </div>
                  <p className="text-[10px] font-bold text-[var(--text-muted)]">
                    Strength: {strength.label}
                  </p>
                </div>
              )}
            </div>

            <input
              type={showPass ? 'text' : 'password'}
              required
              minLength={6}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Confirm New Password"
              className="w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all disabled:opacity-60"
            >
              {saving ? 'Updating Password...' : 'Save New Password'}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-x-clip">
      <AuroraBackground />
      <div className="relative z-10 glass-panel rounded-3xl p-8 max-w-sm w-full text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-500 flex items-center justify-center mx-auto">
          {needsManualSignIn ? (
            <CheckCircle2 className="w-6 h-6" />
          ) : (
            <ShieldCheck className="w-6 h-6" />
          )}
        </div>
        <h1 className="text-base font-black text-[var(--text-main)]">
          {needsManualSignIn ? 'Ready to Sign In' : 'Aurora Pathshala Cloud Auth'}
        </h1>
        <p className="text-xs text-[var(--text-muted)] flex items-center justify-center gap-2 leading-relaxed">
          {!needsManualSignIn && (
            <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)] flex-shrink-0" />
          )}
          <span>{statusText}</span>
        </p>
        {needsManualSignIn && (
          <button
            type="button"
            onClick={() => router.replace('/')}
            className="w-full py-2.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
          >
            Continue to Sign In →
          </button>
        )}
      </div>
    </div>
  );
}
