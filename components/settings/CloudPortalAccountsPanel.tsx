'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Edit3,
  KeyRound,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { StaffMember, UserRole } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { getRoleBadgeLabel, isFullAdminRole } from '@/lib/rbac';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  generateNextEmployeeId,
  loadStaffList,
  saveStaffList,
} from '@/components/staff/staff-store';
import { StaffFormModal } from '@/components/staff/StaffFormModal';

interface CloudPortalMember {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  status: string;
  joinedAt: string;
  isCurrentUser: boolean;
}

interface CloudStaffInvite {
  inviteId: string;
  email: string;
  fullName: string;
  role: UserRole;
  designation: string;
  department: string;
  status: string;
}

type DeleteTarget =
  | { kind: 'portal'; member: CloudPortalMember }
  | { kind: 'invite'; invite: CloudStaffInvite };

const PORTAL_ROLE_OPTIONS = [
  { value: 'teacher', label: 'Teacher' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'receptionist', label: 'Front Desk' },
  { value: 'principal', label: 'Principal' },
  { value: 'school_admin', label: 'School Admin' },
];

interface CloudPortalAccountsPanelProps {
  onAuditLog?: (action: string, detail: string, severity?: 'info' | 'success' | 'warning') => void;
}

export const CloudPortalAccountsPanel: React.FC<CloudPortalAccountsPanelProps> = ({
  onAuditLog,
}) => {
  const { schoolSettings, currentUser } = useAcademic();
  const { activeSchool, isDemoMode } = useAuth();
  const canManage = isFullAdminRole(currentUser.role);
  const isLiveCloudSchool = Boolean(
    !isDemoMode && activeSchool?.schoolId && !activeSchool.schoolId.startsWith('demo-')
  );

  const [staffMembers, setStaffMembers] = useState<StaffMember[]>([]);
  const [portalMembers, setPortalMembers] = useState<CloudPortalMember[]>([]);
  const [pendingInvites, setPendingInvites] = useState<CloudStaffInvite[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // StaffFormModal state so Admin can Edit or Add to Payroll directly from Admin Settings
  const [formOpen, setFormOpen] = useState(false);
  const [editingStaff, setEditingStaff] = useState<StaffMember | null>(null);
  const [prefillMember, setPrefillMember] = useState<{
    name: string;
    email: string;
    role: UserRole;
  } | null>(null);

  const showBanner = useCallback((type: 'success' | 'error', text: string) => {
    setBanner({ type, text });
    window.setTimeout(() => {
      setBanner((prev) => (prev?.text === text ? null : prev));
    }, 5500);
  }, []);

  const getBearerToken = useCallback(async (): Promise<string | null> => {
    const sb = getSupabaseBrowserClient();
    if (!sb) return null;
    const { data } = await sb.auth.getSession();
    return data.session?.access_token || null;
  }, []);

  const fetchPortalAccounts = useCallback(async () => {
    if (!canManage || !isLiveCloudSchool || !activeSchool?.schoolId) {
      setPortalMembers([]);
      setPendingInvites([]);
      return;
    }
    setLoading(true);
    try {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch(
        `/api/staff/manage?schoolId=${encodeURIComponent(activeSchool.schoolId)}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      const data = await res.json();
      if (res.ok && data?.ok) {
        setPortalMembers(Array.isArray(data.members) ? data.members : []);
        setPendingInvites(Array.isArray(data.invites) ? data.invites : []);
      }
    } catch {
      // Ignore transient network hiccup
    } finally {
      setLoading(false);
    }
  }, [canManage, isLiveCloudSchool, activeSchool?.schoolId, getBearerToken]);

  useEffect(() => {
    setStaffMembers(loadStaffList());
    return onCloudModuleSync('staff', () => setStaffMembers(loadStaffList()));
  }, []);

  useEffect(() => {
    void fetchPortalAccounts();
  }, [fetchPortalAccounts]);

  if (!canManage || !isLiveCloudSchool) {
    return null;
  }

  const handlePortalRoleChange = async (member: CloudPortalMember, nextRole: UserRole) => {
    if (!activeSchool?.schoolId || member.role === nextRole) return;
    setBusyId(member.membershipId);
    try {
      const token = await getBearerToken();
      if (!token) return;
      const res = await fetch('/api/staff/manage', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          schoolId: activeSchool.schoolId,
          membershipId: member.membershipId,
          role: nextRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        showBanner('error', data?.error || 'Could not update portal role.');
        return;
      }

      const updatedStaff = loadStaffList().map((s) =>
        (s.email || '').trim().toLowerCase() === member.email ? { ...s, portalRole: nextRole } : s
      );
      saveStaffList(updatedStaff);
      setStaffMembers(updatedStaff);

      const detail = `Changed ${member.fullName} (${member.email}) portal role to ${getRoleBadgeLabel(nextRole)}.`;
      onAuditLog?.('Portal Role Updated', detail, 'info');
      showBanner('success', detail);
      void fetchPortalAccounts();
    } catch {
      showBanner('error', 'Network error while updating portal role.');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !activeSchool?.schoolId) return;
    setIsDeleting(true);
    try {
      const token = await getBearerToken();
      if (!token) {
        showBanner('error', 'Admin session expired. Please sign in again.');
        setIsDeleting(false);
        return;
      }

      const payload =
        deleteTarget.kind === 'portal'
          ? {
              schoolId: activeSchool.schoolId,
              membershipId: deleteTarget.member.membershipId,
              email: deleteTarget.member.email,
            }
          : {
              schoolId: activeSchool.schoolId,
              inviteId: deleteTarget.invite.inviteId,
              email: deleteTarget.invite.email,
            };

      const res = await fetch('/api/staff/manage', {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        showBanner('error', data?.error || 'Could not revoke portal access.');
        setIsDeleting(false);
        return;
      }

      const targetEmail =
        deleteTarget.kind === 'portal' ? deleteTarget.member.email : deleteTarget.invite.email;
      const targetName =
        deleteTarget.kind === 'portal'
          ? deleteTarget.member.fullName
          : deleteTarget.invite.fullName;

      if (targetEmail) {
        const filtered = loadStaffList().filter(
          (s) => (s.email || '').trim().toLowerCase() !== targetEmail
        );
        saveStaffList(filtered);
        setStaffMembers(filtered);
      }

      const detail = `Permanently removed ${targetName} (${targetEmail}) & revoked Cloud Portal access.`;
      onAuditLog?.('Portal Account Revoked', detail, 'warning');
      setDeleteTarget(null);
      showBanner('success', detail);
      void fetchPortalAccounts();
    } catch (err) {
      showBanner('error', err instanceof Error ? err.message : 'Failed to revoke account.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveStaffFromModal = (staff: StaffMember) => {
    const currentList = loadStaffList();
    const exists = currentList.some((s) => s.id === staff.id);
    const nextList = exists
      ? currentList.map((s) => (s.id === staff.id ? staff : s))
      : [staff, ...currentList];
    saveStaffList(nextList);
    setStaffMembers(nextList);

    if (exists && activeSchool?.schoolId && staff.email && staff.portalRole) {
      void (async () => {
        const token = await getBearerToken();
        if (!token) return;
        await fetch('/api/staff/manage', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            schoolId: activeSchool.schoolId,
            email: staff.email,
            role: staff.portalRole,
            fullName: staff.name,
          }),
        });
        void fetchPortalAccounts();
      })();
    } else {
      window.setTimeout(() => void fetchPortalAccounts(), 500);
    }
    showBanner('success', `${staff.name} saved to Staff Directory & Payroll.`);
  };

  return (
    <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 animate-fade-in">
      {banner && (
        <div
          className={`rounded-2xl px-4 py-2.5 text-xs font-bold flex items-center justify-between gap-3 border ${
            banner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-500'
              : 'bg-rose-500/15 border-rose-400/40 text-rose-400'
          }`}
        >
          <span className="flex items-center gap-2">
            {banner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{banner.text}</span>
          </span>
          <button type="button" onClick={() => setBanner(null)} className="opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                Active Cloud Portal Accounts (Teachers &amp; Staff)
              </h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                {portalMembers.length} Active
              </span>
              {pendingInvites.length > 0 && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-500/15 text-amber-500 border border-amber-400/30">
                  {pendingInvites.length} Pending Invite
                </span>
              )}
            </div>
            <p className="text-[11px] text-[var(--text-muted)]">
              Manage, edit portal roles, or permanently remove any Teacher, Accountant, Front Desk, or Co-Admin login
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchPortalAccounts()}
          disabled={loading}
          className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-main)] hover:border-[var(--primary)] inline-flex items-center gap-1.5 self-start sm:self-center"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Sync List</span>
        </button>
      </div>

      {loading && portalMembers.length === 0 ? (
        <div className="py-8 text-center text-xs text-[var(--text-muted)] flex items-center justify-center gap-2">
          <Loader2 className="w-4 h-4 animate-spin text-[var(--primary)]" />
          <span>Loading cloud portal teachers &amp; staff...</span>
        </div>
      ) : portalMembers.length === 0 && pendingInvites.length === 0 ? (
        <div className="py-6 text-center text-xs text-[var(--text-muted)]">
          No cloud portal staff accounts found for this school yet.
        </div>
      ) : (
        <div className="space-y-2.5">
          {portalMembers.map((m) => {
            const matchedDir = staffMembers.find(
              (s) => (s.email || '').trim().toLowerCase() === m.email
            );
            const normalizedRole: UserRole = PORTAL_ROLE_OPTIONS.some((o) => o.value === m.role)
              ? m.role
              : 'teacher';
            const isBusy = busyId === m.membershipId;

            return (
              <div
                key={m.membershipId}
                className="p-3.5 sm:p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs sm:text-sm font-black text-[var(--text-main)] truncate">
                      {m.fullName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-sky-500/15 text-sky-500 border border-sky-400/30">
                      {getRoleBadgeLabel(m.role)}
                    </span>
                    {m.isCurrentUser && (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                        You (Active Admin)
                      </span>
                    )}
                    {matchedDir ? (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-violet-500/10 text-violet-400 border border-violet-400/25">
                        {matchedDir.employeeId}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[9.5px] font-bold bg-amber-500/10 text-amber-500 border border-amber-400/25">
                        Portal Only (Not in Payroll)
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                    {m.email} {m.joinedAt ? `• Joined ${m.joinedAt}` : ''}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-shrink-0">
                  {!m.isCurrentUser && (
                    <div className="w-36">
                      <GlassSelect
                        value={normalizedRole}
                        onChange={(val) => void handlePortalRoleChange(m, val as UserRole)}
                        options={PORTAL_ROLE_OPTIONS}
                        disabled={isBusy}
                        className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] text-[11px] font-bold text-[var(--text-main)]"
                        ariaLabel={`Change portal role for ${m.fullName}`}
                      />
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      if (matchedDir) {
                        setPrefillMember(null);
                        setEditingStaff(matchedDir);
                      } else {
                        setEditingStaff(null);
                        setPrefillMember({
                          name: m.fullName,
                          email: m.email,
                          role: m.role,
                        });
                      }
                      setFormOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-black/[0.03] dark:bg-white/[0.04] hover:border-sky-400/50 text-[11px] font-bold text-[var(--text-main)] hover:text-sky-400 inline-flex items-center gap-1 transition-all"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>{matchedDir ? 'Edit Profile' : 'Add to Payroll'}</span>
                  </button>

                  {!m.isCurrentUser && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget({ kind: 'portal', member: m })}
                      className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-all"
                      title="Revoke cloud portal login & delete staff"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}

          {pendingInvites.map((inv) => (
            <div
              key={inv.inviteId}
              className="p-3.5 rounded-2xl border border-amber-400/30 bg-amber-500/[0.05] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-black text-[var(--text-main)]">{inv.fullName}</span>
                  <span className="px-2 py-0.5 rounded-full text-[9.5px] font-black bg-amber-500/15 text-amber-500 border border-amber-400/30">
                    Pending Invite • {getRoleBadgeLabel(inv.role)}
                  </span>
                </div>
                <p className="text-[11px] font-mono text-[var(--text-muted)] truncate">
                  {inv.email}
                  {inv.designation ? ` • ${inv.designation}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget({ kind: 'invite', invite: inv })}
                className="px-3 py-1.5 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-500 hover:bg-rose-500 hover:text-white text-[11px] font-bold inline-flex items-center gap-1 self-start sm:self-center transition-all"
              >
                <Trash2 className="w-3 h-3" />
                <span>Revoke Invite</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* CONFIRM REVOKE / DELETE MODAL */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 animate-fade-in">
          <div className="glass-floating rounded-3xl w-full max-w-md p-6 border border-rose-400/35 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-400 flex items-center justify-center flex-shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">
                    Revoke Portal Login &amp; Delete?
                  </h3>
                  <p className="text-xs text-[var(--text-muted)]">
                    {deleteTarget.kind === 'portal'
                      ? `${deleteTarget.member.fullName} (${getRoleBadgeLabel(deleteTarget.member.role)})`
                      : `${deleteTarget.invite.fullName} (Pending Invite)`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => !isDeleting && setDeleteTarget(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:bg-black/10 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-400/25 text-xs text-[var(--text-main)] space-y-1.5">
              <p>
                This will immediately revoke Cloud Portal access for{' '}
                <strong>{schoolSettings.schoolName || activeSchool?.schoolName}</strong> and remove
                any matching record from Staff Directory &amp; Payroll.
              </p>
              <p className="font-mono text-[11px] text-rose-400">
                Account:{' '}
                {deleteTarget.kind === 'portal'
                  ? deleteTarget.member.email
                  : deleteTarget.invite.email}
              </p>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="px-5 py-2 rounded-full text-xs font-bold bg-rose-500 hover:bg-rose-600 text-white shadow-lg shadow-rose-500/25 inline-flex items-center gap-1.5 disabled:opacity-60"
              >
                {isDeleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>{isDeleting ? 'Revoking...' : 'Confirm Delete'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      <StaffFormModal
        isOpen={formOpen}
        editingStaff={editingStaff}
        prefillMember={prefillMember}
        suggestedEmpId={generateNextEmployeeId(staffMembers)}
        onClose={() => {
          setFormOpen(false);
          setEditingStaff(null);
          setPrefillMember(null);
        }}
        onSave={handleSaveStaffFromModal}
      />
    </div>
  );
};
