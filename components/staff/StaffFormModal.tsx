'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  UserPlus,
  Sparkles,
  ShieldCheck,
  KeyRound,
  Mail,
  RefreshCw,
  Copy,
  Check,
  MessageCircle,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { StaffMember, UserRole } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { STAFF_DEPARTMENTS, PayrollMode } from './staff-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { useAuth } from '@/lib/auth-context';
import { useAcademic } from '@/lib/academic-context';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { uploadSchoolMedia } from '@/lib/supabase/media-storage';
import { getRoleAccessSummary, getRoleBadgeLabel } from '@/lib/rbac';

interface StaffFormModalProps {
  isOpen: boolean;
  editingStaff: StaffMember | null;
  prefillMember?: { name: string; email: string; role: UserRole } | null;
  suggestedEmpId: string;
  onClose: () => void;
  onSave: (staff: StaffMember) => void;
}

interface StaffInviteResult {
  inviteSaved: boolean;
  accountCreated: boolean;
  accountNote: string;
  emailSent: boolean;
  emailMode: 'resend' | 'manual_fallback' | 'skipped';
  emailNote: string;
  credentials: {
    schoolCode: string;
    staffName: string;
    designation: string;
    department: string;
    employeeId: string;
    staffEmail: string;
    staffRole: UserRole;
    roleLabel: string;
    roleSummary: string;
    tempPassword: string;
    portalUrl: string;
  };
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=256&q=80';

const STAFF_ROLE_OPTIONS = [
  'Teaching Faculty',
  'Class Teacher',
  'Department Head',
  'Vice Principal',
  'Academic Coordinator',
  'Accountant / Finance Officer',
  'Front Desk / Receptionist',
  'Office Administrator',
  'Librarian',
  'Lab Assistant',
  'IT / System Coordinator',
  'Transport Manager',
  'Security / Campus Support',
];
const CUSTOM_ROLE_OPT = '__custom_staff_role__';

const SUPPORTED_PORTAL_ROLES = new Set<UserRole>([
  'teacher',
  'accountant',
  'receptionist',
  'principal',
  'school_admin',
]);

function normalizePortalRole(role?: UserRole): UserRole {
  if (role && SUPPORTED_PORTAL_ROLES.has(role)) return role;
  return 'teacher';
}

function suggestPortalRoleFromStaffRole(label: string): UserRole {
  const lower = label.toLowerCase();
  if (lower.includes('account') || lower.includes('finance')) return 'accountant';
  if (lower.includes('front') || lower.includes('reception') || lower.includes('office')) {
    return 'receptionist';
  }
  if (lower.includes('principal')) return 'principal';
  if (lower.includes('admin')) return 'school_admin';
  return 'teacher';
}

function generateStaffTempPassword(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `STF-${suffix}`;
}

function suggestRoleFromDepartment(dept: string): UserRole {
  const lower = dept.toLowerCase();
  if (lower.includes('account') || lower.includes('finance')) return 'accountant';
  if (lower.includes('front') || lower.includes('reception') || lower.includes('office')) {
    return 'receptionist';
  }
  if (lower.includes('admin') || lower.includes('management')) return 'school_admin';
  return 'teacher';
}

function formatBdWhatsAppPhone(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('880')) return digits;
  if (digits.startsWith('0')) return `88${digits}`;
  return digits;
}

