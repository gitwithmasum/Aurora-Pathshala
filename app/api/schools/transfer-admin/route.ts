import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { UserRole } from '@/types';

export const runtime = 'nodejs';

const ADMIN_ROLES = new Set<string>(['super_admin', 'school_admin', 'principal']);
const TARGET_ADMIN_ROLES = new Set<UserRole>(['principal', 'school_admin']);
const SELF_FALLBACK_ROLES = new Set<UserRole>(['teacher', 'accountant', 'receptionist']);

function getAdminSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function verifyAdminCaller(req: NextRequest, schoolId: string) {
  const admin = getAdminSupabase();
  if (!admin) {
    return {
      ok: false as const,
      status: 503,
      error: 'Cloud admin service is not configured (missing SUPABASE_SERVICE_ROLE_KEY).',
    };
  }

  const authHeader = req.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!token) {
    return { ok: false as const, status: 401, error: 'Missing admin session token.' };
  }

  const { data: userRes, error: userErr } = await admin.auth.getUser(token);
  if (userErr || !userRes?.user) {
    return { ok: false as const, status: 401, error: 'Invalid or expired session.' };
  }

  const { data: membership, error: memErr } = await admin
    .from('school_memberships')
    .select('id, role, status')
    .eq('school_id', schoolId)
    .eq('user_id', userRes.user.id)
    .eq('status', 'active')
    .maybeSingle();

  if (memErr || !membership || !ADMIN_ROLES.has(String(membership.role))) {
    return {
      ok: false as const,
      status: 403,
      error: 'Only an active School Admin or Principal can change school administrators.',
    };
  }

  return {
    ok: true as const,
    admin,
    callerUser: userRes.user,
    callerMembershipId: String(membership.id),
    callerRole: String(membership.role) as UserRole,
  };
}

/**
 * GET /api/schools/transfer-admin?schoolId=<uuid>
 * Lists all active staff/admin members of the school (Admin-only).
 */
export async function GET(req: NextRequest) {
  try {
    const schoolId = (req.nextUrl.searchParams.get('schoolId') || '').trim();
    if (!schoolId || schoolId.startsWith('demo-')) {
      return NextResponse.json({ ok: true, members: [] });
    }

    const verified = await verifyAdminCaller(req, schoolId);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    const { data, error } = await verified.admin
      .from('school_memberships')
      .select('id, user_id, role, status, profiles(full_name, email)')
      .eq('school_id', schoolId)
      .eq('status', 'active')
      .neq('role', 'student')
      .neq('role', 'parent')
      .order('created_at', { ascending: true });

    if (error || !Array.isArray(data)) {
      return NextResponse.json(
        { ok: false, error: error?.message || 'Could not load school members.' },
        { status: 500 }
      );
    }

    const members = data.map((row) => {
      const rec = row as unknown as {
        id: string;
        user_id: string;
        role: UserRole;
        profiles?: { full_name?: string | null; email?: string | null } | null;
      };
      return {
        membershipId: rec.id,
        userId: rec.user_id,
        fullName: rec.profiles?.full_name || 'School Member',
        email: rec.profiles?.email || '',
        role: rec.role,
        isCurrentUser: rec.user_id === verified.callerUser.id,
      };
    });

    return NextResponse.json({ ok: true, members });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to load members.' },
      { status: 500 }
    );
  }
}

interface TransferAdminBody {
  schoolId?: string;
  action?: 'transfer' | 'promote' | 'demote';
  targetMembershipId?: string;
  targetEmail?: string;
  targetName?: string;
  tempPassword?: string;
  targetAdminRole?: UserRole;
  selfNewRole?: UserRole | 'keep_admin';
}

