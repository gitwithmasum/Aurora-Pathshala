'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Receipt,
  IdCard,
  Search,
  Loader2,
  Sun,
  Sparkles,
  Waves,
  ArrowRight,
  Droplets,
  Calendar,
  Building2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { useTheme } from '@/lib/theme-context';

type VerifyType = 'receipt' | 'student';

interface VerifySchool {
  name: string;
  schoolCode: string;
  eiin: string;
  board: string;
  logoUrl: string;
  currentSession: string;
}

interface VerifyReceiptData {
  receiptNo: string;
  date: string;
  feeType: string;
  month: string;
  amount: number;
  paid: number;
  mode: string;
  referenceNo: string;
  paymentStatus: string;
  collectedBy: string;
  studentName: string;
  admissionNo: string;
  studentClass: string;
  section: string;
  roll: string;
}

interface VerifyReversalData {
  receiptNo: string;
  studentName: string;
  amount: number;
  reason: string;
  authorizedBy: string;
  reversedAt: string;
}

interface VerifyStudentData {
  name: string;
  admissionNo: string;
  studentClass: string;
  section: string;
  roll: string;
  shift: string;
  medium: string;
  bloodGroup: string;
  academicSession: string;
  status: string;
  photoUrl: string;
}

interface VerifyResponse {
  ok: boolean;
  type: VerifyType;
  status: 'verified' | 'reversed' | 'inactive' | 'not_found';
  verifiedAt: string;
  message: string;
  school?: VerifySchool;
  receipt?: VerifyReceiptData;
  reversal?: VerifyReversalData;
  student?: VerifyStudentData;
  error?: string;
}

