import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

interface BackupEmailPayload {
  mode?: 'test' | 'backup';
  schoolId?: string;
  schoolName?: string;
  schoolCode?: string;
  recipients?: string[];
  replyTo?: string;
  filename?: string;
  summaryText?: string;
  checksum?: string;
  envelopeJson?: string;
}

const ADMIN_ROLES = new Set(['super_admin', 'school_admin', 'principal']);

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as BackupEmailPayload;
    const mode = body.mode === 'test' ? 'test' : 'backup';
    const schoolId = (body.schoolId || '').trim();
    const schoolName = (body.schoolName || 'Aurora Pathshala Campus').trim();
    const schoolCode = (body.schoolCode || 'DVPS').trim().toUpperCase();
    const replyTo = (body.replyTo || '').trim();
    const rawRecipients = Array.isArray(body.recipients) ? body.recipients : [];
    const recipients = rawRecipients
      .map((r) => r.trim().toLowerCase())
      .filter((r) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(r));

    if (recipients.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Enter at least one valid recipient email address.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || 'Aurora Pathshala <onboarding@resend.dev>';

    // Verify caller is an active School Admin when in live cloud school
    if (supabaseUrl && serviceRoleKey && schoolId && !schoolId.startsWith('demo-')) {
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

      if (!memRow || !ADMIN_ROLES.has(String(memRow.role))) {
        return NextResponse.json(
          { ok: false, error: 'Only active School Admins or Principals can dispatch email backups.' },
          { status: 403 }
        );
      }
    }

    if (!resendApiKey) {
      return NextResponse.json(
        {
          ok: false,
          error: 'RESEND_API_KEY is not configured on the server.',
        },
        { status: 503 }
      );
    }

    const safeSchool = escapeHtml(schoolName);
    const safeCode = escapeHtml(schoolCode);
    const timestamp = new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dhaka' });

    if (mode === 'test') {
      const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#030d14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e2f4ff;">
    <div style="max-width:540px;margin:0 auto;background:#071d29;border:1px solid #164e63;border-radius:24px;overflow:hidden;">
      <div style="height:4px;background:linear-gradient(90deg,#10b981,#38bdf8,#8b5cf6);"></div>
      <div style="padding:26px;text-align:center;">
        <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(16,185,129,0.4);color:#34d399;font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;">EMAIL BACKUP TEST • VERIFIED</span>
        <h2 style="margin:14px 0 6px;color:#ffffff;font-size:20px;">${safeSchool}</h2>
        <p style="margin:0;color:#94a3b8;font-size:13px;">School Code: <strong style="color:#38bdf8;">${safeCode}</strong></p>
        <p style="margin:18px 0;color:#cbd5e1;font-size:13.5px;line-height:1.6;">
          Your automated encrypted email backup delivery is <strong style="color:#34d399;">connected and working</strong>. Whenever you click <strong>Email Backup Now</strong> or trigger daily backup, your AES-256 encrypted vault file will arrive safely in this inbox.
        </p>
        <div style="font-size:11px;color:#64748b;padding-top:14px;border-top:1px solid rgba(148,163,184,0.15);">
          Tested on ${escapeHtml(timestamp)} (BDT) • Aurora Pathshala OS
        </div>
      </div>
    </div>
  </body>
</html>`;

      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: resendFrom,
          to: recipients,
          ...(replyTo ? { reply_to: replyTo } : {}),
          subject: `${schoolName} — Backup Email Delivery Test Successful`,
          html,
        }),
      });

      if (!resendRes.ok) {
        const errText = await resendRes.text();
        const friendly =
          errText.includes('testing emails to your own email') || errText.includes('verify a domain')
            ? 'Resend sandbox mode only allows sending to your own Resend account email. Verify a custom domain in Resend (or enter your Resend owner email) to send to other recipients.'
            : `Email delivery failed: ${errText.slice(0, 160)}`;
        return NextResponse.json({ ok: false, error: friendly }, { status: 502 });
      }

      return NextResponse.json({
        ok: true,
        message: `Test email sent successfully to ${recipients.join(', ')}.`,
      });
    }

    // Mode === 'backup': attach real AES-256 encrypted `.json.enc` file
    const filename = (body.filename || `aurora_backup_${schoolCode.toLowerCase()}.json.enc`).trim();
    const envelopeJson = body.envelopeJson || '';
    const summaryText = escapeHtml(body.summaryText || 'Full encrypted institutional snapshot');
    const checksumShort = escapeHtml((body.checksum || '').slice(0, 16).toUpperCase());

    if (!envelopeJson) {
      return NextResponse.json(
        { ok: false, error: 'Missing encrypted backup payload to attach.' },
        { status: 400 }
      );
    }

    // Resend attachment limit guard (~15 MB safe base64 cap)
    const byteLen = Buffer.byteLength(envelopeJson, 'utf8');
    if (byteLen > 14 * 1024 * 1024) {
      return NextResponse.json(
        {
          ok: false,
          error:
            'Backup exceeds 14 MB email attachment limit. Use Google Drive Cloud Backup or Download Full Backup instead.',
        },
        { status: 413 }
      );
    }

    const attachmentBase64 = Buffer.from(envelopeJson, 'utf8').toString('base64');
    const sizeKb = (byteLen / 1024).toFixed(1);

    const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#030d14;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#e2f4ff;">
    <div style="max-width:560px;margin:0 auto;background:#071d29;border:1px solid #164e63;border-radius:26px;overflow:hidden;">
      <div style="height:4px;background:linear-gradient(90deg,#10b981,#0ea5e9,#8b5cf6);"></div>
      <div style="padding:26px;">
        <div style="text-align:center;margin-bottom:18px;">
          <span style="display:inline-block;padding:4px 12px;border-radius:999px;background:rgba(16,185,129,0.16);border:1px solid rgba(16,185,129,0.4);color:#34d399;font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;">AES-256 ENCRYPTED BACKUP VAULT</span>
          <h2 style="margin:12px 0 4px;color:#ffffff;font-size:21px;">${safeSchool}</h2>
          <p style="margin:0;color:#94a3b8;font-size:12.5px;">School Code: <strong style="color:#38bdf8;">${safeCode}</strong> • ${escapeHtml(timestamp)} (BDT)</p>
        </div>

        <div style="background:rgba(2,14,22,0.85);border:1px solid rgba(56,189,248,0.28);border-radius:18px;padding:16px 18px;font-size:12.5px;line-height:1.7;">
          <div><strong style="color:#94a3b8;">Attachment:</strong> <span style="font-family:monospace;color:#38bdf8;">${escapeHtml(filename)}</span></div>
          <div><strong style="color:#94a3b8;">Encrypted Size:</strong> <span style="font-family:monospace;color:#34d399;">${sizeKb} KB (AES-256-GCM)</span></div>
          ${checksumShort ? `<div><strong style="color:#94a3b8;">SHA-256 Seal:</strong> <span style="font-family:monospace;color:#fbbf24;">${checksumShort}...</span></div>` : ''}
          <div><strong style="color:#94a3b8;">Contents:</strong> <span style="color:#f8fafc;">${summaryText}</span></div>
        </div>

        <p style="margin:16px 0 0;color:#94a3b8;font-size:12px;line-height:1.6;text-align:center;">
          To restore on a new device, upload the attached <strong style="color:#e2e8f0;">.json.enc</strong> file together with your separate <strong style="color:#fbbf24;">Recovery Key (.key)</strong> inside <em>Admin Settings &rarr; Backup &amp; Audit</em>.
        </p>
      </div>
    </div>
  </body>
</html>`;

    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: resendFrom,
        to: recipients,
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject: `${schoolName} — Encrypted Cloud Backup (${filename})`,
        html,
        attachments: [
          {
            filename,
            content: attachmentBase64,
          },
        ],
      }),
    });

    if (!resendRes.ok) {
      const errText = await resendRes.text();
      const friendly =
        errText.includes('testing emails to your own email') || errText.includes('verify a domain')
          ? 'Resend sandbox mode only allows sending to your own Resend account email. Verify a custom domain in Resend (or enter your Resend owner email) to email other recipients.'
          : `Backup email failed: ${errText.slice(0, 160)}`;
      return NextResponse.json({ ok: false, error: friendly }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      message: `Encrypted backup (${sizeKb} KB) emailed to ${recipients.join(', ')}.`,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unexpected server error';
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
