import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { getRoleAccessSummary, getRoleBadgeLabel } from '@/lib/rbac';
import { UserRole } from '@/types';

export const runtime = 'nodejs';

interface StaffInvitePayload {
  schoolId?: string;
  schoolCode?: string;
  schoolName?: string;
  staffName?: string;
  designation?: string;
  department?: string;
  employeeId?: string;
  staffEmail?: string;
  staffRole?: string;
  createInstantAccount?: boolean;
  tempPassword?: string;
  sendEmail?: boolean;
  portalUrl?: string;
}

const ADMIN_CALLER_ROLES = new Set(['super_admin', 'school_admin', 'principal']);
const ASSIGNABLE_STAFF_ROLES = new Set<UserRole>([
  'teacher',
  'accountant',
  'receptionist',
  'librarian',
  'transport_manager',
  'principal',
  'school_admin',
]);

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildStaffInviteEmailHtml(params: {
  schoolName: string;
  schoolCode: string;
  staffName: string;
  designation: string;
  department: string;
  employeeId: string;
  staffEmail: string;
  roleLabel: string;
  roleSummary: string;
  tempPassword: string;
  accountCreated: boolean;
  portalUrl: string;
}): string {
  const sName = escapeHtml(params.schoolName);
  const sCode = escapeHtml(params.schoolCode);
  const name = escapeHtml(params.staffName);
  const metaLine = escapeHtml(
    [params.designation, params.department, params.employeeId].filter(Boolean).join(' • ')
  );
  const email = escapeHtml(params.staffEmail);
  const roleLabel = escapeHtml(params.roleLabel);
  const roleSummary = escapeHtml(params.roleSummary);
  const password = escapeHtml(params.tempPassword);
  const baseOrigin = params.portalUrl.replace(/\/+$/, '');
  const safePortalUrl = escapeHtml(baseOrigin);
  const brandLogoUrl = escapeHtml(`${baseOrigin}/logos/aurora_pathshala_brand.png`);

  const passwordRow =
    params.accountCreated && params.tempPassword
      ? `<tr>
          <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;border-top:1px solid rgba(148,163,184,0.14);">Temporary Password</td>
          <td style="padding:10px 0;text-align:right;border-top:1px solid rgba(148,163,184,0.14);">
            <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.42);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:900;letter-spacing:0.8px;color:#fbbf24;">${password}</span>
          </td>
        </tr>`
      : `<tr>
          <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;border-top:1px solid rgba(148,163,184,0.14);">Sign-In Method</td>
          <td style="padding:10px 0;text-align:right;border-top:1px solid rgba(148,163,184,0.14);">
            <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(16,185,129,0.15);border:1px solid rgba(16,185,129,0.4);font-size:12px;font-weight:800;color:#34d399;">Google Auto-Approve Ready</span>
          </td>
        </tr>`;

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${sName} — Staff Cloud Access Pass</title>
  </head>
  <body style="margin:0;padding:28px 14px;background-color:#030b11;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif;color:#e2f4ff;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;margin:0 auto;border-collapse:collapse;">
      <tr>
        <td>
          <div style="background:linear-gradient(160deg,#071b24 0%,#041219 55%,#071f28 100%);border-radius:28px;overflow:hidden;border:1px solid #155e75;box-shadow:0 24px 60px rgba(0,0,0,0.58);">
            <div style="height:4px;background:linear-gradient(90deg,#10b981 0%,#38bdf8 50%,#f59e0b 100%);"></div>

            <div style="padding:28px 28px 20px;text-align:center;border-bottom:1px solid rgba(16,185,129,0.18);">
              <img src="${brandLogoUrl}" alt="Aurora Pathshala" style="height:46px;width:auto;display:inline-block;margin-bottom:14px;" />
              <div>
                <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.38);font-size:10px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#34d399;">
                  AURORA PATHSHALA • STAFF ACCESS PASS
                </span>
              </div>
              <h1 style="margin:12px 0 4px;font-size:22px;font-weight:900;letter-spacing:-0.3px;color:#ffffff;">
                ${sName}
              </h1>
              <p style="margin:0;font-size:13px;color:#94a3b8;">
                Welcome to the faculty &amp; operations team, <strong style="color:#f8fafc;">${name}</strong>
              </p>
              ${
                metaLine
                  ? `<p style="margin:6px 0 0;font-size:11.5px;color:#38bdf8;font-weight:700;">${metaLine}</p>`
                  : ''
              }
            </div>

            <div style="padding:24px 28px 28px;">
              <!-- Role Scope Highlight -->
              <div style="background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);border-radius:18px;padding:14px 16px;margin:0 0 18px;text-align:center;">
                <div style="font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#34d399;">
                  ASSIGNED WORKSPACE ROLE
                </div>
                <div style="margin:4px 0 4px;font-size:16px;font-weight:900;color:#ffffff;">
                  ${roleLabel}
                </div>
                <div style="font-size:11.5px;color:#cbd5e1;line-height:1.5;">
                  ${roleSummary}
                </div>
              </div>

              <!-- Credential Matrix -->
              <div style="background:rgba(2,14,22,0.86);border:1px solid rgba(56,189,248,0.28);border-radius:20px;padding:18px 20px;margin:0 0 22px;">
                <div style="font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;color:#64748b;margin-bottom:10px;">
                  AUTHORIZED CLOUD CREDENTIALS
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;">School Code</td>
                    <td style="padding:10px 0;text-align:right;">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.35);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:14px;font-weight:900;letter-spacing:0.8px;color:#38bdf8;">${sCode}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;border-top:1px solid rgba(148,163,184,0.14);">Login Email</td>
                    <td style="padding:10px 0;text-align:right;border-top:1px solid rgba(148,163,184,0.14);">
                      <span style="font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:13px;font-weight:700;color:#f8fafc;">${email}</span>
                    </td>
                  </tr>
                  ${passwordRow}
                </table>
              </div>

              <!-- CTA Button -->
              <div style="text-align:center;margin:0 0 18px;">
                <a href="${safePortalUrl}" style="display:inline-block;background:linear-gradient(135deg,#10b981 0%,#0ea5e9 100%);color:#ffffff;text-decoration:none;font-weight:800;font-size:14px;letter-spacing:0.2px;padding:14px 32px;border-radius:999px;box-shadow:0 10px 26px rgba(16,185,129,0.34);">
                  Launch Staff Workspace &rarr;
                </a>
              </div>

              <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(148,163,184,0.12);border-radius:14px;padding:12px 14px;font-size:11.5px;color:#94a3b8;line-height:1.55;text-align:center;">
                <strong style="color:#e2e8f0;">Instant Onboarding:</strong> Sign in with <strong style="color:#34d399;">Google</strong> using <strong>${email}</strong> for 1-click auto-approval${
                  params.accountCreated
                    ? `, or sign in directly with your Email &amp; Temporary Password above.`
                    : '.'
                }<br/>
                <span style="color:#64748b;font-size:10.5px;">Portal Link: <a href="${safePortalUrl}" style="color:#38bdf8;text-decoration:none;">${safePortalUrl}</a></span>
              </div>
            </div>

            <div style="padding:14px 24px;background:rgba(0,0,0,0.28);border-top:1px solid rgba(148,163,184,0.12);text-align:center;font-size:10.5px;color:#64748b;">
              Change your password anytime in Aurora Annex • Powered by <strong style="color:#cbd5e1;">Aurora Pathshala OS</strong>
            </div>
          </div>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as StaffInvitePayload;
    const schoolId = (body.schoolId || '').trim();
    const schoolCode = (body.schoolCode || 'DVPS').trim().toUpperCase();
    const schoolName = (body.schoolName || 'Aurora Pathshala Campus').trim();
    const staffName = (body.staffName || '').trim();
    const designation = (body.designation || 'Faculty Member').trim();
    const department = (body.department || 'Academic').trim();
    const employeeId = (body.employeeId || '').trim().toUpperCase();
    const staffEmail = (body.staffEmail || '').trim().toLowerCase();
    const rawRole = (body.staffRole || 'teacher').trim().toLowerCase() as UserRole;
    const staffRole: UserRole = ASSIGNABLE_STAFF_ROLES.has(rawRole) ? rawRole : 'teacher';
    const createInstantAccount = body.createInstantAccount !== false;
    const tempPassword = (body.tempPassword || '').trim();
    const sendEmail = body.sendEmail !== false;
    const portalUrl = (body.portalUrl || 'https://aurora-pathshala.vercel.app').trim();

    if (!staffName || !staffEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffEmail)) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Staff full name and a valid email address are required to send a Cloud Invite.',
        },
        { status: 400 }
      );
    }

    if (createInstantAccount && tempPassword.length < 6) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Temporary password must be at least 6 characters when creating an instant account.',
        },
        { status: 400 }
      );
    }

    const baseOrigin = portalUrl.replace(/\/+$/, '');
    const roleLabel = getRoleBadgeLabel(staffRole);
    const roleSummary = getRoleAccessSummary(staffRole);

    const credentials = {
      schoolCode,
      staffName,
      designation,
      department,
      employeeId,
      staffEmail,
      staffRole,
      roleLabel,
      roleSummary,
      tempPassword: createInstantAccount ? tempPassword : '',
      portalUrl: baseOrigin,
    };

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || 'Aurora Pathshala <onboarding@resend.dev>';

    let inviteSaved = false;
    let accountCreated = false;
    let needsServiceRoleKey = false;
    let accountNote = '';

    // 1. Pre-approve Google OAuth invitation + optional Instant Supabase Auth Account
    if (!supabaseUrl || !serviceRoleKey) {
      needsServiceRoleKey = true;
      accountNote =
        'Add SUPABASE_SERVICE_ROLE_KEY in Vercel / .env.local to activate automatic cloud staff provisioning.';
    } else if (!schoolId || schoolId.startsWith('demo-')) {
      accountNote = 'Demo workspace active — sign in with a Cloud school to provision live staff accounts.';
    } else {
      const authHeader = req.headers.get('authorization') || '';
      const accessToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!accessToken) {
        return NextResponse.json(
          { ok: false, error: 'Missing admin session token. Please sign in again.' },
          { status: 401 }
        );
      }

      const adminClient = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: callerData, error: callerErr } = await adminClient.auth.getUser(accessToken);
      if (callerErr || !callerData?.user) {
        return NextResponse.json(
          { ok: false, error: 'Invalid or expired admin session.' },
          { status: 401 }
        );
      }

      const { data: memRow } = await adminClient
        .from('school_memberships')
        .select('role, status')
        .eq('user_id', callerData.user.id)
        .eq('school_id', schoolId)
        .eq('status', 'active')
        .maybeSingle();

      if (!memRow || !ADMIN_CALLER_ROLES.has(String(memRow.role))) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Only School Admins or the Principal can invite or provision staff roles.',
          },
          { status: 403 }
        );
      }

      // 1A. Always upsert pre-approved invitation for automatic Google OAuth activation
      const { error: invErr } = await adminClient.from('school_invitations').upsert(
        {
          school_id: schoolId,
          email: staffEmail,
          role: staffRole,
          invited_by: callerData.user.id,
          accepted: false,
        },
        { onConflict: 'school_id,email' }
      );

      if (!invErr) {
        inviteSaved = true;
      }

      // 1B. Optionally provision instant Supabase Auth account + active school_memberships row
      if (createInstantAccount && tempPassword.length >= 6) {
        let staffUserId: string | null = null;

        // Check existing profile by email first
        const { data: existingProfile } = await adminClient
          .from('profiles')
          .select('id')
          .ilike('email', staffEmail)
          .maybeSingle();

        if (existingProfile?.id) {
          const existingUserId = String(existingProfile.id);
          staffUserId = existingUserId;
          const { error: updErr } = await adminClient.auth.admin.updateUserById(existingUserId, {
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
              full_name: staffName,
              role: staffRole,
              employee_id: employeeId,
              designation,
              department,
              school_code: schoolCode,
            },
          });
          if (updErr) {
            return NextResponse.json(
              { ok: false, error: `Could not update existing staff login: ${updErr.message}` },
              { status: 500 }
            );
          }
        } else {
          const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
            email: staffEmail,
            password: tempPassword,
            email_confirm: true,
            user_metadata: {
              full_name: staffName,
              role: staffRole,
              employee_id: employeeId,
              designation,
              department,
              school_code: schoolCode,
            },
          });

          if (createErr) {
            // Email may already exist in auth.users without a profiles match
            const { data: listed } = await adminClient.auth.admin.listUsers({
              page: 1,
              perPage: 1000,
            });
            const matched = listed?.users?.find(
              (u) => u.email?.toLowerCase() === staffEmail
            );
            if (!matched) {
              return NextResponse.json(
                { ok: false, error: `Could not create staff account: ${createErr.message}` },
                { status: 500 }
              );
            }
            staffUserId = matched.id;
            await adminClient.auth.admin.updateUserById(staffUserId, {
              password: tempPassword,
              email_confirm: true,
              user_metadata: {
                full_name: staffName,
                role: staffRole,
                employee_id: employeeId,
                designation,
                department,
                school_code: schoolCode,
              },
            });
          } else {
            staffUserId = created.user?.id || null;
          }
        }

        if (staffUserId) {
          await adminClient.from('profiles').upsert(
            {
              id: staffUserId,
              email: staffEmail,
              full_name: staffName,
              default_school_id: schoolId,
            },
            { onConflict: 'id' }
          );

          await adminClient.from('school_memberships').upsert(
            {
              school_id: schoolId,
              user_id: staffUserId,
              role: staffRole,
              status: 'active',
            },
            { onConflict: 'school_id,user_id' }
          );

          // Mark invitation accepted since active membership is already live
          await adminClient
            .from('school_invitations')
            .update({ accepted: true })
            .eq('school_id', schoolId)
            .eq('email', staffEmail);

          accountCreated = true;
          accountNote = `Instant ${roleLabel} cloud account created & activated! Google OAuth & Email login are both ready.`;
        }
      } else if (inviteSaved) {
        accountNote = `Pre-approved ${roleLabel} invitation saved! Auto-activates as soon as ${staffEmail} signs in with Google.`;
      }
    }

    // 2. Send automated branded Staff Access Pass email via Resend
    let emailSent = false;
    let emailMode: 'resend' | 'manual_fallback' | 'skipped' = 'skipped';
    let emailNote = '';

    if (sendEmail && staffEmail) {
      if (resendApiKey) {
        try {
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendApiKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: resendFrom,
              to: [staffEmail],
              subject: `${schoolName} — Staff Cloud Access Pass (${roleLabel})`,
              html: buildStaffInviteEmailHtml({
                schoolName,
                schoolCode,
                staffName,
                designation,
                department,
                employeeId,
                staffEmail,
                roleLabel,
                roleSummary,
                tempPassword,
                accountCreated,
                portalUrl,
              }),
            }),
          });

          if (emailRes.ok) {
            emailSent = true;
            emailMode = 'resend';
            emailNote = `Staff Access Pass emailed automatically to ${staffEmail}.`;
          } else {
            const errBody = await emailRes.text();
            emailMode = 'manual_fallback';
            emailNote = `Auto-email returned an error (${errBody.slice(0, 120)}). Use 1-click Email or WhatsApp below.`;
          }
        } catch {
          emailMode = 'manual_fallback';
          emailNote = 'Could not reach email service. Use 1-click Email or WhatsApp share below.';
        }
      } else {
        emailMode = 'manual_fallback';
        emailNote = 'Use 1-click Email or WhatsApp share below to deliver credentials.';
      }
    }

    return NextResponse.json({
      ok: true,
      inviteSaved,
      accountCreated,
      needsServiceRoleKey,
      accountNote,
      emailSent,
      emailMode,
      emailNote,
      credentials,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
