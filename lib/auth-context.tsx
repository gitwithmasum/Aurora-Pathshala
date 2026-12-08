'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { UserRole } from '@/types';
import {
  buildStudentAliasEmail,
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from '@/lib/supabase/client';
import {
  CloudModuleKey,
  clearSchoolModuleCache,
  flushPendingCloudSnapshots,
  notifyLocalModuleWrite,
  pullAllSchoolSnapshots,
  setActiveCloudSession,
  subscribeToSchoolRealtime,
} from '@/lib/supabase/cloud-sync';

export interface AuthUserInfo {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string;
}

export interface SchoolMembershipInfo {
  membershipId: string;
  schoolId: string;
  schoolCode: string;
  schoolName: string;
  role: UserRole;
  status: 'active' | 'pending' | 'suspended';
  linkedAdmissionNo?: string | null;
}

export interface PendingApprovalRequest {
  membershipId: string;
  userId: string;
  fullName: string;
  email: string;
  role: UserRole;
  linkedAdmissionNo?: string | null;
  requestedAt: string;
}

export type CloudSyncState = 'demo' | 'connecting' | 'synced' | 'syncing' | 'offline';

interface AuthContextType {
  isCloudConfigured: boolean;
  authReady: boolean;
  isDemoMode: boolean;
  showLoginScreen: boolean;
  user: AuthUserInfo | null;
  memberships: SchoolMembershipInfo[];
  activeSchool: SchoolMembershipInfo | null;
  pendingMemberships: SchoolMembershipInfo[];
  syncStatus: CloudSyncState;
  lastRemoteSyncAt: number;
  lastSyncedModule: CloudModuleKey | null;
  signInWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUpWithEmail: (
    fullName: string,
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string; needsVerify?: boolean }>;
  resendConfirmationEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  sendPasswordResetEmail: (email: string) => Promise<{ ok: boolean; error?: string }>;
  signInWithStudentId: (
    schoolCode: string,
    admissionNo: string,
    pin: string
  ) => Promise<{ ok: boolean; error?: string }>;
  createSchoolWorkspace: (params: {
    name: string;
    schoolCode: string;
    eiin?: string;
    board?: string;
    address?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  requestJoinSchool: (params: {
    schoolCode: string;
    requestedRole: UserRole;
    admissionNo?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  switchSchool: (schoolId: string) => void;
  syncActiveSchoolName: (schoolId: string, newName: string, persistToDb?: boolean) => void;
  refreshMemberships: () => Promise<void>;
  pushCloudModule: (moduleKey: CloudModuleKey, payload: unknown) => void;
  enterDemoWorkspace: (role?: UserRole) => void;
  openLoginPortal: () => void;
  updateAccountProfile: (updates: {
    fullName?: string;
    avatarUrl?: string;
    phone?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
  changeAccountPassword: (newPassword: string) => Promise<{ ok: boolean; error?: string }>;
  signOutAllDevices: () => Promise<void>;
  fetchPendingSchoolRequests: (schoolId: string) => Promise<PendingApprovalRequest[]>;
  resolveSchoolMembership: (
    membershipId: string,
    action: 'approve' | 'reject'
  ) => Promise<{ ok: boolean; error?: string }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACTIVE_SCHOOL_LS_KEY = 'aurora-pathshala-active-school-id';

function formatFriendlyAuthError(raw?: string | null): string {
  if (!raw) return 'Authentication failed. Please try again.';
  const lower = raw.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Double-check your details or use "Forgot Password?".';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please verify your email first — open the confirmation link we sent to your inbox.';
  }
  if (lower.includes('user already registered')) {
    return 'An account with this email already exists. Try signing in or reset your password.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Please wait a minute and try again.';
  }
  if (lower.includes('password should be at least')) {
    return 'Password must be at least 6 characters long.';
  }
  if (lower.includes('network') || lower.includes('failed to fetch')) {
    return 'Could not reach the cloud server. Check your internet connection and retry.';
  }
  return raw;
}

const DEMO_SCHOOLS: SchoolMembershipInfo[] = [
  {
    membershipId: 'demo-mem-1',
    schoolId: 'demo-school-dvps',
    schoolCode: 'DVPS-134521',
    schoolName: 'Dream Valley Public School',
    role: 'super_admin',
    status: 'active',
  },
];

const DEMO_USER: AuthUserInfo = {
  id: 'demo-admin-001',
  email: 'admin@dreamvalley.edu.bd',
  fullName: 'Admin',
  avatarUrl:
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState<boolean>(!isSupabaseConfigured);
  const [isDemoMode, setIsDemoMode] = useState<boolean>(!isSupabaseConfigured);
  const [showLoginScreen, setShowLoginScreen] = useState<boolean>(false);

  const [user, setUser] = useState<AuthUserInfo | null>(isSupabaseConfigured ? null : DEMO_USER);
  const [memberships, setMemberships] = useState<SchoolMembershipInfo[]>(
    isSupabaseConfigured ? [] : DEMO_SCHOOLS
  );
  const [activeSchoolId, setActiveSchoolId] = useState<string | null>(
    isSupabaseConfigured ? null : DEMO_SCHOOLS[0].schoolId
  );

  const [syncStatus, setSyncStatus] = useState<CloudSyncState>(
    isSupabaseConfigured ? 'connecting' : 'demo'
  );
  const [lastRemoteSyncAt, setLastRemoteSyncAt] = useState<number>(0);
  const [lastSyncedModule, setLastSyncedModule] = useState<CloudModuleKey | null>(null);

  const loadMembershipsForUser = useCallback(async (userId: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    const { data, error } = await supabase
      .from('school_memberships')
      .select('id, school_id, role, status, linked_admission_no, schools(id, school_code, name)')
      .eq('user_id', userId);

    if (error || !Array.isArray(data)) {
      setMemberships([]);
      setActiveSchoolId(null);
      return;
    }

    const mapped: SchoolMembershipInfo[] = data
      .map((row): SchoolMembershipInfo | null => {
        const rec = row as unknown as {
          id: string;
          school_id: string;
          role: UserRole;
          status: 'active' | 'pending' | 'suspended';
          linked_admission_no?: string | null;
          schools?: { id: string; school_code: string; name: string } | null;
        };
        if (!rec.schools) return null;
        return {
          membershipId: rec.id,
          schoolId: rec.school_id,
          schoolCode: rec.schools.school_code,
          schoolName: rec.schools.name,
          role: rec.role,
          status: rec.status,
          linkedAdmissionNo: rec.linked_admission_no ?? null,
        };
      })
      .filter((x): x is SchoolMembershipInfo => x !== null);

    setMemberships(mapped);

    const activeList = mapped.filter((m) => m.status === 'active');
    const savedId =
      typeof window !== 'undefined' ? localStorage.getItem(ACTIVE_SCHOOL_LS_KEY) : null;
    const preferred =
      activeList.find((m) => m.schoolId === savedId) || activeList[0] || null;
    setActiveSchoolId(preferred ? preferred.schoolId : null);
  }, []);

  // Hydrate Supabase session & subscribe to auth state changes
  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      return;
    }
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let mounted = true;

    const applySessionUser = async (
      supaUser: {
        id: string;
        email?: string;
        user_metadata?: Record<string, unknown>;
      } | null
    ) => {
      if (!mounted) return;
      if (!supaUser) {
        setUser(null);
        setMemberships([]);
        setActiveSchoolId(null);
        setShowLoginScreen(true);
        setIsDemoMode(false);
        setSyncStatus('offline');
        setAuthReady(true);
        return;
      }

      const meta = supaUser.user_metadata || {};
      const mappedUser: AuthUserInfo = {
        id: supaUser.id,
        email: supaUser.email || '',
        fullName:
          (typeof meta.full_name === 'string' && meta.full_name) ||
          (typeof meta.name === 'string' && meta.name) ||
          (supaUser.email ? supaUser.email.split('@')[0] : 'School User'),
        avatarUrl:
          (typeof meta.avatar_url === 'string' && meta.avatar_url) ||
          (typeof meta.picture === 'string' && meta.picture) ||
          '',
      };

      setUser(mappedUser);
      setIsDemoMode(false);
      setShowLoginScreen(false);
      await loadMembershipsForUser(supaUser.id);
      if (mounted) setAuthReady(true);
    };

    void supabase.auth.getSession().then(({ data }) => {
      void applySessionUser(data.session?.user || null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void applySessionUser(session?.user || null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [loadMembershipsForUser]);

  const activeSchool = useMemo(
    () =>
      memberships.find((m) => m.schoolId === activeSchoolId && m.status === 'active') || null,
    [memberships, activeSchoolId]
  );

  const pendingMemberships = useMemo(
    () => memberships.filter((m) => m.status === 'pending'),
    [memberships]
  );

  const activeCloudSchoolId = !isDemoMode && activeSchool ? activeSchool.schoolId : null;

  // Pull cloud snapshots & subscribe to <300ms Realtime sync whenever activeCloudSchoolId changes
  useEffect(() => {
    setActiveCloudSession({
      schoolId: activeCloudSchoolId,
      userId: user?.id || null,
      isDemoMode,
      onSyncStateChange: (nextState) => setSyncStatus(nextState),
    });

    if (!isSupabaseConfigured || isDemoMode || !activeCloudSchoolId) {
      if (isDemoMode) setSyncStatus('demo');
      return;
    }

    let active = true;
    setSyncStatus('connecting');

    void pullAllSchoolSnapshots(activeCloudSchoolId).then(() => {
      if (!active) return;
      setLastRemoteSyncAt(Date.now());
    });

    const unsubscribe = subscribeToSchoolRealtime(
      activeCloudSchoolId,
      user?.id || null,
      (moduleKey) => {
        if (!active) return;
        setLastSyncedModule(moduleKey);
        setLastRemoteSyncAt(Date.now());
      },
      (status) => {
        if (!active) return;
        setSyncStatus(status);
      }
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [activeCloudSchoolId, isDemoMode, user?.id]);

  const signInWithGoogle = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        error:
          'Supabase Cloud keys not set yet. Add NEXT_PUBLIC_SUPABASE_URL & NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local (or click Continue in Demo Mode).',
      };
    }
    const redirectTo =
      typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined;
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo,
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) return { ok: false, error: error.message };
    return { ok: true };
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        error: 'Supabase Cloud is not configured yet. Use Demo Mode or connect your Supabase project.',
      };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) return { ok: false, error: formatFriendlyAuthError(error.message) };
    return { ok: true };
  }, []);

  const signUpWithEmail = useCallback(
    async (fullName: string, email: string, password: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          error: 'Supabase Cloud is not configured yet. Connect your Supabase project in .env.local.',
        };
      }
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo:
            typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
        },
      });
      if (error) return { ok: false, error: formatFriendlyAuthError(error.message) };
      // Supabase returns empty identities[] when an email is already registered (e.g. via Google)
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        return {
          ok: false,
          error:
            'This email is already registered (possibly via Google). Please click "Continue with Google" or switch to "Sign In".',
        };
      }
      return { ok: true, needsVerify: !data.session };
    },
    []
  );

  const resendConfirmationEmail = useCallback(async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, error: 'Supabase Cloud is not configured.' };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter your email address first.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: cleanEmail,
      options: {
        emailRedirectTo:
          typeof window !== 'undefined' ? `${window.location.origin}/auth/callback` : undefined,
      },
    });
    if (error) return { ok: false, error: formatFriendlyAuthError(error.message) };
    return { ok: true };
  }, []);

  const sendPasswordResetEmail = useCallback(async (email: string) => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud Auth is not configured yet. Connect Supabase to enable password resets.',
      };
    }
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      return { ok: false, error: 'Please enter your registered email address first.' };
    }
    const redirectTo =
      typeof window !== 'undefined'
        ? `${window.location.origin}/auth/callback?type=recovery`
        : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
    if (error) return { ok: false, error: formatFriendlyAuthError(error.message) };
    return { ok: true };
  }, []);

  const signInWithStudentId = useCallback(
    async (schoolCode: string, admissionNo: string, pin: string) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase) {
        return {
          ok: false,
          error:
            'Student Cloud Portal requires Supabase configuration. Click "Enter Demo Mode" below to test immediately.',
        };
      }
      const aliasEmail = buildStudentAliasEmail(schoolCode, admissionNo);
      const { error } = await supabase.auth.signInWithPassword({
        email: aliasEmail,
        password: pin,
      });
      if (error) {
        return {
          ok: false,
          error: 'Invalid School Code, Admission ID, or PIN. Contact your school office.',
        };
      }
      return { ok: true };
    },
    []
  );

  const createSchoolWorkspace = useCallback(
    async (params: {
      name: string;
      schoolCode: string;
      eiin?: string;
      board?: string;
      address?: string;
    }) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !user) {
        return { ok: false, error: 'Please sign in with Google or Email first.' };
      }
      const { data, error } = await supabase.rpc('create_school_workspace', {
        p_name: params.name,
        p_school_code: params.schoolCode,
        p_eiin: params.eiin || '',
        p_board: params.board || 'Dhaka Board',
        p_address: params.address || 'Dhaka, Bangladesh',
      });
      if (error) return { ok: false, error: error.message };
      if (typeof data === 'string' && typeof window !== 'undefined') {
        localStorage.setItem(ACTIVE_SCHOOL_LS_KEY, data);
      }
      await loadMembershipsForUser(user.id);
      return { ok: true };
    },
    [user, loadMembershipsForUser]
  );

  const requestJoinSchool = useCallback(
    async (params: { schoolCode: string; requestedRole: UserRole; admissionNo?: string }) => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || !user) {
        return { ok: false, error: 'Please sign in first.' };
      }
      const { error } = await supabase.rpc('request_join_school', {
        p_school_code: params.schoolCode,
        p_requested_role: params.requestedRole,
        p_admission_no: params.admissionNo || null,
      });
      if (error) return { ok: false, error: error.message };
      await loadMembershipsForUser(user.id);
      return { ok: true };
    },
    [user, loadMembershipsForUser]
  );

  const switchSchool = useCallback((schoolId: string) => {
    if (schoolId === activeSchoolId) return;
    void flushPendingCloudSnapshots().finally(() => {
      clearSchoolModuleCache();
      setActiveSchoolId(schoolId);
      if (typeof window !== 'undefined') {
        localStorage.setItem(ACTIVE_SCHOOL_LS_KEY, schoolId);
      }
    });
  }, [activeSchoolId]);

  const refreshMemberships = useCallback(async () => {
    if (user?.id && isSupabaseConfigured && !isDemoMode) {
      await loadMembershipsForUser(user.id);
    }
  }, [user?.id, isDemoMode, loadMembershipsForUser]);

  const pushCloudModule = useCallback(
    (moduleKey: CloudModuleKey, payload: unknown) => {
      if (!isSupabaseConfigured || isDemoMode || !activeSchool) return;
      notifyLocalModuleWrite(moduleKey, payload);
    },
    [activeSchool, isDemoMode]
  );

  const enterDemoWorkspace = useCallback((role: UserRole = 'super_admin') => {
    setIsDemoMode(true);
    setShowLoginScreen(false);
    setUser(DEMO_USER);
    setMemberships([{ ...DEMO_SCHOOLS[0], role }]);
    setActiveSchoolId(DEMO_SCHOOLS[0].schoolId);
    setSyncStatus('demo');
  }, []);

  const openLoginPortal = useCallback(() => {
    setShowLoginScreen(true);
  }, []);

  const updateAccountProfile = useCallback(
    async (updates: { fullName?: string; avatarUrl?: string; phone?: string }) => {
      setUser((prev) =>
        prev
          ? {
              ...prev,
              fullName: updates.fullName !== undefined ? updates.fullName : prev.fullName,
              avatarUrl: updates.avatarUrl !== undefined ? updates.avatarUrl : prev.avatarUrl,
            }
          : prev
      );

      const supabase = getSupabaseBrowserClient();
      if (!supabase || isDemoMode || !user?.id) {
        return { ok: true };
      }

      const profilePatch: Record<string, string> = {};
      if (updates.fullName !== undefined) profilePatch.full_name = updates.fullName;
      if (updates.avatarUrl !== undefined) profilePatch.avatar_url = updates.avatarUrl;
      if (updates.phone !== undefined) profilePatch.phone = updates.phone;

      if (Object.keys(profilePatch).length > 0) {
        const { error: profErr } = await supabase
          .from('profiles')
          .update(profilePatch)
          .eq('id', user.id);
        if (profErr) {
          return { ok: false, error: profErr.message };
        }
        await supabase.auth.updateUser({
          data: {
            ...(updates.fullName !== undefined ? { full_name: updates.fullName } : {}),
            ...(updates.avatarUrl !== undefined ? { avatar_url: updates.avatarUrl } : {}),
          },
        });
      }

      return { ok: true };
    },
    [isDemoMode, user?.id]
  );

  const syncActiveSchoolName = useCallback(
    (schoolId: string, newName: string, persistToDb = true) => {
      const trimmed = newName.trim();
      if (!schoolId || !trimmed) return;
      setMemberships((prev) =>
        prev.map((m) => (m.schoolId === schoolId ? { ...m, schoolName: trimmed } : m))
      );
      if (persistToDb && !isDemoMode) {
        const supabase = getSupabaseBrowserClient();
        if (supabase) {
          void supabase.from('schools').update({ name: trimmed }).eq('id', schoolId);
        }
      }
    },
    [isDemoMode]
  );

  const changeAccountPassword = useCallback(
    async (newPassword: string) => {
      if (newPassword.trim().length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters long.' };
      }
      const supabase = getSupabaseBrowserClient();
      if (!supabase || isDemoMode) {
        return { ok: true };
      }
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) return { ok: false, error: error.message };
      return { ok: true };
    },
    [isDemoMode]
  );

  const signOutAllDevices = useCallback(async () => {
    const wasStudentOrParent =
      !isDemoMode && (activeSchool?.role === 'student' || activeSchool?.role === 'parent');
    await flushPendingCloudSnapshots();
    clearSchoolModuleCache();
    setActiveCloudSession({ schoolId: null, userId: null, isDemoMode: false });
    const supabase = getSupabaseBrowserClient();
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut({ scope: 'global' });
    }
    setIsDemoMode(false);
    setShowLoginScreen(true);
    if (wasStudentOrParent && typeof window !== 'undefined' && !window.location.pathname.startsWith('/student')) {
      window.location.assign('/student');
    }
  }, [isDemoMode, activeSchool?.role]);

  const fetchPendingSchoolRequests = useCallback(
    async (schoolId: string): Promise<PendingApprovalRequest[]> => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || isDemoMode || !schoolId) return [];

      const { data, error } = await supabase
        .from('school_memberships')
        .select('id, user_id, role, linked_admission_no, created_at, profiles(full_name, email)')
        .eq('school_id', schoolId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error || !Array.isArray(data)) return [];

      return data.map((row) => {
        const rec = row as unknown as {
          id: string;
          user_id: string;
          role: UserRole;
          linked_admission_no?: string | null;
          created_at?: string;
          profiles?: { full_name?: string | null; email?: string | null } | null;
        };
        return {
          membershipId: rec.id,
          userId: rec.user_id,
          fullName: rec.profiles?.full_name || 'School Member',
          email: rec.profiles?.email || 'No email listed',
          role: rec.role,
          linkedAdmissionNo: rec.linked_admission_no ?? null,
          requestedAt: rec.created_at
            ? new Date(rec.created_at).toLocaleDateString('en-GB', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
              })
            : 'Recently',
        };
      });
    },
    [isDemoMode]
  );

  const resolveSchoolMembership = useCallback(
    async (membershipId: string, action: 'approve' | 'reject') => {
      const supabase = getSupabaseBrowserClient();
      if (!supabase || isDemoMode) {
        return { ok: true };
      }
      if (action === 'approve') {
        const { error } = await supabase
          .from('school_memberships')
          .update({ status: 'active' })
          .eq('id', membershipId);
        if (error) return { ok: false, error: error.message };
      } else {
        const { error } = await supabase
          .from('school_memberships')
          .delete()
          .eq('id', membershipId);
        if (error) return { ok: false, error: error.message };
      }
      return { ok: true };
    },
    [isDemoMode]
  );

  const signOut = useCallback(async () => {
    const wasStudentOrParent =
      !isDemoMode && (activeSchool?.role === 'student' || activeSchool?.role === 'parent');
    await flushPendingCloudSnapshots();
    clearSchoolModuleCache();
    setActiveCloudSession({ schoolId: null, userId: null, isDemoMode: false });
    const supabase = getSupabaseBrowserClient();
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    setIsDemoMode(false);
    setShowLoginScreen(true);
    if (wasStudentOrParent && typeof window !== 'undefined' && !window.location.pathname.startsWith('/student')) {
      window.location.assign('/student');
    }
  }, [isDemoMode, activeSchool?.role]);

  const value = useMemo<AuthContextType>(
    () => ({
      isCloudConfigured: isSupabaseConfigured,
      authReady,
      isDemoMode,
      showLoginScreen,
      user,
      memberships,
      activeSchool,
      pendingMemberships,
      syncStatus,
      lastRemoteSyncAt,
      lastSyncedModule,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendConfirmationEmail,
      sendPasswordResetEmail,
      signInWithStudentId,
      createSchoolWorkspace,
      requestJoinSchool,
      switchSchool,
      syncActiveSchoolName,
      refreshMemberships,
      pushCloudModule,
      enterDemoWorkspace,
      openLoginPortal,
      updateAccountProfile,
      changeAccountPassword,
      signOutAllDevices,
      fetchPendingSchoolRequests,
      resolveSchoolMembership,
      signOut,
    }),
    [
      authReady,
      isDemoMode,
      showLoginScreen,
      user,
      memberships,
      activeSchool,
      pendingMemberships,
      syncStatus,
      lastRemoteSyncAt,
      lastSyncedModule,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resendConfirmationEmail,
      sendPasswordResetEmail,
      signInWithStudentId,
      createSchoolWorkspace,
      requestJoinSchool,
      switchSchool,
      syncActiveSchoolName,
      refreshMemberships,
      pushCloudModule,
      enterDemoWorkspace,
      openLoginPortal,
      updateAccountProfile,
      changeAccountPassword,
      signOutAllDevices,
      fetchPendingSchoolRequests,
      resolveSchoolMembership,
      signOut,
    ]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
