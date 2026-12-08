'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ShieldAlert,
  Crown,
  UserPlus,
  RefreshCw,
  ArrowRightLeft,
  CheckCircle2,
  AlertCircle,
  UserMinus,
  Mail,
  Lock,
} from 'lucide-react';
import { UserRole } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { loadAdminConfig, saveAdminConfig } from '@/components/settings/admin-store';
import { flushPendingCloudSnapshots } from '@/lib/supabase/cloud-sync';

interface SchoolMemberRow {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  isCurrentUser: boolean;
}

const ADMIN_ROLES = new Set<UserRole>(['super_admin', 'school_admin', 'principal']);

const FIELD_CLS =
  'w-full px-4 py-2.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--primary)]';

export const AdminTransferPanel: React.FC<{
  schoolId: string;
  schoolName: string;
  currentAdminName: string;
}> = ({ schoolId, schoolName, currentAdminName }) => {
  const { isDemoMode, refreshMemberships } = useAuth();

  const [members, setMembers] = useState<SchoolMemberRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Handover form state
  const [handoverMode, setHandoverMode] = useState<'transfer' | 'promote'>('transfer');
  const [targetSource, setTargetSource] = useState<'existing' | 'new_email'>('existing');
  const [selectedMembershipId, setSelectedMembershipId] = useState<string>('');
  const [targetName, setTargetName] = useState('');
  const [targetEmail, setTargetEmail] = useState('');
  const [tempPassword, setTempPassword] = useState('');
  const [targetAdminRole, setTargetAdminRole] = useState<'principal' | 'school_admin'>('principal');
  const [selfNewRole, setSelfNewRole] = useState<'teacher' | 'accountant' | 'keep_admin'>('teacher');
  const [confirmWord, setConfirmWord] = useState('');

  const getToken = async (): Promise<string> => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return '';
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || '';
  };

  const loadMembers = useCallback(async () => {
    if (isDemoMode || !schoolId || schoolId.startsWith('demo-')) {
      setMembers([
        {
          membershipId: 'demo-admin',
          userId: 'demo-u-0',
          fullName: currentAdminName || 'School Principal',
          email: 'principal@demo.edu',
          role: 'principal',
          isCurrentUser: true,
        },
        {
          membershipId: 'demo-t-1',
          userId: 'demo-u-1',
          fullName: 'Farhana Yasmin',
          email: 'farhana.teacher@gmail.com',
          role: 'teacher',
          isCurrentUser: false,
        },
        {
          membershipId: 'demo-t-2',
          userId: 'demo-u-2',
          fullName: 'Mushfik Rahman',
          email: 'mushfik.math@gmail.com',
          role: 'teacher',
          isCurrentUser: false,
        },
      ]);
      return;
    }

    setLoading(true);
    try {
      const token = await getToken();
      if (!token) return;
      const res = await fetch(
        `/api/schools/transfer-admin?schoolId=${encodeURIComponent(schoolId)}`,
        {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        }
      );
      const data = (await res.json()) as {
        ok?: boolean;
        members?: SchoolMemberRow[];
        error?: string;
      };
      if (res.ok && data.ok && Array.isArray(data.members)) {
        setMembers(data.members);
      }
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, schoolId, currentAdminName]);

  useEffect(() => {
    void loadMembers();
  }, [loadMembers]);

  const currentAdmins = useMemo(
    () => members.filter((m) => ADMIN_ROLES.has(m.role)),
    [members]
  );

  const promotableStaff = useMemo(
    () => members.filter((m) => !m.isCurrentUser && !ADMIN_ROLES.has(m.role)),
    [members]
  );

  useEffect(() => {
    if (promotableStaff.length > 0 && !selectedMembershipId) {
      setSelectedMembershipId(promotableStaff[0].membershipId);
    } else if (promotableStaff.length === 0 && targetSource === 'existing') {
      setTargetSource('new_email');
    }
  }, [promotableStaff, selectedMembershipId, targetSource]);

  const needsTransferConfirm = handoverMode === 'transfer' && selfNewRole !== 'keep_admin';

  const appendAudit = (action: string, detail: string) => {
    const cfg = loadAdminConfig();
    saveAdminConfig({
      ...cfg,
      auditLogs: [
        {
          id: `aud-${Date.now()}`,
          timestamp: new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          actor: currentAdminName || 'Principal',
          role: 'Admin',
          category: 'Security' as const,
          severity: 'warning' as const,
          action,
          detail,
        },
        ...(cfg.auditLogs || []),
      ].slice(0, 80),
    });
    void flushPendingCloudSnapshots();
  };

  const handleSubmitHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);

    if (needsTransferConfirm && confirmWord.trim().toUpperCase() !== 'TRANSFER') {
      setFeedback({
        type: 'error',
        text: 'Type TRANSFER in the confirmation box to hand over your Admin role.',
      });
      return;
    }

    if (targetSource === 'existing' && !selectedMembershipId) {
      setFeedback({ type: 'error', text: 'Select a staff member or switch to New Email Address.' });
      return;
    }

    if (targetSource === 'new_email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail.trim())) {
      setFeedback({ type: 'error', text: 'Please enter a valid email address for the new Admin.' });
      return;
    }

    if (isDemoMode || !schoolId || schoolId.startsWith('demo-')) {
      const label =
        targetSource === 'existing'
          ? promotableStaff.find((m) => m.membershipId === selectedMembershipId)?.fullName ||
            'Staff Member'
          : targetName.trim() || targetEmail.trim();
      setMembers((prev) =>
        prev.map((m) => {
          if (targetSource === 'existing' && m.membershipId === selectedMembershipId) {
            return { ...m, role: targetAdminRole };
          }
          if (needsTransferConfirm && m.isCurrentUser) {
            return { ...m, role: selfNewRole as UserRole };
          }
          return m;
        })
      );
      appendAudit(
        handoverMode === 'transfer' ? 'Admin Handover (Demo)' : 'Co-Admin Added (Demo)',
        `Assigned ${label} as ${targetAdminRole} for ${schoolName}`
      );
      setFeedback({
        type: 'success',
        text: `Demo Mode: ${label} updated to ${
          targetAdminRole === 'principal' ? 'Principal' : 'School Admin'
        }. Sign in to a live cloud school for permanent handover.`,
      });
      setConfirmWord('');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      if (!token) {
        setFeedback({ type: 'error', text: 'Session expired. Please sign in again.' });
        return;
      }

      const res = await fetch('/api/schools/transfer-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          schoolId,
          action: handoverMode,
          targetMembershipId: targetSource === 'existing' ? selectedMembershipId : undefined,
          targetEmail: targetSource === 'new_email' ? targetEmail.trim() : undefined,
          targetName: targetSource === 'new_email' ? targetName.trim() : undefined,
          tempPassword: targetSource === 'new_email' ? tempPassword.trim() : undefined,
          targetAdminRole,
          selfNewRole: handoverMode === 'transfer' ? selfNewRole : 'keep_admin',
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
        steppedDownRole?: UserRole | null;
      };

      if (!res.ok || !data.ok) {
        setFeedback({ type: 'error', text: data.error || 'Could not update school administrator.' });
        return;
      }

      appendAudit(
        handoverMode === 'transfer' ? 'School Admin Changed' : 'Co-Admin Promoted',
        data.message || `Admin role updated for ${schoolName}`
      );
      setFeedback({ type: 'success', text: data.message || 'School Admin updated successfully!' });
      setTargetName('');
      setTargetEmail('');
      setTempPassword('');
      setConfirmWord('');

      await loadMembers();
      await refreshMemberships();
    } catch {
      setFeedback({ type: 'error', text: 'Network error while updating administrator.' });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoteOtherAdmin = async (member: SchoolMemberRow) => {
    setFeedback(null);
    if (currentAdmins.length <= 1) {
      setFeedback({ type: 'error', text: 'A school must always keep at least one active Admin.' });
      return;
    }

    if (isDemoMode || !schoolId || schoolId.startsWith('demo-')) {
      setMembers((prev) =>
        prev.map((m) => (m.membershipId === member.membershipId ? { ...m, role: 'teacher' } : m))
      );
      setFeedback({ type: 'success', text: `Demo Mode: ${member.fullName} changed to Teacher.` });
      return;
    }

    setSubmitting(true);
    try {
      const token = await getToken();
      const res = await fetch('/api/schools/transfer-admin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          schoolId,
          action: 'demote',
          targetMembershipId: member.membershipId,
          selfNewRole: 'teacher',
        }),
      });
      const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok || !data.ok) {
        setFeedback({ type: 'error', text: data.error || 'Could not revoke admin access.' });
        return;
      }
      appendAudit('Admin Access Revoked', `${member.fullName} (${member.email}) changed to Teacher`);
      setFeedback({ type: 'success', text: data.message || 'Admin access revoked.' });
      await loadMembers();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5 border border-amber-400/35">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-500/20 to-rose-500/15 border border-amber-400/40 text-amber-500 flex items-center justify-center flex-shrink-0">
            <Crown className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-black text-[var(--text-main)]">
                Change School Admin &amp; Ownership Handover
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[9.5px] font-black uppercase bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-400/35">
                Admin-Only Control
              </span>
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Transfer Principal/Admin control to another person or assign a Co-Admin — strictly locked to active Admins
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadMembers()}
          className="p-2 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--primary)] transition-colors"
          title="Refresh school members"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Active School Administrators */}
      <div className="space-y-2">
        <p className="text-[10.5px] font-black uppercase tracking-wider text-[var(--text-muted)]">
          Current School Administrators ({currentAdmins.length})
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 text-xs">
          {currentAdmins.map((adm) => (
            <div
              key={adm.membershipId}
              className="p-3.5 rounded-2xl bg-black/[0.025] dark:bg-white/[0.04] border border-emerald-400/30 flex items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="font-black text-[var(--text-main)] truncate flex items-center gap-1.5">
                  <span>{adm.fullName}</span>
                  {adm.isCurrentUser && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                      You
                    </span>
                  )}
                </p>
                <p className="text-[10.5px] font-mono text-[var(--text-muted)] truncate">
                  {adm.email || 'Active Account'} •{' '}
                  {adm.role === 'principal'
                    ? 'Principal'
                    : adm.role === 'super_admin'
                    ? 'Super Admin'
                    : 'School Admin'}
                </p>
              </div>
              {!adm.isCurrentUser && currentAdmins.length > 1 && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleDemoteOtherAdmin(adm)}
                  className="px-2.5 py-1.5 rounded-full text-[10.5px] font-bold bg-rose-500/12 text-rose-600 dark:text-rose-300 border border-rose-400/35 hover:bg-rose-600 hover:text-white flex items-center gap-1 flex-shrink-0 transition-colors"
                >
                  <UserMinus className="w-3 h-3" />
                  <span>Revoke</span>
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
            feedback.type === 'success'
              ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/12 border-rose-400/35 text-rose-600 dark:text-rose-300'
          }`}
        >
          {feedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setHandoverMode('transfer')}
          className={`px-4 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all ${
            handoverMode === 'transfer'
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border-transparent shadow-md'
              : 'glass-pill text-[var(--text-main)]'
          }`}
        >
          <ArrowRightLeft className="w-3.5 h-3.5" />
          <span>Transfer / Change Admin</span>
        </button>
        <button
          type="button"
          onClick={() => setHandoverMode('promote')}
          className={`px-4 py-2 rounded-full text-xs font-bold border flex items-center gap-1.5 transition-all ${
            handoverMode === 'promote'
              ? 'bg-gradient-to-r from-[var(--primary)] to-teal-500 text-white border-transparent shadow-md'
              : 'glass-pill text-[var(--text-main)]'
          }`}
        >
          <UserPlus className="w-3.5 h-3.5" />
          <span>Add Co-Admin / Vice Principal</span>
        </button>
      </div>

      {/* Handover Form */}
      <form
        onSubmit={(e) => void handleSubmitHandover(e)}
        className="p-4 rounded-2xl bg-black/[0.025] dark:bg-white/[0.03] border border-[var(--border-subtle)] space-y-3.5 text-xs"
      >
        {/* Existing Member vs New Email Toggle */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={promotableStaff.length === 0}
            onClick={() => setTargetSource('existing')}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all disabled:opacity-45 ${
              targetSource === 'existing'
                ? 'bg-[var(--primary)] text-white border-transparent'
                : 'glass-pill text-[var(--text-main)]'
            }`}
          >
            Existing Staff Member ({promotableStaff.length})
          </button>
          <button
            type="button"
            onClick={() => setTargetSource('new_email')}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
              targetSource === 'new_email'
                ? 'bg-[var(--primary)] text-white border-transparent'
                : 'glass-pill text-[var(--text-main)]'
            }`}
          >
            New Admin by Email
          </button>
        </div>

        {targetSource === 'existing' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                Select Staff Member to Become Admin
              </label>
              <GlassSelect
                value={selectedMembershipId}
                onChange={setSelectedMembershipId}
                options={promotableStaff.map((m) => ({
                  value: m.membershipId,
                  label: `${m.fullName} (${m.email || m.role})`,
                }))}
                className={FIELD_CLS}
                placeholder="Choose member..."
                ariaLabel="Select staff member to promote to admin"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                New Admin Role
              </label>
              <GlassSelect
                value={targetAdminRole}
                onChange={(v) => setTargetAdminRole(v as 'principal' | 'school_admin')}
                options={[
                  { value: 'principal', label: 'Principal / Head of Institution' },
                  { value: 'school_admin', label: 'School Admin' },
                ]}
                className={FIELD_CLS}
                ariaLabel="Select new admin role"
              />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <input
              type="text"
              required
              value={targetName}
              onChange={(e) => setTargetName(e.target.value)}
              placeholder="New Admin Full Name"
              className={FIELD_CLS}
            />
            <div className="relative">
              <Mail className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="email"
                required
                value={targetEmail}
                onChange={(e) => setTargetEmail(e.target.value)}
                placeholder="new.admin@gmail.com"
                className={`${FIELD_CLS} pl-9`}
              />
            </div>
            <div className="relative">
              <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="password"
                value={tempPassword}
                onChange={(e) => setTempPassword(e.target.value)}
                placeholder="Temp Password (optional 6+)"
                className={`${FIELD_CLS} pl-9`}
              />
            </div>
            <GlassSelect
              value={targetAdminRole}
              onChange={(v) => setTargetAdminRole(v as 'principal' | 'school_admin')}
              options={[
                { value: 'principal', label: 'Principal' },
                { value: 'school_admin', label: 'School Admin' },
              ]}
              className={FIELD_CLS}
              ariaLabel="Select new admin role"
            />
          </div>
        )}

        {/* What happens to current Admin's own role during Transfer */}
        {handoverMode === 'transfer' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-[var(--text-muted)] pl-2">
                Your Role After Admin Handover
              </label>
              <GlassSelect
                value={selfNewRole}
                onChange={(v) => setSelfNewRole(v as 'teacher' | 'accountant' | 'keep_admin')}
                options={[
                  { value: 'teacher', label: 'Step Down to Faculty Teacher' },
                  { value: 'accountant', label: 'Step Down to Accountant' },
                  { value: 'keep_admin', label: 'Keep Me as Co-Admin (Dual Admin)' },
                ]}
                className={FIELD_CLS}
                ariaLabel="Your role after admin handover"
              />
            </div>

            {needsTransferConfirm && (
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-rose-500 pl-2 flex items-center gap-1">
                  <ShieldAlert className="w-3 h-3" />
                  <span>Type TRANSFER to confirm stepping down</span>
                </label>
                <input
                  type="text"
                  value={confirmWord}
                  onChange={(e) => setConfirmWord(e.target.value)}
                  placeholder="Type TRANSFER"
                  className="w-full px-4 py-2.5 rounded-full border border-rose-400/50 bg-rose-500/[0.06] text-[var(--text-main)] text-xs font-mono font-black focus:outline-none focus:ring-1 focus:ring-rose-500"
                />
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-[10.5px] text-[var(--text-muted)]">
            Server-verified RBAC protection: non-admin users receive HTTP 403 and can never access this handover.
          </p>
          <button
            type="submit"
            disabled={submitting || (needsTransferConfirm && confirmWord.trim().toUpperCase() !== 'TRANSFER')}
            className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-600 hover:brightness-110 text-white text-xs font-black shadow-md flex items-center gap-1.5 disabled:opacity-45 transition-all"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>
              {submitting
                ? 'Updating Admin...'
                : handoverMode === 'transfer'
                ? 'Confirm Admin Handover'
                : 'Grant Admin Access'}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
};
