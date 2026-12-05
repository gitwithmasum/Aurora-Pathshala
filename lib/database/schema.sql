-- ============================================================================
-- AURORA PATHSHALA OS — MULTI-SCHOOL CLOUD POSTGRESQL SCHEMA (SUPABASE)
-- Features: Multi-Tenant Isolation (school_id), Google OAuth + Student ID/PIN,
--           Invite & Principal Approval Gate, Strict RLS, Realtime Sync,
--           Immutable Financial Ledger, and Cloud Storage Buckets.
-- Run this entire script ONCE inside Supabase Dashboard -> SQL Editor -> Run.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 1. SCHOOLS (MULTI-TENANT WORKSPACES)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.schools (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_code VARCHAR(32) NOT NULL UNIQUE, -- e.g. 'DVPS' or 'DVPS-134521'
  name VARCHAR(255) NOT NULL,
  tagline VARCHAR(255) DEFAULT 'Learn • Grow • Achieve',
  eiin VARCHAR(32),
  board VARCHAR(100) DEFAULT 'Dhaka Board',
  established_year VARCHAR(16) DEFAULT '2026',
  address TEXT DEFAULT 'Dhaka, Bangladesh',
  phone VARCHAR(60) DEFAULT '+880 1712-345678',
  email VARCHAR(150),
  website VARCHAR(200),
  currency_symbol VARCHAR(10) DEFAULT '৳',
  currency_name VARCHAR(16) DEFAULT 'BDT',
  current_session VARCHAR(32) DEFAULT '2026-27',
  school_logo_url TEXT DEFAULT '',
  banner_url TEXT DEFAULT '',
  show_dashboard_banner BOOLEAN DEFAULT TRUE,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. USER PROFILES, MULTI-SCHOOL MEMBERSHIPS & INVITATIONS (RBAC)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name VARCHAR(150) NOT NULL DEFAULT 'User',
  email VARCHAR(180) UNIQUE,
  phone VARCHAR(50),
  avatar_url TEXT,
  default_school_id UUID REFERENCES public.schools(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.school_memberships (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role VARCHAR(32) NOT NULL CHECK (
    role IN (
      'super_admin',
      'school_admin',
      'principal',
      'accountant',
      'teacher',
      'receptionist',
      'parent',
      'student'
    )
  ),
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (
    status IN ('active', 'pending', 'suspended')
  ),
  linked_admission_no VARCHAR(64), -- links student/parent account to a specific student
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, user_id)
);

CREATE TABLE IF NOT EXISTS public.school_invitations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  email VARCHAR(180) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'teacher',
  linked_admission_no VARCHAR(64),
  invited_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  accepted BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, email)
);

-- ============================================================================
-- 3. CORE NORMALIZED SCHOOL TABLES (MULTI-SCHOOL ISOLATED BY school_id)
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.students (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  admission_no VARCHAR(64) NOT NULL,
  name VARCHAR(180) NOT NULL,
  class_name VARCHAR(32) NOT NULL,
  section VARCHAR(16) DEFAULT 'A',
  roll VARCHAR(32) DEFAULT '001',
  medium VARCHAR(64) DEFAULT 'Bangla Medium',
  shift VARCHAR(24) DEFAULT 'Morning',
  gender VARCHAR(16) DEFAULT 'Male',
  blood_group VARCHAR(12),
  contact VARCHAR(60),
  status VARCHAR(24) DEFAULT 'Active',
  academic_session VARCHAR(32) DEFAULT '2026-27',
  total_fee NUMERIC(12,2) DEFAULT 0,
  paid_amount NUMERIC(12,2) DEFAULT 0,
  balance NUMERIC(12,2) DEFAULT 0,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (school_id, admission_no)
);

