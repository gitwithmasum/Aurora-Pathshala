import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

interface ProvisionPayload {
  schoolId?: string;
  schoolCode?: string;
  schoolName?: string;
  studentName?: string;
  admissionNo?: string;
  studentClass?: string;
  section?: string;
  studentEmail?: string;
  portalPin?: string;
  sendEmail?: boolean;
  portalUrl?: string;
}

const STAFF_ROLES = new Set([
  'super_admin',
  'school_admin',
  'principal',
  'accountant',
  'teacher',
  'receptionist',
]);

function buildStudentAliasEmail(schoolCode: string, admissionNo: string): string {
  const cleanCode = schoolCode.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  const cleanAdm = admissionNo.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
  return `${cleanAdm}.${cleanCode}@student.aurorapathshala.local`;
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildWelcomeEmailHtml(params: {
  schoolName: string;
  studentName: string;
  studentClass: string;
  section: string;
  schoolCode: string;
  admissionNo: string;
  portalPin: string;
  portalUrl: string;
}): string {
  const sName = escapeHtml(params.schoolName);
  const stuName = escapeHtml(params.studentName);
  const cls = escapeHtml(`Class ${params.studentClass} • Section ${params.section}`);
  const sCode = escapeHtml(params.schoolCode);
  const admNo = escapeHtml(params.admissionNo);
  const pin = escapeHtml(params.portalPin);
  const baseOrigin = params.portalUrl.replace(/\/+$/, '').replace(/\/student.*$/i, '');
  const studentPortalUrl = `${baseOrigin}/student?code=${encodeURIComponent(
    params.schoolCode
  )}&id=${encodeURIComponent(params.admissionNo)}`;
  const safeStudentUrl = escapeHtml(studentPortalUrl);
  const brandLogoUrl = escapeHtml(`${baseOrigin}/logos/aurora_pathshala_brand.png`);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <title>${sName} — Student Portal Access Pass</title>
  </head>
  <body style="margin:0;padding:28px 14px;background-color:#030d14;font-family:-apple-system,BlinkMacSystemFont,'SF Pro Display','Segoe UI',Roboto,sans-serif;color:#e2f4ff;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;border-collapse:collapse;">
      <tr>
        <td>
          <!-- Outer Futuristic Glass Frame -->
          <div style="background:linear-gradient(160deg,#061c28 0%,#04131d 55%,#071f2c 100%);border-radius:28px;overflow:hidden;border:1px solid #164e63;box-shadow:0 24px 60px rgba(0,0,0,0.55);">
            <!-- Neon Aurora Top Hairline -->
            <div style="height:4px;background:linear-gradient(90deg,#38bdf8 0%,#10b981 50%,#f59e0b 100%);"></div>

            <!-- Brand Crest & Header -->
            <div style="padding:28px 28px 20px;text-align:center;border-bottom:1px solid rgba(56,189,248,0.16);">
              <img src="${brandLogoUrl}" alt="Aurora Pathshala" style="height:46px;width:auto;display:inline-block;margin-bottom:14px;" />
              <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.35);font-size:10px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#7dd3fc;">
                DIGITAL SCHOLAR ACCESS PASS
              </div>
              <h1 style="margin:12px 0 4px;font-size:22px;font-weight:900;letter-spacing:-0.3px;color:#ffffff;">
                ${sName}
              </h1>
              <p style="margin:0;font-size:13px;color:#94a3b8;">
                Welcome aboard, <strong style="color:#f8fafc;">${stuName}</strong> • <span style="color:#38bdf8;font-weight:700;">${cls}</span>
              </p>
            </div>

            <!-- Body & Neon Credential Matrix -->
            <div style="padding:24px 28px 28px;">
              <p style="margin:0 0 18px;font-size:13.5px;line-height:1.65;color:#cbd5e1;text-align:center;">
                Your private <strong style="color:#ffffff;">Student &amp; Parent Portal</strong> is now live. Sign in anytime to view your <span style="color:#34d399;font-weight:600;">Attendance</span>, <span style="color:#38bdf8;font-weight:600;">Exam Results &amp; GPA</span>, <span style="color:#fbbf24;font-weight:600;">Fee Receipts</span>, and <span style="color:#a78bfa;font-weight:600;">Smart Digital ID Card</span>.
              </p>

              <!-- 3-Row Futuristic Access Card -->
              <div style="background:rgba(2,14,22,0.85);border:1px solid rgba(56,189,248,0.28);border-radius:20px;padding:18px 20px;margin:0 0 22px;">
                <div style="font-size:10px;font-weight:800;letter-spacing:1.3px;text-transform:uppercase;color:#64748b;margin-bottom:10px;">
                  ENCRYPTED PORTAL CREDENTIALS
                </div>
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                  <tr>
                    <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;">School Code</td>
                    <td style="padding:10px 0;text-align:right;">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(56,189,248,0.14);border:1px solid rgba(56,189,248,0.35);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:15px;font-weight:900;letter-spacing:1px;color:#38bdf8;">${sCode}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;border-top:1px solid rgba(148,163,184,0.14);">Student ID</td>
                    <td style="padding:10px 0;text-align:right;border-top:1px solid rgba(148,163,184,0.14);">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(16,185,129,0.14);border:1px solid rgba(16,185,129,0.35);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:15px;font-weight:900;letter-spacing:1px;color:#34d399;">${admNo}</span>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:10px 0;font-size:12px;color:#94a3b8;font-weight:600;border-top:1px solid rgba(148,163,184,0.14);">Portal Code / PIN</td>
                    <td style="padding:10px 0;text-align:right;border-top:1px solid rgba(148,163,184,0.14);">
                      <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(245,158,11,0.15);border:1px solid rgba(245,158,11,0.4);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:15px;font-weight:900;letter-spacing:1px;color:#fbbf24;">${pin}</span>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Futuristic Primary CTA Button -->
              <div style="text-align:center;margin:0 0 18px;">
                <a href="${safeStudentUrl}" style="display:inline-block;background:linear-gradient(135deg,#0ea5e9 0%,#10b981 100%);color:#ffffff;text-decoration:none;font-weight:800;font-size:14px;letter-spacing:0.2px;padding:14px 32px;border-radius:999px;box-shadow:0 10px 26px rgba(14,165,233,0.35);">
                  Launch Student Portal &rarr;
                </a>
              </div>

              <div style="background:rgba(255,255,255,0.03);border:1px solid rgba(148,163,184,0.12);border-radius:14px;padding:12px 14px;font-size:11.5px;color:#94a3b8;line-height:1.55;text-align:center;">
                <strong style="color:#e2e8f0;">1-Tap Quick Entry:</strong> Opening the button above automatically fills your School Code &amp; Student ID — simply enter your Portal Code / PIN to sign in.<br/>
                <span style="color:#64748b;font-size:10.5px;">Direct Link: <a href="${safeStudentUrl}" style="color:#38bdf8;text-decoration:none;">${safeStudentUrl}</a></span>
              </div>
            </div>

            <!-- Footer -->
            <div style="padding:14px 24px;background:rgba(0,0,0,0.28);border-top:1px solid rgba(148,163,184,0.12);text-align:center;font-size:10.5px;color:#64748b;">
              Keep your Portal Code / PIN confidential • Powered by <strong style="color:#cbd5e1;">Aurora Pathshala OS</strong>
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
    const body = (await req.json()) as ProvisionPayload;
    const schoolId = (body.schoolId || '').trim();
    const schoolCode = (body.schoolCode || 'DVPS').trim().toUpperCase();
    const schoolName = (body.schoolName || 'Aurora Pathshala Campus').trim();
    const studentName = (body.studentName || '').trim();
    const admissionNo = (body.admissionNo || '').trim().toUpperCase();
    const studentClass = (body.studentClass || '10').trim();
    const section = (body.section || 'A').trim();
    const studentEmail = (body.studentEmail || '').trim();
    const portalPin = (body.portalPin || '').trim();
    const sendEmail = body.sendEmail !== false;
    const portalUrl = (body.portalUrl || 'https://aurora-pathshala.vercel.app').trim();

    if (!studentName || !admissionNo || portalPin.length < 6) {
      return NextResponse.json(
        {
          ok: false,
          error: 'Student name, Admission ID, and a Portal Code/PIN (min 6 chars) are required.',
        },
        { status: 400 }
      );
    }

    const baseOrigin = portalUrl.replace(/\/+$/, '').replace(/\/student.*$/i, '');
    const studentPortalLink = `${baseOrigin}/student?code=${encodeURIComponent(
      schoolCode
    )}&id=${encodeURIComponent(admissionNo)}`;

    const credentials = {
      schoolCode,
      admissionNo,
      portalPin,
      portalUrl: studentPortalLink,
      studentEmail,
      studentName,
      studentClass,
      section,
    };

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || 'Aurora Pathshala <onboarding@resend.dev>';

    let accountCreated = false;
    let accountNote = '';
    let needsServiceRoleKey = false;

    // 1. Provision real Student Auth account + Active School Membership via Supabase Admin API
    if (!supabaseUrl || !serviceRoleKey) {
      needsServiceRoleKey = true;
      accountNote =
        'Add SUPABASE_SERVICE_ROLE_KEY in Vercel / .env.local to activate automatic cloud Student Auth creation.';
    } else if (!schoolId || schoolId.startsWith('demo-')) {
      accountNote = 'Demo workspace active — sign in with a Cloud school to provision live accounts.';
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

      // Verify caller identity and confirm active staff/admin membership in this school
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

      if (!memRow || !STAFF_ROLES.has(String(memRow.role))) {
        return NextResponse.json(
          { ok: false, error: 'Only active School Admins or Staff can provision student portals.' },
          { status: 403 }
        );
      }

      const aliasEmail = buildStudentAliasEmail(schoolCode, admissionNo);

      // Check if membership already exists for this Admission ID in this school
      const { data: existingMembership } = await adminClient
        .from('school_memberships')
        .select('user_id')
        .eq('school_id', schoolId)
        .eq('linked_admission_no', admissionNo)
        .maybeSingle();

      let studentUserId: string | null = existingMembership?.user_id || null;

      if (studentUserId) {
        const { error: updErr } = await adminClient.auth.admin.updateUserById(studentUserId, {
          password: portalPin,
          email_confirm: true,
          user_metadata: {
            full_name: studentName,
            role: 'student',
            admission_no: admissionNo,
            school_code: schoolCode,
            personal_email: studentEmail,
          },
        });
        if (updErr) {
          return NextResponse.json(
            { ok: false, error: `Could not update student credentials: ${updErr.message}` },
            { status: 500 }
          );
        }
      } else {
        const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
          email: aliasEmail,
          password: portalPin,
          email_confirm: true,
          user_metadata: {
            full_name: studentName,
            role: 'student',
            admission_no: admissionNo,
            school_code: schoolCode,
            personal_email: studentEmail,
          },
        });

        if (createErr) {
          // If the alias email already exists in auth.users, look it up and reset password
          const { data: listed } = await adminClient.auth.admin.listUsers({ page: 1, perPage: 1000 });
          const matched = listed?.users?.find(
            (u) => u.email?.toLowerCase() === aliasEmail.toLowerCase()
          );
          if (!matched) {
            return NextResponse.json(
              { ok: false, error: `Could not create student account: ${createErr.message}` },
              { status: 500 }
            );
          }
          studentUserId = matched.id;
          await adminClient.auth.admin.updateUserById(studentUserId, {
            password: portalPin,
            email_confirm: true,
            user_metadata: {
              full_name: studentName,
              role: 'student',
              admission_no: admissionNo,
              school_code: schoolCode,
              personal_email: studentEmail,
            },
          });
        } else {
          studentUserId = created.user?.id || null;
        }
      }

      if (studentUserId) {
        // Ensure profile row exists with student's display name & real email (if provided)
        await adminClient.from('profiles').upsert(
          {
            id: studentUserId,
            email: studentEmail || aliasEmail,
            full_name: studentName,
          },
          { onConflict: 'id' }
        );

        // Link active Student membership to the school (instant login without pending wait)
        await adminClient.from('school_memberships').upsert(
          {
            user_id: studentUserId,
            school_id: schoolId,
            role: 'student',
            status: 'active',
            linked_admission_no: admissionNo,
          },
          { onConflict: 'user_id,school_id' }
        );

        accountCreated = true;
        accountNote = 'Instant Supabase Student Portal account created & activated!';
      }
    }

    // 2. Send automated branded Welcome Email via Resend API (when configured & studentEmail provided)
    let emailSent = false;
    let emailMode: 'resend' | 'manual_fallback' | 'skipped' = 'skipped';
    let emailNote = '';

    if (sendEmail && studentEmail) {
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
              to: [studentEmail],
              subject: `${schoolName} — Your Student Portal Login Details (${admissionNo})`,
              html: buildWelcomeEmailHtml({
                schoolName,
                studentName,
                studentClass,
                section,
                schoolCode,
                admissionNo,
                portalPin,
                portalUrl,
              }),
            }),
          });

          if (emailRes.ok) {
            emailSent = true;
            emailMode = 'resend';
            emailNote = `Portal credentials emailed automatically to ${studentEmail}.`;
          } else {
            const errBody = await emailRes.text();
            emailMode = 'manual_fallback';
            emailNote = `Auto-email provider returned an error (${errBody.slice(0, 120)}). Use 1-click Email/WhatsApp below.`;
          }
        } catch {
          emailMode = 'manual_fallback';
          emailNote = 'Could not reach email service. Use 1-click Email or WhatsApp share below.';
        }
      } else {
        emailMode = 'manual_fallback';
        emailNote =
          'Add RESEND_API_KEY for 100% automatic emails — or click "Send via Email / WhatsApp" below right now.';
      }
    }

    return NextResponse.json({
      ok: true,
      accountCreated,
      accountNote,
      needsServiceRoleKey,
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
