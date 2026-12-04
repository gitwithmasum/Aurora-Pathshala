'use client';

import { createClient, SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

export const isSupabaseConfigured: boolean = Boolean(
  SUPABASE_URL &&
    SUPABASE_ANON_KEY &&
    SUPABASE_URL.startsWith('http') &&
    !SUPABASE_URL.includes('YOUR_PROJECT_REF')
);

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured) return null;
  if (!browserClient) {
    browserClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: 'pkce',
      },
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return browserClient;
}

/**
 * Deterministic email alias for Bangladesh Students & Parents who log in using
 * School Code + Admission ID + PIN without requiring a Gmail account.
 */
export function buildStudentAliasEmail(schoolCode: string, admissionNo: string): string {
  const cleanCode = schoolCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanAdm = admissionNo.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${cleanAdm}.${cleanCode}@student.aurorapathshala.local`;
}
