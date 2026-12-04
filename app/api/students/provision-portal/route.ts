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
  const cls = escapeHtml(`Class ${params.studentClass} (${params.section})`);
  const sCode = escapeHtml(params.schoolCode);
  const admNo = escapeHtml(params.admissionNo);
  const pin = escapeHtml(params.portalPin);
  const url = escapeHtml(params.portalUrl);

  return `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f3f8fc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border-radius:20px;overflow:hidden;border:1px solid #dbe7f0;box-shadow:0 12px 32px rgba(4,27,34,0.08);">
      <div style="background:linear-gradient(135deg,#041b22 0%,#084b54 100%);padding:26px 28px;color:#ffffff;">
        <div style="font-size:11px;letter-spacing:1.4px;text-transform:uppercase;color:#67e8f9;font-weight:700;">Aurora Pathshala • Student Portal</div>
        <h1 style="margin:6px 0 0;font-size:21px;font-weight:800;">Welcome to ${sName}</h1>
        <p style="margin:6px 0 0;font-size:13px;color:#cbd5e1;">Your Student Portal account is active and ready to sign in anytime.</p>
      </div>
      <div style="padding:26px 28px;">
        <p style="margin:0 0 14px;font-size:14px;line-height:1.6;">
          Dear <strong>${stuName}</strong> (${cls}),<br/>
          Congratulations on your admission! Use the credentials below on the <strong>Student / Parent</strong> tab to access your Attendance, Exam Results, Digital Smart ID Card, and Fee Ledger:
        </p>
        <div style="background:#f0f9ff;border:1px solid #bae6fd;border-radius:14px;padding:16px 18px;margin:18px 0;">
          <table style="width:100%;border-collapse:collapse;font-size:13px;">
            <tr>
              <td style="padding:6px 0;color:#475569;font-weight:600;">School Code</td>
              <td style="padding:6px 0;text-align:right;font-family:monospace;font-size:15px;font-weight:800;color:#0369a1;">${sCode}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#475569;font-weight:600;border-top:1px solid #e0f2fe;">Student ID (Admission No)</td>
              <td style="padding:6px 0;text-align:right;font-family:monospace;font-size:15px;font-weight:800;color:#0f766e;border-top:1px solid #e0f2fe;">${admNo}</td>
            </tr>
            <tr>
              <td style="padding:6px 0;color:#475569;font-weight:600;border-top:1px solid #e0f2fe;">Portal Code / PIN</td>
              <td style="padding:6px 0;text-align:right;font-family:monospace;font-size:15px;font-weight:800;color:#b45309;border-top:1px solid #e0f2fe;">${pin}</td>
            </tr>
          </table>
        </div>
        <div style="text-align:center;margin:22px 0 12px;">
          <a href="${url}" style="display:inline-block;background:#0284c7;color:#ffffff;text-decoration:none;font-weight:700;font-size:13px;padding:12px 26px;border-radius:999px;">
            Open Student Portal →
          </a>
        </div>
        <p style="margin:14px 0 0;font-size:12px;color:#64748b;line-height:1.5;">
          Portal Link: <a href="${url}" style="color:#0284c7;">${url}</a><br/>
          Keep your Portal Code / PIN private. You can update your PIN anytime inside <strong>Aurora Annex → PIN &amp; Preferences</strong>.
        </p>
      </div>
    </div>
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

    const credentials = {
      schoolCode,
      admissionNo,
      portalPin,
      portalUrl,
      studentEmail,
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
