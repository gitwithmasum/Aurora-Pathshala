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
  pullAllSchoolSnapshots,
  pushModuleSnapshot,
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
  refreshMemberships: () => Promise<void>;
  pushCloudModule: (moduleKey: CloudModuleKey, payload: unknown) => void;
  enterDemoWorkspace: (role?: UserRole) => void;
  openLoginPortal: () => void;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const ACTIVE_SCHOOL_LS_KEY = 'aurora-pathshala-active-school-id';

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

  // Pull cloud snapshots & subscribe to <300ms Realtime sync whenever activeSchool changes
  useEffect(() => {
    if (!isSupabaseConfigured || isDemoMode || !activeSchool) {
      if (isDemoMode) setSyncStatus('demo');
      return;
    }

    let active = true;
    setSyncStatus('connecting');

    void pullAllSchoolSnapshots(activeSchool.schoolId).then((snapshots) => {
      if (!active) return;
      if (Object.keys(snapshots).length > 0) {
        setLastRemoteSyncAt(Date.now());
      }
    });

    const unsubscribe = subscribeToSchoolRealtime(
      activeSchool.schoolId,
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
  }, [activeSchool, isDemoMode, user?.id]);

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
    if (error) return { ok: false, error: error.message };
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
      if (error) return { ok: false, error: error.message };
      return { ok: true, needsVerify: !data.session };
    },
    []
  );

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
    setActiveSchoolId(schoolId);
    if (typeof window !== 'undefined') {
      localStorage.setItem(ACTIVE_SCHOOL_LS_KEY, schoolId);
    }
  }, []);

  const refreshMemberships = useCallback(async () => {
    if (user?.id && isSupabaseConfigured && !isDemoMode) {
      await loadMembershipsForUser(user.id);
    }
  }, [user?.id, isDemoMode, loadMembershipsForUser]);

  const pushCloudModule = useCallback(
    (moduleKey: CloudModuleKey, payload: unknown) => {
      if (!isSupabaseConfigured || isDemoMode || !activeSchool) return;
      setSyncStatus('syncing');
      pushModuleSnapshot(activeSchool.schoolId, moduleKey, payload, user?.id || null);
      setTimeout(() => setSyncStatus('synced'), 500);
    },
    [activeSchool, isDemoMode, user?.id]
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

  const signOut = useCallback(async () => {
    const supabase = getSupabaseBrowserClient();
    if (supabase && !isDemoMode) {
      await supabase.auth.signOut();
    }
    setIsDemoMode(false);
    setShowLoginScreen(true);
  }, [isDemoMode]);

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
      signInWithStudentId,
      createSchoolWorkspace,
      requestJoinSchool,
      switchSchool,
      refreshMemberships,
      pushCloudModule,
      enterDemoWorkspace,
      openLoginPortal,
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
      signInWithStudentId,
      createSchoolWorkspace,
      requestJoinSchool,
      switchSchool,
      refreshMemberships,
      pushCloudModule,
      enterDemoWorkspace,
      openLoginPortal,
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
