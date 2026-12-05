import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

export async function GET(req: NextRequest) {
  const rawCode = (req.nextUrl.searchParams.get('code') || '').trim().toUpperCase();
  if (rawCode.length < 2 || rawCode.length > 32) {
    return NextResponse.json({ found: false });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    return NextResponse.json({ found: false });
  }

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data, error } = await admin
      .from('schools')
      .select('name, school_code, board')
      .ilike('school_code', rawCode)
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ found: false });
    }

    return NextResponse.json({
      found: true,
      name: data.name,
      schoolCode: data.school_code,
      board: data.board || '',
    });
  } catch {
    return NextResponse.json({ found: false });
  }
}