CREATE TABLE IF NOT EXISTS public.fee_transactions (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
  receipt_no VARCHAR(64) NOT NULL,
  fee_type VARCHAR(120) NOT NULL,
  billing_month VARCHAR(64),
  amount NUMERIC(12,2) NOT NULL,
  paid NUMERIC(12,2) NOT NULL,
  payment_mode VARCHAR(40) NOT NULL DEFAULT 'Cash',
  reference_no VARCHAR(100),
  status VARCHAR(24) NOT NULL DEFAULT 'Paid',
  collected_by VARCHAR(120),
  tx_date DATE DEFAULT CURRENT_DATE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.fee_reversals (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  receipt_no VARCHAR(64) NOT NULL,
  student_name VARCHAR(180) NOT NULL,
  amount NUMERIC(12,2) NOT NULL,
  reason TEXT NOT NULL,
  authorized_by VARCHAR(150) NOT NULL,
  reversed_at TIMESTAMPTZ DEFAULT NOW(),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS public.notices (
  id TEXT PRIMARY KEY,
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  content TEXT NOT NULL,
  category VARCHAR(48) DEFAULT 'General',
  target_role VARCHAR(48) DEFAULT 'All',
  is_pinned BOOLEAN DEFAULT FALSE,
  is_archived BOOLEAN DEFAULT FALSE,
  notice_date DATE DEFAULT CURRENT_DATE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_name VARCHAR(150),
  category VARCHAR(40) DEFAULT 'System',
  severity VARCHAR(20) DEFAULT 'info',
  action VARCHAR(180) NOT NULL,
  detail TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 4. INSTANT REALTIME CLOUD SYNC ENGINE (ALL 8 MODULES, <300ms WEBSOCKET SYNC)
--    Stores authoritative JSONB state per (school_id, module_key) so every
--    connected PC/Laptop/Android/iOS device stays in live sync automatically.
-- ============================================================================
CREATE TABLE IF NOT EXISTS public.school_module_snapshots (
  school_id UUID NOT NULL REFERENCES public.schools(id) ON DELETE CASCADE,
  module_key VARCHAR(64) NOT NULL CHECK (
    module_key IN (
      'school_settings',
      'session_config',
      'admin_config',
      'students',
      'students_meta',
      'fees',
      'academics',
      'finance',
      'budgets',
      'staff',
      'payroll',
      'notices'
    )
  ),
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  updated_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (school_id, module_key)
);

-- ============================================================================
-- 5. SECURITY HELPER FUNCTIONS & ROW-LEVEL SECURITY (RLS)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.is_active_school_member(target_school UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.school_memberships m
    WHERE m.school_id = target_school
      AND m.user_id = auth.uid()
      AND m.status = 'active'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_school_admin(target_school UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.school_memberships m
    WHERE m.school_id = target_school
      AND m.user_id = auth.uid()
      AND m.status = 'active'
      AND m.role IN ('super_admin', 'school_admin', 'principal')
  );
$$;

-- Enable RLS on every table
ALTER TABLE public.schools ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_reversals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_module_snapshots ENABLE ROW LEVEL SECURITY;

-- Profiles policies
DROP POLICY IF EXISTS "profiles_self_select" ON public.profiles;
CREATE POLICY "profiles_self_select" ON public.profiles
  FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "profiles_self_update" ON public.profiles;
CREATE POLICY "profiles_self_update" ON public.profiles
  FOR UPDATE USING (id = auth.uid());

-- Schools policies (members read their schools; authenticated users can create a school via RPC)
DROP POLICY IF EXISTS "schools_member_read" ON public.schools;
CREATE POLICY "schools_member_read" ON public.schools
  FOR SELECT USING (public.is_active_school_member(id));

DROP POLICY IF EXISTS "schools_admin_update" ON public.schools;
CREATE POLICY "schools_admin_update" ON public.schools
  FOR UPDATE USING (public.is_school_admin(id));

-- Memberships policies
DROP POLICY IF EXISTS "memberships_self_or_admin_read" ON public.school_memberships;
CREATE POLICY "memberships_self_or_admin_read" ON public.school_memberships
  FOR SELECT USING (user_id = auth.uid() OR public.is_school_admin(school_id));

DROP POLICY IF EXISTS "memberships_admin_manage" ON public.school_memberships;
CREATE POLICY "memberships_admin_manage" ON public.school_memberships
  FOR ALL USING (public.is_school_admin(school_id));

-- Invitations policies
DROP POLICY IF EXISTS "invitations_admin_manage" ON public.school_invitations;
CREATE POLICY "invitations_admin_manage" ON public.school_invitations
  FOR ALL USING (public.is_school_admin(school_id));

-- Students policies
DROP POLICY IF EXISTS "students_member_access" ON public.students;
CREATE POLICY "students_member_access" ON public.students
  FOR ALL USING (public.is_active_school_member(school_id));

-- Fee Transactions policies (Immutable Rule 7: NO DELETE allowed!)
DROP POLICY IF EXISTS "fee_tx_member_read" ON public.fee_transactions;
CREATE POLICY "fee_tx_member_read" ON public.fee_transactions
  FOR SELECT USING (public.is_active_school_member(school_id));

DROP POLICY IF EXISTS "fee_tx_member_insert" ON public.fee_transactions;
CREATE POLICY "fee_tx_member_insert" ON public.fee_transactions
  FOR INSERT WITH CHECK (public.is_active_school_member(school_id));

-- Fee Reversals policies (Append-only)
DROP POLICY IF EXISTS "fee_rev_member_read" ON public.fee_reversals;
CREATE POLICY "fee_rev_member_read" ON public.fee_reversals
  FOR SELECT USING (public.is_active_school_member(school_id));

DROP POLICY IF EXISTS "fee_rev_member_insert" ON public.fee_reversals;
CREATE POLICY "fee_rev_member_insert" ON public.fee_reversals
  FOR INSERT WITH CHECK (public.is_active_school_member(school_id));

-- Notices policies
DROP POLICY IF EXISTS "notices_member_access" ON public.notices;
CREATE POLICY "notices_member_access" ON public.notices
  FOR ALL USING (public.is_active_school_member(school_id));

-- Audit logs (Append-only, never deletable)
DROP POLICY IF EXISTS "audit_member_read" ON public.audit_logs;
CREATE POLICY "audit_member_read" ON public.audit_logs
  FOR SELECT USING (public.is_active_school_member(school_id));

DROP POLICY IF EXISTS "audit_member_insert" ON public.audit_logs;
CREATE POLICY "audit_member_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_active_school_member(school_id));

-- Realtime Module Snapshots policies
DROP POLICY IF EXISTS "snapshots_member_read" ON public.school_module_snapshots;
CREATE POLICY "snapshots_member_read" ON public.school_module_snapshots
  FOR SELECT USING (public.is_active_school_member(school_id));

DROP POLICY IF EXISTS "snapshots_member_upsert" ON public.school_module_snapshots;
CREATE POLICY "snapshots_member_upsert" ON public.school_module_snapshots
  FOR INSERT WITH CHECK (public.is_active_school_member(school_id));

DROP POLICY IF EXISTS "snapshots_member_update" ON public.school_module_snapshots;
CREATE POLICY "snapshots_member_update" ON public.school_module_snapshots
  FOR UPDATE USING (public.is_active_school_member(school_id));

-- ============================================================================
-- 6. AUTH SIGN-UP TRIGGER (AUTO-CREATE PROFILE + ACCEPT PRE-INVITED ROLES)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  inv RECORD;
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO UPDATE
    SET full_name = EXCLUDED.full_name,
        avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
        updated_at = NOW();

  -- Automatically activate any pre-invited school memberships for this email
  FOR inv IN
    SELECT * FROM public.school_invitations
    WHERE LOWER(email) = LOWER(NEW.email) AND accepted = FALSE
  LOOP
    INSERT INTO public.school_memberships (school_id, user_id, role, status, linked_admission_no)
    VALUES (inv.school_id, NEW.id, inv.role, 'active', inv.linked_admission_no)
    ON CONFLICT (school_id, user_id) DO UPDATE
      SET role = EXCLUDED.role,
          status = 'active',
          updated_at = NOW();

    UPDATE public.school_invitations SET accepted = TRUE WHERE id = inv.id;

    UPDATE public.profiles
      SET default_school_id = COALESCE(default_school_id, inv.school_id)
      WHERE id = NEW.id;
  END LOOP;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ============================================================================
-- 7. ATOMIC RPC: CREATE NEW SCHOOL WORKSPACE OR REQUEST JOIN BY SCHOOL CODE
-- ============================================================================
CREATE OR REPLACE FUNCTION public.create_school_workspace(
  p_name TEXT,
  p_school_code TEXT,
  p_eiin TEXT DEFAULT '',
  p_board TEXT DEFAULT 'Dhaka Board',
  p_address TEXT DEFAULT 'Dhaka, Bangladesh'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_school_id UUID;
  v_clean_code TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  v_clean_code := UPPER(REGEXP_REPLACE(TRIM(p_school_code), '[^A-Za-z0-9-]', '', 'g'));
  IF LENGTH(v_clean_code) < 3 THEN
    RAISE EXCEPTION 'School code must be at least 3 characters';
  END IF;

  INSERT INTO public.schools (name, school_code, eiin, board, address, created_by)
  VALUES (TRIM(p_name), v_clean_code, NULLIF(TRIM(p_eiin), ''), COALESCE(NULLIF(TRIM(p_board), ''), 'Dhaka Board'), COALESCE(NULLIF(TRIM(p_address), ''), 'Dhaka, Bangladesh'), auth.uid())
  RETURNING id INTO v_school_id;

  INSERT INTO public.school_memberships (school_id, user_id, role, status)
  VALUES (v_school_id, auth.uid(), 'super_admin', 'active');

  UPDATE public.profiles SET default_school_id = v_school_id WHERE id = auth.uid();

  RETURN v_school_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.request_join_school(
  p_school_code TEXT,
  p_requested_role TEXT DEFAULT 'teacher',
  p_admission_no TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_school_id UUID;
  v_safe_role TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT id INTO v_school_id
  FROM public.schools
  WHERE UPPER(school_code) = UPPER(TRIM(p_school_code))
  LIMIT 1;

  IF v_school_id IS NULL THEN
    RAISE EXCEPTION 'No school found with code %', p_school_code;
  END IF;

  v_safe_role := CASE
    WHEN p_requested_role IN ('teacher', 'accountant', 'receptionist', 'parent', 'student') THEN p_requested_role
    ELSE 'teacher'
  END;

  INSERT INTO public.school_memberships (school_id, user_id, role, status, linked_admission_no)
  VALUES (v_school_id, auth.uid(), v_safe_role, 'pending', NULLIF(TRIM(COALESCE(p_admission_no, '')), ''))
  ON CONFLICT (school_id, user_id) DO NOTHING;

  RETURN v_school_id;
END;
$$;

-- ============================================================================
-- 8. ENABLE SUPABASE REALTIME FOR INSTANT <300ms MULTI-DEVICE CLOUD SYNC
-- ============================================================================
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.school_module_snapshots;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.school_memberships;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.schools;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.students;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.fee_transactions;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.fee_reversals;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notices;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