export const StaffFormModal: React.FC<StaffFormModalProps> = ({
  isOpen,
  editingStaff,
  prefillMember,
  suggestedEmpId,
  onClose,
  onSave,
}) => {
  const { activeSchool, isDemoMode } = useAuth();
  const { schoolSettings } = useAcademic();

  const photoInputRef = useRef<HTMLInputElement>(null);
  const [mediumOptions, setMediumOptions] = useState<string[]>([
    'Bangla Medium',
    'English Version',
    'English Medium',
  ]);

  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState(suggestedEmpId);
  const [designation, setDesignation] = useState('');
  const [staffRoleTitle, setStaffRoleTitle] = useState('Teaching Faculty');
  const [customStaffRoleTitle, setCustomStaffRoleTitle] = useState('');
  const [department, setDepartment] = useState('Science & Math');
  const [medium, setMedium] = useState('Bangla Medium');
  const [shift, setShift] = useState<'Morning' | 'Day'>('Morning');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'Active' | 'On Leave' | 'Resigned'>('Active');

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [qualification, setQualification] = useState('');
  const [nidNo, setNidNo] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [address, setAddress] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PayrollMode>('Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [basicSalary, setBasicSalary] = useState('35000');
  const [allowances, setAllowances] = useState('5000');
  const [deductions, setDeductions] = useState('1500');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);

  // Instant Cloud Staff Access & Role Provisioning
  const [inviteToCloud, setInviteToCloud] = useState(true);
  const [staffRole, setStaffRole] = useState<UserRole>('teacher');
  const [roleManuallyChosen, setRoleManuallyChosen] = useState(false);
  const [createInstantAccount, setCreateInstantAccount] = useState(true);
  const [tempPassword, setTempPassword] = useState(() => generateStaffTempPassword());
  const [sendInviteEmail, setSendInviteEmail] = useState(true);

  const [isProvisioning, setIsProvisioning] = useState(false);
  const [inviteResult, setInviteResult] = useState<StaffInviteResult | null>(null);
  const [copiedPass, setCopiedPass] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const cfg = loadAdminConfig();
    if (cfg.mediums.length > 0) {
      setMediumOptions(cfg.mediums);
    }

    if (editingStaff) {
      setName(editingStaff.name);
      setEmployeeId(editingStaff.employeeId);
      setDesignation(editingStaff.designation);
      const savedRoleLabel = editingStaff.staffRole || 'Teaching Faculty';
      if (STAFF_ROLE_OPTIONS.includes(savedRoleLabel)) {
        setStaffRoleTitle(savedRoleLabel);
        setCustomStaffRoleTitle('');
      } else {
        setStaffRoleTitle(CUSTOM_ROLE_OPT);
        setCustomStaffRoleTitle(savedRoleLabel);
      }
      setDepartment(editingStaff.department);
      setMedium(editingStaff.medium || cfg.mediums[0] || 'Bangla Medium');
      setShift(editingStaff.shift || 'Morning');
      setJoiningDate(editingStaff.joiningDate);
      setStatus(editingStaff.status);
      setPhone(editingStaff.phone);
      setEmail(editingStaff.email);
      setQualification(editingStaff.qualification || '');
      setNidNo(editingStaff.nidNo || '');
      setBloodGroup(editingStaff.bloodGroup || 'O+');
      setAddress(editingStaff.address || '');
      setPaymentMethod(editingStaff.paymentMethod || 'Bank');
      setAccountNumber(editingStaff.accountNumber || '');
      setBasicSalary(String(editingStaff.basicSalary));
      setAllowances(String(editingStaff.allowances));
      setDeductions(String(editingStaff.deductions));
      setAvatarUrl(editingStaff.avatarUrl || '');
      setInviteToCloud(false);
      setStaffRole(
        normalizePortalRole(
          editingStaff.portalRole || suggestRoleFromDepartment(editingStaff.department)
        )
      );
      setRoleManuallyChosen(Boolean(editingStaff.portalRole));
    } else if (prefillMember) {
      const normRole = normalizePortalRole(prefillMember.role);
      const defaultTitle =
        normRole === 'accountant'
          ? 'Accountant / Finance Officer'
          : normRole === 'receptionist'
            ? 'Front Desk / Receptionist'
            : normRole === 'principal' || normRole === 'school_admin'
              ? 'Office Administrator'
              : 'Teaching Faculty';
      setName(prefillMember.name || '');
      setEmployeeId(suggestedEmpId);
      setDesignation(
        normRole === 'accountant'
          ? 'Accounts Officer'
          : normRole === 'receptionist'
            ? 'Front Desk Officer'
            : normRole === 'principal'
              ? 'Principal'
              : normRole === 'school_admin'
                ? 'School Administrator'
                : 'Assistant Teacher'
      );
      setStaffRoleTitle(defaultTitle);
      setCustomStaffRoleTitle('');
      setDepartment(
        normRole === 'accountant'
          ? 'Accounts'
          : normRole === 'receptionist' || normRole === 'principal' || normRole === 'school_admin'
            ? 'Administration'
            : 'Science & Math'
      );
      setMedium(cfg.mediums[0] || 'Bangla Medium');
      setShift('Morning');
      setJoiningDate(new Date().toISOString().slice(0, 10));
      setStatus('Active');
      setPhone('');
      setEmail(prefillMember.email || '');
      setQualification('');
      setNidNo('');
      setBloodGroup('O+');
      setAddress('');
      setPaymentMethod('Bank');
      setAccountNumber('');
      setBasicSalary('22000');
      setAllowances('3000');
      setDeductions('1000');
      setAvatarUrl('');
      setInviteToCloud(false);
      setStaffRole(normRole);
      setRoleManuallyChosen(true);
    } else {
      setName('');
      setEmployeeId(suggestedEmpId);
      setDesignation('');
      setStaffRoleTitle('Teaching Faculty');
      setCustomStaffRoleTitle('');
      setDepartment('Science & Math');
      setMedium(cfg.mediums[0] || 'Bangla Medium');
      setShift('Morning');
      setJoiningDate(new Date().toISOString().slice(0, 10));
      setStatus('Active');
      setPhone('');
      setEmail('');
      setQualification('');
      setNidNo('');
      setBloodGroup('O+');
      setAddress('');
      setPaymentMethod('Bank');
      setAccountNumber('');
      setBasicSalary('35000');
      setAllowances('5000');
      setDeductions('1500');
      setAvatarUrl('');
      setInviteToCloud(true);
      setStaffRole('teacher');
      setRoleManuallyChosen(false);
    }
    setCreateInstantAccount(true);
    setTempPassword(generateStaffTempPassword());
    setSendInviteEmail(true);
    setInviteResult(null);
    setIsProvisioning(false);
    setCopiedPass(false);
    setError(null);
  }, [isOpen, editingStaff, prefillMember, suggestedEmpId]);

  if (!isOpen) return null;

  const basicNum = Math.max(0, parseInt(basicSalary, 10) || 0);
  const allowNum = Math.max(0, parseInt(allowances, 10) || 0);
  const deductNum = Math.max(0, parseInt(deductions, 10) || 0);
  const netNum = Math.max(0, basicNum + allowNum - deductNum);

  const handleStaffRoleTitleChange = (val: string) => {
    setStaffRoleTitle(val);
    if (!roleManuallyChosen && val !== CUSTOM_ROLE_OPT) {
      setStaffRole(suggestPortalRoleFromStaffRole(val));
    }
  };

  const handleDepartmentChange = (nextDept: string) => {
    setDepartment(nextDept);
    if (!roleManuallyChosen) {
      setStaffRole(suggestRoleFromDepartment(nextDept));
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    setPhotoUploading(true);
    setError(null);
    try {
      const uploaded = await uploadSchoolMedia(file, {
        schoolId: !isDemoMode ? activeSchool?.schoolId || null : null,
        folder: 'avatars',
        maxDim: 360,
      });
      setAvatarUrl(uploaded.url);
    } catch {
      setError('Could not process profile photo.');
    } finally {
      setPhotoUploading(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!name.trim() || !designation.trim()) {
      setError('Please enter staff full name and designation.');
      return;
    }

    const cleanEmail = email.trim().toLowerCase();
    if (inviteToCloud) {
      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setError('Enter a valid staff Email Address to enable Instant Cloud Access & Invite.');
        return;
      }
      if (createInstantAccount && tempPassword.trim().length < 6) {
        setError('Temporary password must be at least 6 characters.');
        return;
      }
    }

    const resolvedStaffRole = (
      staffRoleTitle === CUSTOM_ROLE_OPT ? customStaffRoleTitle : staffRoleTitle
    ).trim();

    const payload: StaffMember = {
      id: editingStaff?.id || `stf-${Date.now()}`,
      employeeId: employeeId.trim() || suggestedEmpId,
      name: name.trim(),
      designation: designation.trim(),
      staffRole: resolvedStaffRole || 'Teaching Faculty',
      portalRole: staffRole,
      department,
      medium,
      shift,
      joiningDate,
      status,
      phone: phone.trim() || '01700000000',
      email: cleanEmail || 'staff@aurorapathshala.edu.bd',
      qualification: qualification.trim() || undefined,
      nidNo: nidNo.trim() || undefined,
      bloodGroup: bloodGroup || undefined,
      address: address.trim() || undefined,
      paymentMethod,
      accountNumber: accountNumber.trim() || undefined,
      basicSalary: basicNum,
      allowances: allowNum,
      deductions: deductNum,
      netSalary: netNum,
      avatarUrl: avatarUrl || editingStaff?.avatarUrl || DEFAULT_AVATAR,
      leaves: editingStaff?.leaves || {
        casualTotal: 10,
        casualUsed: 0,
        sickTotal: 14,
        sickUsed: 0,
        annualTotal: 15,
        annualUsed: 0,
      },
    };

    // Always persist the staff record immediately
    onSave(payload);

    if (!inviteToCloud) {
      onClose();
      return;
    }

    // Trigger Staff Cloud Provisioning & Branded Invite Email
    setIsProvisioning(true);
    try {
      const supabase = getSupabaseBrowserClient();
      let accessToken = '';
      if (supabase) {
        const { data: sessionData } = await supabase.auth.getSession();
        accessToken = sessionData.session?.access_token || '';
      }

      const schoolName =
        schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala Campus';
      const schoolCode = activeSchool?.schoolCode || 'DVPS';
      const portalUrl =
        typeof window !== 'undefined'
          ? window.location.origin
          : 'https://aurora-pathshala.vercel.app';

      const res = await fetch('/api/staff/invite', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify({
          schoolId: activeSchool?.schoolId || '',
          schoolCode,
          schoolName,
          staffName: payload.name,
          designation: payload.designation,
          department: payload.department,
          employeeId: payload.employeeId,
          staffEmail: cleanEmail,
          staffRole,
          createInstantAccount,
          tempPassword: tempPassword.trim(),
          sendEmail: sendInviteEmail,
          portalUrl,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data?.ok) {
        setError(data?.error || 'Staff saved, but Cloud Invite could not complete.');
        setIsProvisioning(false);
        return;
      }

      setInviteResult({
        inviteSaved: Boolean(data.inviteSaved),
        accountCreated: Boolean(data.accountCreated),
        accountNote: data.accountNote || '',
        emailSent: Boolean(data.emailSent),
        emailMode: data.emailMode || 'skipped',
        emailNote: data.emailNote || '',
        credentials: data.credentials,
      });
    } catch {
      setError('Staff saved locally, but could not reach Cloud Invite service.');
    } finally {
      setIsProvisioning(false);
    }
  };

  const buildShareText = (res: StaffInviteResult) => {
    const c = res.credentials;
    const schoolTitle =
      schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';
    const lines = [
      `🏫 ${schoolTitle} — Staff Cloud Access Pass`,
      ``,
      `👤 Name: ${c.staffName} (${c.designation})`,
      `🛡️ Role: ${c.roleLabel}`,
      `🔑 School Code: ${c.schoolCode}`,
      `📧 Login Email: ${c.staffEmail}`,
      ...(c.tempPassword ? [`🔒 Temp Password: ${c.tempPassword}`] : []),
      `🌐 Workspace Link: ${c.portalUrl}`,
      ``,
      `Sign in with Google (${c.staffEmail}) for instant auto-approval${
        c.tempPassword ? ' or use your Email & Temp Password above.' : '.'
      }`,
    ];
    return lines.join('\n');
  };

  const handleCopyPass = async () => {
    if (!inviteResult) return;
    try {
      await navigator.clipboard.writeText(buildShareText(inviteResult));
      setCopiedPass(true);
      setTimeout(() => setCopiedPass(false), 2200);
    } catch {
      // ignore clipboard error
    }
  };

  const handleOpenMailto = () => {
    if (!inviteResult) return;
    const c = inviteResult.credentials;
    const schoolTitle =
      schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';
    const subject = encodeURIComponent(
      `${schoolTitle} — Staff Cloud Access Pass (${c.roleLabel})`
    );
    const body = encodeURIComponent(buildShareText(inviteResult));
    window.open(`mailto:${encodeURIComponent(c.staffEmail)}?subject=${subject}&body=${body}`, '_blank');
  };

  const handleOpenWhatsApp = () => {
    if (!inviteResult) return;
    const text = encodeURIComponent(buildShareText(inviteResult));
    const waPhone = formatBdWhatsAppPhone(phone);
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${text}`
      : `https://wa.me/?text=${text}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-8 space-y-6 border border-[var(--border-strong)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              {inviteResult ? (
                <ShieldCheck className="w-5 h-5" />
              ) : editingStaff ? (
                <Sparkles className="w-5 h-5" />
              ) : (
                <UserPlus className="w-5 h-5" />
              )}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
                {inviteResult
                  ? 'Staff Cloud Access Pass Ready'
                  : editingStaff
                  ? 'Edit Staff Profile & Payroll'
                  : 'Add New Faculty / Staff Member'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                {inviteResult
                  ? 'Staff record saved & RBAC cloud workspace credentials provisioned'
                  : 'Complete institutional record, payout details & cloud role access'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* POST-SAVE STAFF CLOUD ACCESS PASS SCREEN */}
        {inviteResult ? (
          <div className="space-y-5 text-xs">
            {/* Status Badges */}
            <div className="flex flex-wrap items-center gap-2">
              {inviteResult.inviteSaved && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Google Auto-Approve Ready
                </span>
              )}
              {inviteResult.accountCreated && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 font-bold text-[11px]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Cloud Account Active
                </span>
              )}
              {inviteResult.emailSent ? (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 font-bold text-[11px]">
                  <Mail className="w-3.5 h-3.5" />
                  Access Pass Emailed
                </span>
              ) : (
                inviteResult.emailNote && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/30 text-amber-400 font-bold text-[11px]">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Ready for 1-Click Share
                  </span>
                )
              )}
            </div>

            {/* Staff Credential Card */}
            <div className="rounded-3xl border border-emerald-500/30 bg-[var(--bg-card)] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <p className="text-base font-black text-[var(--text-main)]">
                    {inviteResult.credentials.staffName}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] font-semibold">
                    {inviteResult.credentials.designation} • {inviteResult.credentials.department} •{' '}
                    <span className="font-mono text-cyan-400">
                      {inviteResult.credentials.employeeId}
                    </span>
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 font-black text-[11px] uppercase tracking-wider">
                  {inviteResult.credentials.roleLabel}
                </span>
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                <strong className="text-[var(--text-main)]">RBAC Access Scope:</strong>{' '}
                {inviteResult.credentials.roleSummary}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    School Code
                  </p>
                  <p className="text-sm font-black font-mono text-sky-400 mt-0.5">
                    {inviteResult.credentials.schoolCode}
                  </p>
                </div>

                <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Login Email
                  </p>
                  <p className="text-xs font-bold font-mono text-[var(--text-main)] mt-1 break-all">
                    {inviteResult.credentials.staffEmail}
                  </p>
                </div>

                {inviteResult.credentials.tempPassword && (
                  <div className="p-3 rounded-2xl border border-amber-500/30 bg-amber-500/5">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-amber-400">
                      Temporary Password
                    </p>
                    <p className="text-sm font-black font-mono text-amber-400 mt-0.5">
                      {inviteResult.credentials.tempPassword}
                    </p>
                  </div>
                )}

                <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Workspace Link
                  </p>
                  <p className="text-[11px] font-mono font-semibold text-cyan-400 mt-1 truncate">
                    {inviteResult.credentials.portalUrl}
                  </p>
                </div>
              </div>

              {(inviteResult.accountNote || inviteResult.emailNote) && (
                <div className="space-y-1 text-[11px] text-[var(--text-muted)] pt-1">
                  {inviteResult.accountNote && <p>• {inviteResult.accountNote}</p>}
                  {inviteResult.emailNote && <p>• {inviteResult.emailNote}</p>}
                </div>
              )}
            </div>

            {/* Instant Share Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleCopyPass}
                  className="px-4 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/50 text-[var(--text-main)] font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  {copiedPass ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-sky-400" />
                      <span>Copy Details</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleOpenMailto}
                  className="px-4 py-2 rounded-full border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/20 text-sky-400 font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email Staff</span>
                </button>

                <button
                  type="button"
                  onClick={handleOpenWhatsApp}
                  className="px-4 py-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Send via WhatsApp</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold shadow-lg transition-all"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* STAFF CREATION / EDIT FORM */
          <form onSubmit={handleSubmit} className="space-y-6 text-xs">
            {/* Photo + Core Identity */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-emerald-400/40 bg-black/10 flex-shrink-0 flex items-center justify-center">
                  {avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={avatarUrl} alt="Staff Avatar" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-base font-black text-emerald-400">
                      {name.trim().slice(0, 2).toUpperCase() || 'ST'}
                    </span>
                  )}
                </div>
                <div>
                  <p className="font-bold text-[var(--text-main)]">Profile Photo</p>
                  <p className="text-[10.5px] text-[var(--text-muted)]">
                    Cloud CDN • Used on Directory &amp; Staff ID Card
                  </p>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={photoUploading}
                    onClick={() => photoInputRef.current?.click()}
                    className="mt-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white font-bold text-[10.5px] inline-flex items-center gap-1 transition-all disabled:opacity-60"
                  >
                    {photoUploading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>
                      {photoUploading
                        ? 'Uploading...'
                        : avatarUrl
                        ? 'Change Photo'
                        : 'Upload Photo'}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex-1 w-full sm:w-auto sm:text-right">
                <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                  Monthly Net Salary Preview
                </span>
                <p className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                  ৳{netNum.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Section 1: Institutional Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Full Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Md. Rafiqul Islam"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Employee ID</label>
                <input
                  type="text"
                  value={employeeId}
                  onChange={(e) => setEmployeeId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-cyan-400 font-mono font-bold focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Designation</label>
                <input
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g. Senior Physics Lecturer"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Staff Role</label>
                <GlassSelect
                  value={staffRoleTitle}
                  onChange={handleStaffRoleTitleChange}
                  options={[
                    ...STAFF_ROLE_OPTIONS.map((r) => ({ value: r, label: r })),
                    { value: CUSTOM_ROLE_OPT, label: '+ Type Custom Role...' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Staff role"
                />
                {staffRoleTitle === CUSTOM_ROLE_OPT && (
                  <input
                    type="text"
                    value={customStaffRoleTitle}
                    onChange={(e) => setCustomStaffRoleTitle(e.target.value)}
                    placeholder="e.g. Hostel Warden, Sports Coach..."
                    className="w-full px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  />
                )}
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Department</label>
                <GlassSelect
                  value={department}
                  onChange={handleDepartmentChange}
                  options={STAFF_DEPARTMENTS}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Department"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Curriculum Medium</label>
                <GlassSelect
                  value={medium}
                  onChange={setMedium}
                  options={mediumOptions}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Curriculum medium"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Shift</label>
                <GlassSelect
                  value={shift}
                  onChange={(val) => setShift(val as 'Morning' | 'Day')}
                  options={[
                    { value: 'Morning', label: 'Morning Shift' },
                    { value: 'Day', label: 'Day Shift' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Shift"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Status</label>
                <GlassSelect
                  value={status}
                  onChange={(val) => setStatus(val as 'Active' | 'On Leave' | 'Resigned')}
                  options={['Active', 'On Leave', 'Resigned']}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Staff status"
                />
              </div>
            </div>

            {/* Section 2: Personal & Contact Details */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Phone / WhatsApp</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="017XXXXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">
                  Email Address {inviteToCloud && <span className="text-emerald-400">*</span>}
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="teacher@gmail.com"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Joining Date</label>
                <GlassDatePicker
                  value={joiningDate}
                  onChange={setJoiningDate}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold"
                  ariaLabel="Joining date"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">
                  Academic Qualification
                </label>
                <input
                  type="text"
                  value={qualification}
                  onChange={(e) => setQualification(e.target.value)}
                  placeholder="e.g. M.Sc. in Physics (Dhaka University)"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Blood Group</label>
                <GlassSelect
                  value={bloodGroup}
                  onChange={setBloodGroup}
                  options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-rose-400 font-bold"
                  ariaLabel="Blood group"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">NID Number</label>
                <input
                  type="text"
                  value={nidNo}
                  onChange={(e) => setNidNo(e.target.value)}
                  placeholder="National ID No."
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">
                  Residential Address
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="House, Road, Area, City"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
                />
              </div>
            </div>

            {/* Section 3: Salary & Payout Account */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Payout Method</label>
                <GlassSelect
                  value={paymentMethod}
                  onChange={(val) => setPaymentMethod(val as PayrollMode)}
                  options={[
                    { value: 'Bank', label: 'Bank Transfer' },
                    { value: 'bKash', label: 'bKash' },
                    { value: 'Nagad', label: 'Nagad' },
                    { value: 'Cash', label: 'Cash Counter' },
                  ]}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Payout method"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">
                  Bank Account / MFS Wallet No.
                </label>
                <input
                  type="text"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  placeholder="e.g. DBBL 110.151.0048219 or 017XX-XXXXXX"
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-[var(--text-main)]">Basic Salary (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={basicSalary}
                  onChange={(e) => setBasicSalary(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-emerald-400">Allowances (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={allowances}
                  onChange={(e) => setAllowances(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-emerald-500/30 bg-[var(--bg-card)] text-emerald-400 font-mono font-bold focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block font-bold text-rose-400">PF / Deductions (৳)</label>
                <input
                  type="number"
                  min={0}
                  value={deductions}
                  onChange={(e) => setDeductions(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] text-rose-400 font-mono font-bold focus:outline-none"
                />
              </div>
            </div>

            {/* Section 4: Instant Cloud Staff Access & RBAC Role Invite */}
            <div className="rounded-3xl border border-emerald-500/25 bg-emerald-500/[0.04] p-4 sm:p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400 flex-shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="font-black text-[var(--text-main)] text-xs">
                      Instant Cloud Staff Access &amp; RBAC Invite
                    </p>
                    <p className="text-[10.5px] text-[var(--text-muted)]">
                      Auto-approves Google login &amp; sends branded Staff Access Pass email
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={inviteToCloud}
                  onClick={() => setInviteToCloud((prev) => !prev)}
                  className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
                    inviteToCloud ? 'bg-emerald-500' : 'bg-slate-500/35'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      inviteToCloud ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {!inviteToCloud && editingStaff && (
                <div className="space-y-2.5 pt-2 border-t border-emerald-500/15">
                  <div className="space-y-1.5">
                    <label className="block font-bold text-[var(--text-main)]">
                      Portal Role (Syncs Live Cloud Login Permissions)
                    </label>
                    <GlassSelect
                      value={staffRole}
                      onChange={(val) => {
                        setStaffRole(val as UserRole);
                        setRoleManuallyChosen(true);
                      }}
                      options={[
                        { value: 'teacher', label: 'Teacher — Academics, Attendance & Exams' },
                        { value: 'accountant', label: 'Accountant — Fees, Finance & Payroll' },
                        {
                          value: 'receptionist',
                          label: 'Front Desk — Admissions & Fee Counter',
                        },
                        { value: 'principal', label: 'Principal — Full Institutional Control' },
                        {
                          value: 'school_admin',
                          label: 'School Admin — Full Institutional Control',
                        },
                      ]}
                      className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                      ariaLabel="Edit portal role"
                    />
                  </div>
                  <p className="text-[10.5px] text-[var(--text-muted)]">
                    <strong className="text-emerald-400">{getRoleBadgeLabel(staffRole)}:</strong>{' '}
                    {getRoleAccessSummary(staffRole)}
                  </p>
                </div>
              )}

              {inviteToCloud && (
                <div className="space-y-3.5 pt-2 border-t border-emerald-500/15">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block font-bold text-[var(--text-main)]">
                        Portal Role (RBAC Permissions)
                      </label>
                      <GlassSelect
                        value={staffRole}
                        onChange={(val) => {
                          setStaffRole(val as UserRole);
                          setRoleManuallyChosen(true);
                        }}
                        options={[
                          { value: 'teacher', label: 'Teacher — Academics, Attendance & Exams' },
                          { value: 'accountant', label: 'Accountant — Fees, Finance & Payroll' },
                          {
                            value: 'receptionist',
                            label: 'Front Desk — Admissions & Fee Counter',
                          },
                          { value: 'principal', label: 'Principal — Full Institutional Control' },
                          {
                            value: 'school_admin',
                            label: 'School Admin — Full Institutional Control',
                          },
                        ]}
                        className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                        ariaLabel="Portal role"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block font-bold text-[var(--text-main)] flex items-center gap-1.5">
                        <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                        <span>Temporary Login Password</span>
                      </label>
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          disabled={!createInstantAccount}
                          value={tempPassword}
                          onChange={(e) => setTempPassword(e.target.value)}
                          placeholder="Min 6 chars"
                          className="flex-1 px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-amber-400 font-mono font-bold focus:outline-none disabled:opacity-45"
                        />
                        <button
                          type="button"
                          disabled={!createInstantAccount}
                          onClick={() => setTempPassword(generateStaffTempPassword())}
                          title="Generate new temporary password"
                          className="w-10 h-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-muted)] hover:text-emerald-400 transition-colors disabled:opacity-45"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Live Role Permission Scope Preview */}
                  <div className="px-3.5 py-2 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[var(--text-muted)]">
                      <strong className="text-emerald-400">{getRoleBadgeLabel(staffRole)}:</strong>{' '}
                      {getRoleAccessSummary(staffRole)}
                    </span>
                  </div>

                  {/* Provisioning Options */}
                  <div className="flex flex-wrap items-center gap-4 text-[11px] font-semibold text-[var(--text-main)]">
                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={createInstantAccount}
                        onChange={(e) => setCreateInstantAccount(e.target.checked)}
                        className="accent-emerald-500 w-3.5 h-3.5 rounded"
                      />
                      <span>Create instant Email + Password login now</span>
                    </label>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendInviteEmail}
                        onChange={(e) => setSendInviteEmail(e.target.checked)}
                        className="accent-emerald-500 w-3.5 h-3.5 rounded"
                      />
                      <span>Auto-send Staff Access Pass email</span>
                    </label>
                  </div>

                  {!email.trim() && (
                    <p className="text-[11px] font-semibold text-amber-400">
                      Tip: Fill in the staff member&apos;s Email Address in Section 2 above to
                      activate instant Google auto-approval &amp; email delivery.
                    </p>
                  )}
                </div>
              )}
            </div>

            {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
              <button
                type="button"
                disabled={isProvisioning}
                onClick={onClose}
                className="px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isProvisioning}
                className="px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold shadow-lg transition-all inline-flex items-center gap-2 disabled:opacity-65"
              >
                {isProvisioning && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>
                  {isProvisioning
                    ? 'Provisioning Cloud Access...'
                    : inviteToCloud
                    ? editingStaff
                      ? 'Update & Send Access Pass'
                      : 'Save & Send Cloud Access'
                    : editingStaff
                    ? 'Update Staff Profile'
                    : 'Save Staff Member'}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
