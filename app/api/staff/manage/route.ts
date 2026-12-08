import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { UserRole } from '@/types';

export const runtime = 'nodejs';

const ADMIN_ROLES = new Set<string>(['super_admin', 'school_admin', 'principal']);
const ALLOWED_STAFF_PORTAL_ROLES = new Set<UserRole>([
  'teacher',
  'accountant',
  'receptionist',
  'principal',
  'school_admin',
]);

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
      error: 'Only an active School Admin or Principal can manage or delete staff accounts.',
    };
  }

  return {
    ok: true as const,
    admin,
    callerUser: userRes.user,
    callerMembershipId: String(membership.id),
  };
}

/**
 * GET /api/staff/manage?schoolId=<uuid>
 * Lists all Cloud Portal staff/teacher/admin accounts & pending invites for this school (Admin-only).
 */
export async function GET(req: NextRequest) {
  try {
    const schoolId = (req.nextUrl.searchParams.get('schoolId') || '').trim();
    if (!schoolId || schoolId.startsWith('demo-')) {
      return NextResponse.json({ ok: true, members: [], invites: [] });
    }

    const verified = await verifyAdminCaller(req, schoolId);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    const { data: memberRows, error: memErr } = await verified.admin
      .from('school_memberships')
      .select('id, user_id, role, status, created_at, profiles(full_name, email)')
      .eq('school_id', schoolId)
      .neq('role', 'student')
      .neq('role', 'parent')
      .order('created_at', { ascending: true });

    if (memErr) {
      return NextResponse.json(
        { ok: false, error: memErr.message || 'Could not load cloud staff accounts.' },
        { status: 500 }
      );
    }

    const members = (memberRows || []).map((row) => {
      const rec = row as unknown as {
        id: string;
        user_id: string;
        role: UserRole;
        status: string;
        created_at?: string;
        profiles?: { full_name?: string | null; email?: string | null } | null;
      };
      return {
        membershipId: rec.id,
        userId: rec.user_id,
        fullName: rec.profiles?.full_name || 'Staff Member',
        email: (rec.profiles?.email || '').toLowerCase(),
        role: rec.role,
        status: rec.status,
        joinedAt: rec.created_at ? rec.created_at.slice(0, 10) : '',
        isCurrentUser: rec.user_id === verified.callerUser.id,
      };
    });

    const { data: inviteRows } = await verified.admin
      .from('staff_invites')
      .select('id, email, full_name, role, designation, department, status, created_at')
      .eq('school_id', schoolId)
      .eq('status', 'pending')
      .order('created_at', { ascending: false });

    const invites = (inviteRows || []).map((inv) => ({
      inviteId: String(inv.id),
      email: String(inv.email || '').toLowerCase(),
      fullName: String(inv.full_name || 'Invited Staff'),
      role: String(inv.role || 'teacher') as UserRole,
      designation: String(inv.designation || ''),
      department: String(inv.department || ''),
      status: String(inv.status || 'pending'),
    }));

    return NextResponse.json({ ok: true, members, invites });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to load staff accounts.' },
      { status: 500 }
    );
  }
}

interface PatchStaffBody {
  schoolId?: string;
  membershipId?: string;
  email?: string;
  role?: UserRole;
  fullName?: string;
}

/**
 * PATCH /api/staff/manage
 * Admin/Principal updates a teacher or staff member's Cloud Portal role & display name.
 */
export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as PatchStaffBody;
    const schoolId = (body.schoolId || '').trim();
    const membershipId = (body.membershipId || '').trim();
    const email = (body.email || '').trim().toLowerCase();
    const nextRole = body.role;
    const nextFullName = (body.fullName || '').trim();

    if (!schoolId || schoolId.startsWith('demo-')) {
      return NextResponse.json({ ok: true, updated: false, message: 'Demo mode skipped.' });
    }

    const verified = await verifyAdminCaller(req, schoolId);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    if (nextRole && !ALLOWED_STAFF_PORTAL_ROLES.has(nextRole)) {
      return NextResponse.json({ ok: false, error: 'Unsupported staff portal role.' }, { status: 400 });
    }

    const { admin, callerUser } = verified;

    // Resolve target membership
    let targetMem: { id: string; user_id: string; role: string } | null = null;
    if (membershipId) {
      const { data } = await admin
        .from('school_memberships')
        .select('id, user_id, role')
        .eq('id', membershipId)
        .eq('school_id', schoolId)
        .maybeSingle();
      if (data) targetMem = data;
    } else if (email) {
      const { data: prof } = await admin
        .from('profiles')
        .select('id')
        .ilike('email', email)
        .maybeSingle();
      if (prof?.id) {
        const { data } = await admin
          .from('school_memberships')
          .select('id, user_id, role')
          .eq('school_id', schoolId)
          .eq('user_id', prof.id)
          .neq('role', 'student')
          .neq('role', 'parent')
          .maybeSingle();
        if (data) targetMem = data;
      }
    }

    if (!targetMem) {
      // Update pending invite role if one exists for this email
      if (email && nextRole) {
        await admin
          .from('staff_invites')
          .update({ role: nextRole, ...(nextFullName ? { full_name: nextFullName } : {}) })
          .eq('school_id', schoolId)
          .ilike('email', email);
      }
      return NextResponse.json({ ok: true, updated: false, message: 'No active portal login matched.' });
    }

    // Never leave the school with 0 active admins
    if (nextRole && ADMIN_ROLES.has(targetMem.role) && !ADMIN_ROLES.has(nextRole)) {
      const { data: activeAdmins } = await admin
        .from('school_memberships')
        .select('id')
        .eq('school_id', schoolId)
        .eq('status', 'active')
        .in('role', ['super_admin', 'school_admin', 'principal']);

      if ((activeAdmins?.length || 0) <= 1) {
        return NextResponse.json(
          {
            ok: false,
            error:
              'Cannot downgrade the last active Admin. Transfer Admin ownership from Aurora Annex first.',
          },
          { status: 400 }
        );
      }
      if (targetMem.user_id === callerUser.id) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Use Security & Password -> Change School Admin to step down from your own Admin role.',
          },
          { status: 400 }
        );
      }
    }

    if (nextRole) {
      const { error: updErr } = await admin
        .from('school_memberships')
        .update({ role: nextRole, status: 'active' })
        .eq('id', targetMem.id)
        .eq('school_id', schoolId);

      if (updErr) {
        return NextResponse.json({ ok: false, error: updErr.message }, { status: 500 });
      }
    }

    if (nextFullName) {
      await admin
        .from('profiles')
        .update({ full_name: nextFullName })
        .eq('id', targetMem.user_id);
    }

    return NextResponse.json({
      ok: true,
      updated: true,
      membershipId: targetMem.id,
      role: nextRole || targetMem.role,
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to update staff portal role.' },
      { status: 500 }
    );
  }
}