function VerifyPortalContent() {
  const searchParams = useSearchParams();
  const { theme, setTheme } = useTheme();

  const initialType: VerifyType =
    searchParams.get('type')?.toLowerCase() === 'student' ? 'student' : 'receipt';
  const initialCode = (searchParams.get('code') || '').trim().toUpperCase();
  const initialRef = (searchParams.get('ref') || '').trim();

  const [verifyType, setVerifyType] = useState<VerifyType>(initialType);
  const [schoolCode, setSchoolCode] = useState(initialCode);
  const [reference, setReference] = useState(initialRef);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<VerifyResponse | null>(null);

  const runVerification = useCallback(
    async (t: VerifyType, codeVal: string, refVal: string) => {
      const cleanCode = codeVal.trim().toUpperCase();
      const cleanRef = refVal.trim();
      if (!cleanCode || !cleanRef) {
        setError('Please enter both School Code and Receipt No. / Student ID.');
        return;
      }

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/verify?type=${encodeURIComponent(t)}&code=${encodeURIComponent(
            cleanCode
          )}&ref=${encodeURIComponent(cleanRef)}`,
          { cache: 'no-store' }
        );
        const data = (await res.json()) as VerifyResponse;
        if (!res.ok || !data.ok) {
          setError(data.error || 'Could not verify record right now.');
          setResult(null);
        } else {
          setResult(data);
        }
      } catch {
        setError('Network error — please check your internet connection and try again.');
        setResult(null);
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Auto-run verification immediately when opened via QR code link
  useEffect(() => {
    if (initialCode && initialRef) {
      runVerification(initialType, initialCode, initialRef);
    }
  }, [initialType, initialCode, initialRef, runVerification]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(verifyType, schoolCode, reference);
  };

  return (
    <div className="min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col">
      {/* Top Navigation Bar */}
      <header className="w-full border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logos/aurora_pathshala_brand.png"
              alt="Aurora Pathshala"
              className="h-8 sm:h-9 w-auto object-contain"
            />
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-500 dark:text-emerald-300 text-[10px] font-black uppercase tracking-wider">
              <ShieldCheck className="w-3 h-3" />
              Public Verify
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {/* 3-Theme Switcher Pill */}
            <div className="flex items-center p-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              <button
                type="button"
                onClick={() => setTheme('white')}
                title="White Theme"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  theme === 'white'
                    ? 'bg-[var(--primary)] text-white shadow'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('aurora')}
                title="Hybrid Aurora Theme"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  theme === 'aurora'
                    ? 'bg-[var(--primary)] text-white shadow'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setTheme('ocean')}
                title="Ocean Blue Theme"
                className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
                  theme === 'ocean'
                    ? 'bg-[var(--primary)] text-white shadow'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                <Waves className="w-3.5 h-3.5" />
              </button>
            </div>

            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-sky-400/50 text-[var(--text-main)] inline-flex items-center gap-1 transition-all"
            >
              <span>Portal</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
        {/* Hero Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/10 border border-sky-400/30 text-sky-500 dark:text-sky-300 text-[10.5px] font-black uppercase tracking-widest">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Cloud Authenticity Check</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--text-main)]">
            Verify Receipt or Student Smart ID
          </h1>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Instant anti-forgery check directly against the school&apos;s live cloud ledger. Scan any
            QR code or enter credentials below.
          </p>
        </div>

        {/* Search / Scanner Form Card */}
        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-[28px] p-5 sm:p-6 border border-[var(--border-subtle)] space-y-4 shadow-lg"
        >
          {/* Mode Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-full bg-[var(--bg-canvas)] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setVerifyType('receipt');
                setResult(null);
                setError(null);
              }}
              className={`py-2 px-3 rounded-full text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                verifyType === 'receipt'
                  ? 'bg-[var(--primary)] text-white shadow'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Fee Receipt</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setVerifyType('student');
                setResult(null);
                setError(null);
              }}
              className={`py-2 px-3 rounded-full text-xs font-black inline-flex items-center justify-center gap-1.5 transition-all ${
                verifyType === 'student'
                  ? 'bg-[var(--primary)] text-white shadow'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <IdCard className="w-3.5 h-3.5" />
              <span>Student Smart ID</span>
            </button>
          </div>

          {/* Inputs */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs">
            <div className="sm:col-span-4 space-y-1">
              <label className="block font-bold text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                School Code
              </label>
              <input
                type="text"
                value={schoolCode}
                onChange={(e) => setSchoolCode(e.target.value.toUpperCase())}
                placeholder="e.g. DVPS"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-main)] font-mono font-bold uppercase focus:outline-none focus:ring-1 focus:ring-sky-400"
              />
            </div>

            <div className="sm:col-span-8 space-y-1">
              <label className="block font-bold text-[var(--text-muted)] uppercase text-[10px] tracking-wider">
                {verifyType === 'receipt' ? 'Receipt Number' : 'Student Admission ID'}
              </label>
              <input
                type="text"
                value={reference}
                onChange={(e) => setReference(e.target.value)}
                placeholder={
                  verifyType === 'receipt' ? 'e.g. RCP-2026-00412' : 'e.g. ADM-2026-001'
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-main)] font-mono font-bold focus:outline-none focus:ring-1 focus:ring-sky-400"
              />
            </div>
          </div>

          {error && (
            <p className="text-xs font-bold text-rose-500 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-black shadow-lg transition-all inline-flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying on Cloud Ledger...</span>
              </>
            ) : (
              <>
                <Search className="w-4 h-4" />
                <span>
                  {verifyType === 'receipt' ? 'Verify Official Receipt' : 'Verify Student Smart ID'}
                </span>
              </>
            )}
          </button>
        </form>

        {/* VERIFICATION RESULT CARD */}
        {result && (
          <div
            className={`rounded-[30px] overflow-hidden border shadow-xl animate-fade-in ${
              result.status === 'verified'
                ? 'border-emerald-500/45 bg-[var(--bg-card)]'
                : result.status === 'inactive'
                ? 'border-amber-500/45 bg-[var(--bg-card)]'
                : 'border-rose-500/45 bg-[var(--bg-card)]'
            }`}
          >
            {/* Status Banner */}
            <div
              className={`px-5 py-4 flex items-center justify-between gap-3 ${
                result.status === 'verified'
                  ? 'bg-emerald-500/15 border-b border-emerald-500/25'
                  : result.status === 'inactive'
                  ? 'bg-amber-500/15 border-b border-amber-500/25'
                  : 'bg-rose-500/15 border-b border-rose-500/25'
              }`}
            >
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${
                    result.status === 'verified'
                      ? 'bg-emerald-500 text-white'
                      : result.status === 'inactive'
                      ? 'bg-amber-500 text-white'
                      : 'bg-rose-500 text-white'
                  }`}
                >
                  {result.status === 'verified' ? (
                    <ShieldCheck className="w-5 h-5" />
                  ) : result.status === 'inactive' || result.status === 'reversed' ? (
                    <ShieldAlert className="w-5 h-5" />
                  ) : (
                    <ShieldX className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <p
                    className={`text-sm font-black uppercase tracking-wide ${
                      result.status === 'verified'
                        ? 'text-emerald-600 dark:text-emerald-300'
                        : result.status === 'inactive'
                        ? 'text-amber-600 dark:text-amber-300'
                        : 'text-rose-600 dark:text-rose-300'
                    }`}
                  >
                    {result.status === 'verified'
                      ? 'Authentic • Verified on Cloud Ledger'
                      : result.status === 'reversed'
                      ? 'Voided • Receipt Reversed'
                      : result.status === 'inactive'
                      ? 'Inactive Student Record'
                      : 'Unverified • Record Not Found'}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">{result.message}</p>
                </div>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 sm:p-6 space-y-5 text-xs">
              {/* School Header Strip */}
              {result.school && (
                <div className="flex items-center gap-3 p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <div className="w-11 h-11 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {result.school.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={result.school.logoUrl}
                        alt={result.school.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <Building2 className="w-5 h-5 text-sky-400" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-black text-[var(--text-main)] truncate">
                      {result.school.name}
                    </p>
                    <p className="text-[11px] text-[var(--text-muted)] font-mono">
                      Code: {result.school.schoolCode} • EIIN: {result.school.eiin} •{' '}
                      {result.school.board}
                    </p>
                  </div>
                </div>
              )}

              {/* Verified Fee Receipt Details */}
              {result.status === 'verified' && result.receipt && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/25">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-300">
                        Verified Paid Amount
                      </p>
                      <p className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-300">
                        ৳{result.receipt.paid.toLocaleString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 font-black text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {result.receipt.paymentStatus} • {result.receipt.mode}
                      </span>
                      <p className="text-[11px] font-mono text-[var(--text-muted)] mt-1">
                        {result.receipt.receiptNo}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Student
                      </p>
                      <p className="text-sm font-black text-[var(--text-main)] mt-0.5">
                        {result.receipt.studentName}
                      </p>
                      {(result.receipt.admissionNo || result.receipt.studentClass) && (
                        <p className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                          {result.receipt.admissionNo ? `${result.receipt.admissionNo} • ` : ''}
                          {result.receipt.studentClass
                            ? `Class ${result.receipt.studentClass} (${result.receipt.section}) • Roll ${result.receipt.roll}`
                            : ''}
                        </p>
                      )}
                    </div>

                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Fee Particulars
                      </p>
                      <p className="text-sm font-black text-[var(--text-main)] mt-0.5">
                        {result.receipt.feeType}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                        {result.receipt.month || 'Official Fee Collection'} • Date:{' '}
                        {result.receipt.date}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Reference / Trx ID
                      </p>
                      <p className="text-xs font-mono font-bold text-sky-500 mt-1">
                        {result.receipt.referenceNo}
                      </p>
                    </div>

                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Authorized Collector
                      </p>
                      <p className="text-xs font-bold text-[var(--text-main)] mt-1">
                        {result.receipt.collectedBy}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Reversed Receipt Warning Details */}
              {result.status === 'reversed' && result.reversal && (
                <div className="p-4 rounded-2xl border border-rose-500/35 bg-rose-500/10 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-black text-rose-500 text-sm">
                      {result.reversal.receiptNo}
                    </span>
                    <span className="font-mono font-black text-rose-500 text-sm">
                      ৳{result.reversal.amount.toLocaleString()} (VOID)
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-main)]">
                    <strong>Student:</strong> {result.reversal.studentName}
                  </p>
                  <p className="text-xs text-[var(--text-main)]">
                    <strong>Reversal Reason:</strong> {result.reversal.reason}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Authorized by <strong>{result.reversal.authorizedBy}</strong>
                    {result.reversal.reversedAt ? ` • ${result.reversal.reversedAt}` : ''}
                  </p>
                </div>
              )}

              {/* Verified Student Smart ID Card Details */}
              {(result.status === 'verified' || result.status === 'inactive') && result.student && (
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                    <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-emerald-400/50 bg-slate-900 flex-shrink-0 flex items-center justify-center">
                      {result.student.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={result.student.photoUrl}
                          alt={result.student.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xl font-black text-emerald-400">
                          {result.student.name.slice(0, 2).toUpperCase()}
                        </span>
                      )}
                    </div>

                    <div className="flex-1 text-center sm:text-left space-y-1.5">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <h2 className="text-lg font-black text-[var(--text-main)]">
                          {result.student.name}
                        </h2>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                            result.status === 'verified'
                              ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                              : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                          }`}
                        >
                          {result.student.status}
                        </span>
                      </div>
                      <p className="text-xs font-mono font-bold text-sky-500">
                        ID: {result.student.admissionNo}
                      </p>
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-[11px] font-semibold text-[var(--text-muted)]">
                        <span>
                          Class {result.student.studentClass} ({result.student.section})
                        </span>
                        <span>•</span>
                        <span>Roll #{result.student.roll}</span>
                        <span>•</span>
                        <span>{result.student.shift} Shift</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Curriculum
                      </p>
                      <p className="text-xs font-bold text-[var(--text-main)] mt-0.5">
                        {result.student.medium}
                      </p>
                    </div>
                    <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Blood Group
                      </p>
                      <p className="text-xs font-black text-rose-500 mt-0.5 inline-flex items-center gap-1">
                        <Droplets className="w-3.5 h-3.5" />
                        {result.student.bloodGroup}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1 p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                      <p className="text-[10px] uppercase font-bold text-[var(--text-muted)]">
                        Academic Session
                      </p>
                      <p className="text-xs font-mono font-bold text-emerald-500 mt-0.5 inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {result.student.academicSession}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Verification Timestamp Footer */}
              <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[var(--text-muted)]">
                <span>Privacy protected — personal phone &amp; address hidden</span>
                <span className="font-mono">
                  Checked: {new Date(result.verifiedAt).toLocaleString()}
                </span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function VerifyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen w-full bg-[var(--bg-canvas)] flex items-center justify-center text-[var(--text-muted)] text-xs font-bold gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-sky-400" />
          <span>Loading Aurora Pathshala Verification Portal...</span>
        </div>
      }
    >
      <VerifyPortalContent />
    </Suspense>
  );
}