/**
 * POST /api/schools/transfer-admin
 * Strictly Admin-only endpoint to Transfer Admin Ownership, Add Co-Admin, or Demote a Co-Admin.
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as TransferAdminBody;
    const schoolId = (body.schoolId || '').trim();
    const action = body.action || 'transfer';

    if (!schoolId || schoolId.startsWith('demo-')) {
      return NextResponse.json(
        { ok: false, error: 'Live cloud school workspace is required to change admins.' },
        { status: 400 }
      );
    }

    const verified = await verifyAdminCaller(req, schoolId);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    const { admin, callerUser, callerMembershipId } = verified;

    // Fetch current active admins to guarantee we never orphan the school with 0 admins
    const { data: activeAdmins } = await admin
      .from('school_memberships')
      .select('id, user_id, role')
      .eq('school_id', schoolId)
      .eq('status', 'active')
      .in('role', ['super_admin', 'school_admin', 'principal']);

    const adminList = Array.isArray(activeAdmins) ? activeAdmins : [];

    // ---- ACTION 1: DEMOTE ANOTHER CO-ADMIN ----
    if (action === 'demote') {
      const targetMembershipId = (body.targetMembershipId || '').trim();
      if (!targetMembershipId) {
        return NextResponse.json({ ok: false, error: 'Target membership is required.' }, { status: 400 });
      }
      if (targetMembershipId === callerMembershipId) {
        return NextResponse.json(
          { ok: false, error: 'Use "Transfer Admin Ownership" to hand over your own admin role.' },
          { status: 400 }
        );
      }
      if (adminList.length <= 1) {
        return NextResponse.json(
          { ok: false, error: 'A school must always keep at least one active Admin.' },
          { status: 400 }
        );
      }

      const fallbackRole: UserRole =
        body.selfNewRole && body.selfNewRole !== 'keep_admin' && SELF_FALLBACK_ROLES.has(body.selfNewRole)
          ? body.selfNewRole
          : 'teacher';

      const { error: demoteErr } = await admin
        .from('school_memberships')
        .update({ role: fallbackRole })
        .eq('id', targetMembershipId)
        .eq('school_id', schoolId);

      if (demoteErr) {
        return NextResponse.json({ ok: false, error: demoteErr.message }, { status: 500 });
      }

      return NextResponse.json({
        ok: true,
        message: `Admin access revoked — member reassigned to ${fallbackRole}.`,
      });
    }

    // ---- ACTION 2 & 3: TRANSFER OWNERSHIP OR PROMOTE CO-ADMIN ----
    const nextAdminRole: UserRole =
      body.targetAdminRole && TARGET_ADMIN_ROLES.has(body.targetAdminRole)
        ? body.targetAdminRole
        : 'principal';

    let promotedUserId: string | null = null;
    let promotedLabel = (body.targetName || body.targetEmail || 'New Admin').trim();

    if (body.targetMembershipId) {
      // Promote an existing active school member
      const { data: existingMem, error: fetchErr } = await admin
        .from('school_memberships')
        .select('id, user_id, profiles(full_name, email)')
        .eq('id', body.targetMembershipId)
        .eq('school_id', schoolId)
        .maybeSingle();

      if (fetchErr || !existingMem) {
        return NextResponse.json({ ok: false, error: 'Selected member not found in this school.' }, { status: 404 });
      }
      if (existingMem.user_id === callerUser.id) {
        return NextResponse.json(
          { ok: false, error: 'You are already the active Admin of this school.' },
          { status: 400 }
        );
      }

      const { error: promoErr } = await admin
        .from('school_memberships')
        .update({ role: nextAdminRole, status: 'active' })
        .eq('id', existingMem.id)
        .eq('school_id', schoolId);

      if (promoErr) {
        return NextResponse.json({ ok: false, error: promoErr.message }, { status: 500 });
      }

      promotedUserId = String(existingMem.user_id);
      const prof = (existingMem as unknown as { profiles?: { full_name?: string; email?: string } | null }).profiles;
      promotedLabel = prof?.full_name || prof?.email || promotedLabel;
    } else {
      // Assign Admin by Email Address (existing user or create new instant account + invite)
      const cleanEmail = (body.targetEmail || '').trim().toLowerCase();
      const cleanName = (body.targetName || '').trim() || cleanEmail.split('@')[0] || 'New Principal';
      const tempPassword = (body.tempPassword || '').trim();

      if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return NextResponse.json(
          { ok: false, error: 'Please select an existing member or enter a valid email address.' },
          { status: 400 }
        );
      }
      if (callerUser.email && cleanEmail === callerUser.email.toLowerCase()) {
        return NextResponse.json(
          { ok: false, error: 'You are already the active Admin of this school.' },
          { status: 400 }
        );
      }

      // 1. Check if profile already exists
      const { data: existingProfile } = await admin
        .from('profiles')
        .select('id, full_name')
        .ilike('email', cleanEmail)
        .maybeSingle();

      if (existingProfile?.id) {
        promotedUserId = String(existingProfile.id);
        promotedLabel = existingProfile.full_name || cleanName;
      } else if (tempPassword.length >= 6) {
        // Create instant Auth account for the incoming Admin
        const { data: createdAuth, error: createErr } = await admin.auth.admin.createUser({
          email: cleanEmail,
          password: tempPassword,
          email_confirm: true,
          user_metadata: { full_name: cleanName },
        });
        if (createErr || !createdAuth?.user) {
          return NextResponse.json(
            {
              ok: false,
              error: createErr?.message || 'Could not create new admin account.',
            },
            { status: 400 }
          );
        }
        promotedUserId = createdAuth.user.id;
        promotedLabel = cleanName;
        await admin.from('profiles').upsert({
          id: promotedUserId,
          email: cleanEmail,
          full_name: cleanName,
        });
      } else {
        // Pre-approve Google OAuth invite via school_invites (if table exists)
        const { error: inviteErr } = await admin.from('school_invites').upsert(
          {
            school_id: schoolId,
            email: cleanEmail,
            role: nextAdminRole,
            status: 'pending',
            invited_by: callerUser.id,
          },
          { onConflict: 'school_id,email' }
        );
        if (inviteErr) {
          return NextResponse.json(
            {
              ok: false,
              error:
                'This email has not joined Aurora Pathshala yet. Provide a Temporary Password (6+ chars) to create their Admin login immediately.',
            },
            { status: 400 }
          );
        }
        return NextResponse.json({
          ok: true,
          pendingInvite: true,
          message: `Admin invitation pre-approved for ${cleanEmail}. Once they sign in with Google, they will automatically become ${nextAdminRole === 'principal' ? 'Principal' : 'School Admin'}. Your own Admin access was kept active until they sign in.`,
        });
      }

      // Upsert active admin membership for promotedUserId
      const { data: existingTargetMem } = await admin
        .from('school_memberships')
        .select('id')
        .eq('school_id', schoolId)
        .eq('user_id', promotedUserId)
        .maybeSingle();

      if (existingTargetMem?.id) {
        const { error: updErr } = await admin
          .from('school_memberships')
          .update({ role: nextAdminRole, status: 'active' })
          .eq('id', existingTargetMem.id);
        if (updErr) {
          return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });
        }
      } else {
        const { error: insErr } = await admin.from('school_memberships').insert({
          school_id: schoolId,
          user_id: promotedUserId,
          role: nextAdminRole,
          status: 'active',
        });
        if (insErr) {
          return NextResponse.json({ ok: false, error: insErr.message }, { status: 500 });
        }
      }
    }

    // If action === 'transfer' and caller chose to step down to Teacher / Accountant / Receptionist
    let steppedDownRole: UserRole | null = null;
    if (
      action === 'transfer' &&
      promotedUserId &&
      body.selfNewRole &&
      body.selfNewRole !== 'keep_admin' &&
      SELF_FALLBACK_ROLES.has(body.selfNewRole)
    ) {
      const { error: selfErr } = await admin
        .from('school_memberships')
        .update({ role: body.selfNewRole })
        .eq('id', callerMembershipId)
        .eq('school_id', schoolId);

      if (selfErr) {
        return NextResponse.json({ ok: false, error: selfErr.message }, { status: 500 });
      }
      steppedDownRole = body.selfNewRole;
    }

    return NextResponse.json({
      ok: true,
      steppedDownRole,
      message: steppedDownRole
        ? `Admin ownership transferred to ${promotedLabel}! Your role is now ${steppedDownRole}.`
        : `${promotedLabel} is now an active ${nextAdminRole === 'principal' ? 'Principal' : 'School Admin'} for this campus!`,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Admin transfer failed.' },
      { status: 500 }
    );
  }
}