interface DeleteStaffBody {
  schoolId?: string;
  membershipId?: string;
  inviteId?: string;
  email?: string;
}

/**
 * DELETE /api/staff/manage
 * Strictly Admin/Principal-only endpoint to revoke & delete ANY Teacher, Accountant,
 * Front Desk, or Co-Staff member's cloud portal access and pending invites for this school.
 */
export async function DELETE(req: NextRequest) {
  try {
    const body = (await req.json()) as DeleteStaffBody;
    const schoolId = (body.schoolId || '').trim();
    const membershipId = (body.membershipId || '').trim();
    const inviteId = (body.inviteId || '').trim();
    const email = (body.email || '').trim().toLowerCase();

    if (!schoolId || schoolId.startsWith('demo-')) {
      return NextResponse.json({ ok: true, revokedMemberships: 0, revokedInvites: 0 });
    }

    const verified = await verifyAdminCaller(req, schoolId);
    if (!verified.ok) {
      return NextResponse.json({ ok: false, error: verified.error }, { status: verified.status });
    }

    const { admin, callerUser } = verified;
    let revokedMemberships = 0;
    let revokedInvites = 0;

    // 1. Delete specific pending invite if provided
    if (inviteId) {
      const { data: delInv } = await admin
        .from('staff_invites')
        .delete()
        .eq('id', inviteId)
        .eq('school_id', schoolId)
        .select('id');
      revokedInvites += delInv?.length || 0;
    }

    // 2. Delete pending invites matching email
    if (email) {
      const { data: delInvByEmail } = await admin
        .from('staff_invites')
        .delete()
        .eq('school_id', schoolId)
        .ilike('email', email)
        .select('id');
      revokedInvites += delInvByEmail?.length || 0;
    }

    // 3. Resolve target membership(s) to revoke
    const targets: { id: string; user_id: string; role: string }[] = [];

    if (membershipId) {
      const { data } = await admin
        .from('school_memberships')
        .select('id, user_id, role')
        .eq('id', membershipId)
        .eq('school_id', schoolId)
        .neq('role', 'student')
        .neq('role', 'parent')
        .maybeSingle();
      if (data) targets.push(data);
    } else if (email) {
      const { data: prof } = await admin
        .from('profiles')
        .select('id')
        .ilike('email', email)
        .maybeSingle();
      if (prof?.id) {
        const { data } = await admin
          .from('school_memberships')
          .select('id, user_id, role')
          .eq('school_id', schoolId)
          .eq('user_id', prof.id)
          .neq('role', 'student')
          .neq('role', 'parent');
        if (Array.isArray(data)) targets.push(...data);
      }
    }

    if (targets.length > 0) {
      // Guard against self-deletion or leaving 0 active admins
      const { data: activeAdmins } = await admin
        .from('school_memberships')
        .select('id, user_id')
        .eq('school_id', schoolId)
        .eq('status', 'active')
        .in('role', ['super_admin', 'school_admin', 'principal']);
      const adminCount = activeAdmins?.length || 0;

      for (const target of targets) {
        if (target.user_id === callerUser.id) {
          return NextResponse.json(
            {
              ok: false,
              error: 'You cannot delete your own active Admin account from Staff Management.',
            },
            { status: 400 }
          );
        }
        if (ADMIN_ROLES.has(target.role) && adminCount <= 1) {
          return NextResponse.json(
            {
              ok: false,
              error: 'Cannot remove the last active School Admin. Transfer admin ownership first.',
            },
            { status: 400 }
          );
        }

        const { error: delErr } = await admin
          .from('school_memberships')
          .delete()
          .eq('id', target.id)
          .eq('school_id', schoolId);

        if (delErr) {
          return NextResponse.json({ ok: false, error: delErr.message }, { status: 500 });
        }
        revokedMemberships += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      revokedMemberships,
      revokedInvites,
      message:
        revokedMemberships > 0 || revokedInvites > 0
          ? 'Staff record deleted & Cloud Portal access permanently revoked.'
          : 'Staff record deleted from directory.',
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err instanceof Error ? err.message : 'Failed to revoke staff portal access.' },
      { status: 500 }
    );
  }
}
