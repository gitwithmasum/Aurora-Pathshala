import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

interface FeeReceiptEmailPayload {
  schoolId?: string;
  schoolName?: string;
  schoolAddress?: string;
  schoolEiin?: string;
  recipientEmail?: string;
  studentName?: string;
  admissionNo?: string;
  classLabel?: string;
  medium?: string;
  receiptNo?: string;
  date?: string;
  month?: string;
  mode?: string;
  referenceNo?: string;
  items?: { head: string; amount: number }[];
  subtotal?: number;
  discount?: number;
  lateFine?: number;
  netPaid?: number;
  totalFee?: number;
  paidAmount?: number;
  remainingDue?: number;
  amountWords?: string;
  verifyUrl?: string;
  collectedBy?: string;
}

const FEE_DISPATCH_ROLES = new Set([
  'super_admin',
  'school_admin',
  'principal',
  'accountant',
  'receptionist',
]);

function esc(val: unknown): string {
  return String(val ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as FeeReceiptEmailPayload;
    const recipientEmail = (body.recipientEmail || '').trim().toLowerCase();
    const schoolId = (body.schoolId || '').trim();

    if (!recipientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail)) {
      return NextResponse.json(
        { ok: false, error: 'Please enter a valid student or guardian email address.' },
        { status: 400 }
      );
    }

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    const resendApiKey = process.env.RESEND_API_KEY;
    const resendFrom =
      process.env.RESEND_FROM_EMAIL || 'Aurora Pathshala <onboarding@resend.dev>';

    // Verify caller has fee-collection permission in live cloud workspace
    if (supabaseUrl && serviceRoleKey && schoolId && !schoolId.startsWith('demo-')) {
      const authHeader = req.headers.get('authorization') || '';
      const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      if (!token) {
        return NextResponse.json(
          { ok: false, error: 'Missing active session token. Please sign in again.' },
          { status: 401 }
        );
      }

      const admin = createClient(supabaseUrl, serviceRoleKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      });

      const { data: userRes, error: userErr } = await admin.auth.getUser(token);
      if (userErr || !userRes?.user) {
        return NextResponse.json({ ok: false, error: 'Invalid or expired session.' }, { status: 401 });
      }

      const { data: mem } = await admin
        .from('school_memberships')
        .select('role, status')
        .eq('school_id', schoolId)
        .eq('user_id', userRes.user.id)
        .eq('status', 'active')
        .maybeSingle();

      if (!mem || !FEE_DISPATCH_ROLES.has(String(mem.role))) {
        return NextResponse.json(
          { ok: false, error: 'Only Admin, Accountant, or Front Desk can email fee receipts.' },
          { status: 403 }
        );
      }
    }

    if (!resendApiKey) {
      return NextResponse.json(
        {
          ok: false,
          fallbackMailto: true,
          error: 'Cloud email service (RESEND_API_KEY) is not configured — use Open Email App below.',
        },
        { status: 503 }
      );
    }

    const schoolName = (body.schoolName || 'Aurora Pathshala').trim();
    const schoolAddress = (body.schoolAddress || 'Dhaka, Bangladesh').trim();
    const schoolEiin = (body.schoolEiin || '134521').trim();
    const receiptNo = (body.receiptNo || 'RCP-0000').trim();
    const items = Array.isArray(body.items) && body.items.length > 0
      ? body.items
      : [{ head: 'Tuition Fee', amount: Number(body.netPaid || 0) }];
    const discount = Number(body.discount || 0);
    const lateFine = Number(body.lateFine || 0);
    const netPaid = Number(body.netPaid || 0);
    const remainingDue = Number(body.remainingDue || 0);

    const rowsHtml = items
      .map(
        (it, idx) => `
      <tr style="background:${idx % 2 === 0 ? '#ffffff' : '#f8fafc'};">
        <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#64748b;font-weight:700;font-size:12px;">0${idx + 1}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;color:#0f172a;font-weight:700;font-size:12.5px;">${esc(it.head)}</td>
        <td style="padding:9px 12px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:800;color:#0f172a;font-size:12.5px;">৳${Number(it.amount || 0).toLocaleString()}</td>
      </tr>`
      )
      .join('');

    const html = `<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:20px;overflow:hidden;box-shadow:0 10px 30px rgba(15,23,42,0.08);">
      <div style="height:5px;background:linear-gradient(90deg,#10b981,#06b6d4,#f59e0b);"></div>
      <div style="background:linear-gradient(135deg,#042322 0%,#073d3d 55%,#0a4f55 100%);padding:22px 26px;color:#ffffff;">
        <div style="font-size:10px;font-weight:800;letter-spacing:1.2px;text-transform:uppercase;color:#fde68a;">OFFICIAL FEE MONEY RECEIPT</div>
        <h1 style="margin:6px 0 3px;font-size:20px;font-weight:900;color:#ffffff;">${esc(schoolName)}</h1>
        <div style="font-size:11.5px;color:#a7f3d0;">${esc(schoolAddress)} • EIIN: ${esc(schoolEiin)}</div>
        <div style="margin-top:12px;display:inline-block;padding:5px 12px;border-radius:999px;background:rgba(255,255,255,0.12);border:1px solid rgba(255,255,255,0.25);font-family:monospace;font-size:12px;font-weight:800;color:#5eead4;">
          Receipt #${esc(receiptNo)} • ${esc(body.date || '')}
        </div>
      </div>

      <div style="padding:22px 26px;">
        <div style="padding:14px 16px;border-radius:14px;background:#f0fdfa;border:1px solid #99f6e4;margin-bottom:16px;font-size:12.5px;line-height:1.6;">
          <div><span style="color:#64748b;">Student:</span> <strong style="color:#0f172a;">${esc(body.studentName)}</strong> (${esc(body.admissionNo)})</div>
          <div><span style="color:#64748b;">Class &amp; Medium:</span> <strong style="color:#0f766e;">${esc(body.classLabel)} • ${esc(body.medium || 'Bangla Medium')}</strong></div>
          <div><span style="color:#64748b;">Billing Term:</span> <strong>${esc(body.month || '')}</strong> • <span style="color:#64748b;">Payment Mode:</span> <strong>${esc(body.mode || 'Cash')}</strong>${body.referenceNo ? ` • Ref: <span style="font-family:monospace;">${esc(body.referenceNo)}</span>` : ''}</div>
        </div>

        <table style="width:100%;border-collapse:collapse;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;">
          <thead>
            <tr style="background:#064e3b;color:#ffffff;font-size:11px;text-transform:uppercase;">
              <th style="padding:9px 12px;text-align:left;width:44px;">SL</th>
              <th style="padding:9px 12px;text-align:left;">Fee Particulars</th>
              <th style="padding:9px 12px;text-align:right;width:120px;">Amount (BDT)</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml}
            ${
              discount > 0
                ? `<tr style="background:#f0fdf4;"><td colspan="2" style="padding:8px 12px;text-align:right;color:#15803d;font-weight:700;font-size:12px;">Scholarship / Waiver</td><td style="padding:8px 12px;text-align:right;font-family:monospace;font-weight:800;color:#15803d;">− ৳${discount.toLocaleString()}</td></tr>`
                : ''
            }
            ${
              lateFine > 0
                ? `<tr style="background:#fff1f2;"><td colspan="2" style="padding:8px 12px;text-align:right;color:#be123c;font-weight:700;font-size:12px;">Late Payment Fine</td><td style="padding:8px 12px;text-align:right;font-family:monospace;font-weight:800;color:#be123c;">+ ৳${lateFine.toLocaleString()}</td></tr>`
                : ''
            }
            <tr style="background:#042f2e;color:#ffffff;">
              <td colspan="2" style="padding:11px 12px;font-weight:900;font-size:13px;text-transform:uppercase;">Net Amount Paid</td>
              <td style="padding:11px 12px;text-align:right;font-family:monospace;font-weight:900;font-size:15px;color:#5eead4;">৳${netPaid.toLocaleString()}</td>
            </tr>
          </tbody>
        </table>

        ${
          body.amountWords
            ? `<div style="margin-top:12px;padding:10px 14px;border-radius:10px;background:#f8fafc;border:1px dashed #cbd5e1;font-size:11.5px;"><strong>In Words:</strong> ${esc(body.amountWords)}</div>`
            : ''
        }

        <div style="margin-top:14px;display:flex;justify-content:space-between;padding:12px 14px;border-radius:12px;background:${remainingDue > 0 ? '#fff1f2' : '#ecfdf5'};border:1px solid ${remainingDue > 0 ? '#fecdd3' : '#a7f3d0'};font-size:12.5px;">
          <span style="font-weight:700;color:${remainingDue > 0 ? '#be123c' : '#047857'};">Remaining Session Balance</span>
          <strong style="font-family:monospace;font-size:14px;color:${remainingDue > 0 ? '#be123c' : '#047857'};">৳${remainingDue.toLocaleString()}</strong>
        </div>

        ${
          body.verifyUrl
            ? `<div style="text-align:center;margin-top:18px;">
                <a href="${esc(body.verifyUrl)}" style="display:inline-block;padding:10px 22px;border-radius:999px;background:#0f766e;color:#ffffff;font-weight:800;font-size:12px;text-decoration:none;">Verify Receipt Online</a>
              </div>`
            : ''
        }

        <p style="margin-top:20px;padding-top:12px;border-top:1px dashed #cbd5e1;font-size:11px;color:#64748b;text-align:center;">
          Collected by <strong>${esc(body.collectedBy || 'Accounts Desk')}</strong> • Powered by Aurora Pathshala OS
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
        to: [recipientEmail],
        subject: `Fee Receipt ${receiptNo} — ${body.studentName || 'Student'} (${schoolName})`,
        html,
      }),
    });

    const resendJson = await resendRes.json().catch(() => ({}));
    if (!resendRes.ok) {
      const msg =
        (resendJson as { message?: string; error?: { message?: string } })?.message ||
        (resendJson as { error?: { message?: string } })?.error?.message ||
        'Email provider rejected delivery.';
      return NextResponse.json(
        { ok: false, fallbackMailto: true, error: msg },
        { status: 502 }
      );
    }

    return NextResponse.json({
      ok: true,
      sentTo: recipientEmail,
      message: `Official money receipt emailed to ${recipientEmail}.`,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        fallbackMailto: true,
        error: err instanceof Error ? err.message : 'Could not send receipt email.',
      },
      { status: 500 }
    );
  }
}
