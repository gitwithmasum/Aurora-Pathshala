'use client';

import { FeeTransaction, SchoolSettings, Student } from '@/types';
import { buildRealQrSvgString, buildVerifyUrl } from '@/lib/qr-code';
import { formatBDPhoneForWhatsApp, numberToWordsBDT } from '@/components/fees/fees-store';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';

export interface ReceiptDispatchContext {
  student: Student;
  transaction: FeeTransaction;
  schoolSettings: SchoolSettings;
  currentSession: string;
  schoolCode: string;
  schoolId?: string;
}

export function buildReceiptPlainText(ctx: ReceiptDispatchContext): {
  subject: string;
  body: string;
  verifyUrl: string;
} {
  const { student, transaction, schoolSettings, currentSession, schoolCode } = ctx;
  const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
  const verifyUrl = buildVerifyUrl({
    type: 'receipt',
    schoolCode: schoolCode || 'DVPS',
    ref: transaction.receiptNo,
  });

  const lineItems =
    transaction.items && transaction.items.length > 0
      ? transaction.items
      : [{ head: `${transaction.feeType} (${transaction.month})`, amount: transaction.amount }];

  const itemsText = lineItems
    .map((it, idx) => `  ${idx + 1}. ${it.head}: ৳${it.amount.toLocaleString()}`)
    .join('\n');

  const lines = [
    `*${schoolName}* — Official Fee Receipt`,
    `Receipt No: *${transaction.receiptNo}*`,
    `Date: ${transaction.date} • Session ${currentSession}`,
    `Student: *${student.name}* (${student.admissionNo})`,
    `Class: Class ${student.class} (${student.section}) • Roll ${student.roll} • ${student.medium || 'Bangla Medium'}`,
    `Term: ${transaction.month}`,
    `Particulars:`,
    itemsText,
    transaction.discount ? `Waiver / Discount: -৳${transaction.discount.toLocaleString()}` : '',
    transaction.lateFine ? `Late Fine: +৳${transaction.lateFine.toLocaleString()}` : '',
    `Net Paid: *৳${transaction.paid.toLocaleString()}* (${transaction.mode})`,
    transaction.referenceNo ? `Trx / Ref ID: ${transaction.referenceNo}` : '',
    `Remaining Session Due: ৳${student.fees.balance.toLocaleString()}`,
    `Verify Online: ${verifyUrl}`,
    '',
    `Thank you for your payment!`,
  ]
    .filter(Boolean)
    .join('\n');

  return {
    subject: `Fee Receipt ${transaction.receiptNo} — ${student.name} (${schoolName})`,
    body: lines,
    verifyUrl,
  };
}

export function openWhatsAppReceipt(ctx: ReceiptDispatchContext): void {
  const { body } = buildReceiptPlainText(ctx);
  const phone = formatBDPhoneForWhatsApp(ctx.student.contact);
  const url = phone
    ? `https://wa.me/${phone}?text=${encodeURIComponent(body)}`
    : `https://wa.me/?text=${encodeURIComponent(body)}`;
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openMailtoReceipt(ctx: ReceiptDispatchContext, recipientEmail: string): void {
  const { subject, body } = buildReceiptPlainText(ctx);
  const cleanBody = body.replace(/\*/g, '');
  const mailtoUrl = `mailto:${encodeURIComponent(recipientEmail.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(cleanBody)}`;
  window.open(mailtoUrl, '_blank', 'noopener,noreferrer');
}

export async function sendReceiptEmailCloud(
  ctx: ReceiptDispatchContext,
  recipientEmail: string
): Promise<{ ok: boolean; message?: string; error?: string; fallbackMailto?: boolean }> {
  const { student, transaction, schoolSettings, schoolCode, schoolId } = ctx;
  const lineItems =
    transaction.items && transaction.items.length > 0
      ? transaction.items
      : [{ head: `${transaction.feeType} (${transaction.month})`, amount: transaction.amount }];
  const subtotal = lineItems.reduce((sum, it) => sum + it.amount, 0);
  const verifyUrl = buildVerifyUrl({
    type: 'receipt',
    schoolCode: schoolCode || 'DVPS',
    ref: transaction.receiptNo,
  });

  let token = '';
  const sb = getSupabaseBrowserClient();
  if (sb) {
    const { data } = await sb.auth.getSession();
    token = data.session?.access_token || '';
  }

  const res = await fetch('/api/fees/send-receipt', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      schoolId,
      schoolName: schoolSettings.schoolName || 'Aurora Pathshala',
      schoolAddress: schoolSettings.address || 'Dhaka, Bangladesh',
      schoolEiin: schoolSettings.eiin || '134521',
      recipientEmail: recipientEmail.trim(),
      studentName: student.name,
      admissionNo: student.admissionNo,
      classLabel: `Class ${student.class} (${student.section}) • Roll ${student.roll}`,
      medium: student.medium || 'Bangla Medium',
      receiptNo: transaction.receiptNo,
      date: transaction.date,
      month: transaction.month,
      mode: transaction.mode,
      referenceNo: transaction.referenceNo || '',
      items: lineItems,
      subtotal,
      discount: transaction.discount || 0,
      lateFine: transaction.lateFine || 0,
      netPaid: transaction.paid,
      totalFee: student.fees.totalFee,
      paidAmount: student.fees.paidAmount,
      remainingDue: student.fees.balance,
      amountWords: numberToWordsBDT(transaction.paid),
      verifyUrl,
      collectedBy: transaction.collectedBy || 'Accounts Desk',
    }),
  });

  const data = await res.json().catch(() => ({}));
  return {
    ok: Boolean(res.ok && data?.ok),
    message: data?.message,
    error: data?.error,
    fallbackMailto: Boolean(data?.fallbackMailto),
  };
}

/**
 * Prints an authentic, zero-chrome 80mm Thermal POS Slip (compatible with 80mm & 58mm thermal printers)
 */
export function printThermalPosSlip(ctx: ReceiptDispatchContext): void {
  const { student, transaction, schoolSettings, currentSession, schoolCode } = ctx;
  const win = window.open('', '_blank', 'width=420,height=740');
  if (!win) {
    alert('Please allow pop-ups in your browser to print the 80mm POS Slip.');
    return;
  }

  const esc = (v: unknown) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
  const schoolAddress = schoolSettings.address || 'Dhaka, Bangladesh';
  const schoolPhone = schoolSettings.phone || '';
  const schoolEiin = schoolSettings.eiin || '134521';
  const lineItems =
    transaction.items && transaction.items.length > 0
      ? transaction.items
      : [{ head: `${transaction.feeType}`, amount: transaction.amount }];
  const subtotal = lineItems.reduce((sum, it) => sum + it.amount, 0);
  const discount = transaction.discount || 0;
  const lateFine = transaction.lateFine || 0;
  const netPaid = transaction.paid;
  const verifyUrl = buildVerifyUrl({
    type: 'receipt',
    schoolCode: schoolCode || 'DVPS',
    ref: transaction.receiptNo,
  });
  const printedAt = new Date().toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const itemRowsHtml = lineItems
    .map(
      (it) => `
    <tr>
      <td class="it-name">${esc(it.head)}</td>
      <td class="it-amt">৳${it.amount.toLocaleString()}</td>
    </tr>`
    )
    .join('');

  win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>POS Slip — ${esc(transaction.receiptNo)}</title>
<style>
  @page { size: 80mm auto; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #000000; font-family: 'Courier New', ui-monospace, SFMono-Regular, monospace; }
  .slip { width: 76mm; margin: 0 auto; padding: 4mm 3mm 6mm; font-size: 10.5px; line-height: 1.38; }
  .center { text-align: center; }
  .school { font-size: 13.5px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.3px; margin: 0; }
  .sub { font-size: 9px; color: #334155; margin: 2px 0 0; }
  .tag { display: inline-block; margin-top: 5px; padding: 2px 8px; border: 1.5px solid #000; font-weight: 900; font-size: 9.5px; letter-spacing: 0.8px; }
  .dash { border: none; border-top: 1px dashed #334155; margin: 6px 0; }
  .solid { border: none; border-top: 1.5px solid #000; margin: 6px 0; }
  .kv { display: flex; justify-content: space-between; gap: 6px; font-size: 10px; }
  .kv b { font-weight: 900; }
  table { width: 100%; border-collapse: collapse; margin: 4px 0; }
  th { text-align: left; font-size: 9.5px; border-bottom: 1px solid #000; padding: 3px 0; text-transform: uppercase; }
  th.r { text-align: right; }
  .it-name { padding: 3px 0; font-size: 10px; }
  .it-amt { padding: 3px 0; text-align: right; font-weight: 800; white-space: nowrap; }
  .total-box { display: flex; justify-content: space-between; align-items: center; padding: 5px 4px; background: #0f172a; color: #ffffff; font-size: 12.5px; font-weight: 900; margin: 5px 0; }
  .bal-row { display: flex; justify-content: space-between; font-size: 10px; font-weight: 800; padding: 2px 0; }
  .qr-wrap { margin-top: 7px; text-align: center; }
  .qr-box { display: inline-block; padding: 3px; border: 1px solid #000; background: #fff; }
  .foot { margin-top: 6px; text-align: center; font-size: 8.8px; color: #334155; }
</style></head><body>
  <div class="slip">
    <div class="center">
      <div class="school">${esc(schoolName)}</div>
      <div class="sub">${esc(schoolAddress)}</div>
      <div class="sub">EIIN: ${esc(schoolEiin)}${schoolPhone ? ` • ${esc(schoolPhone)}` : ''}</div>
      <div class="tag">FEE COUNTER POS SLIP</div>
    </div>

    <hr class="dash" />
    <div class="kv"><span>Receipt:</span><b>${esc(transaction.receiptNo)}</b></div>
    <div class="kv"><span>Date / Time:</span><b>${esc(transaction.date)} ${printedAt}</b></div>
    <div class="kv"><span>Session / Term:</span><b>${esc(currentSession)} • ${esc(transaction.month)}</b></div>
    <hr class="dash" />

    <div class="kv"><span>Student:</span><b>${esc(student.name)}</b></div>
    <div class="kv"><span>ID / Roll:</span><b>${esc(student.admissionNo)} • #${esc(student.roll)}</b></div>
    <div class="kv"><span>Class / Sec:</span><b>Class ${esc(student.class)} (${esc(student.section)})</b></div>
    <div class="kv"><span>Medium:</span><b>${esc(student.medium || 'Bangla Medium')}</b></div>
    <hr class="dash" />

    <table>
      <thead>
        <tr><th>Fee Particulars</th><th class="r">BDT</th></tr>
      </thead>
      <tbody>
        ${itemRowsHtml}
      </tbody>
    </table>

    <hr class="dash" />
    <div class="kv"><span>Subtotal:</span><span>৳${subtotal.toLocaleString()}</span></div>
    ${discount > 0 ? `<div class="kv"><span>Waiver / Disc:</span><span>-৳${discount.toLocaleString()}</span></div>` : ''}
    ${lateFine > 0 ? `<div class="kv"><span>Late Fine:</span><span>+৳${lateFine.toLocaleString()}</span></div>` : ''}

    <div class="total-box">
      <span>NET PAID</span>
      <span>৳${netPaid.toLocaleString()}</span>
    </div>

    <div class="kv"><span>Channel:</span><b>${esc(transaction.mode)}</b></div>
    ${transaction.referenceNo ? `<div class="kv"><span>Trx / Ref:</span><b>${esc(transaction.referenceNo)}</b></div>` : ''}
    <hr class="dash" />
    <div class="bal-row"><span>Total Paid (Session):</span><span>৳${student.fees.paidAmount.toLocaleString()}</span></div>
    <div class="bal-row"><span>Remaining Due:</span><span>৳${student.fees.balance.toLocaleString()}</span></div>
    <div class="kv" style="margin-top:3px;"><span>Collected By:</span><span>${esc(transaction.collectedBy || 'Accounts Desk')}</span></div>

    <div class="qr-wrap">
      <div class="qr-box">${buildRealQrSvgString(verifyUrl, 74, '#000000', '#ffffff')}</div>
      <div style="font-size:8.5px;font-weight:800;margin-top:2px;">SCAN TO VERIFY RECEIPT</div>
    </div>

    <hr class="dash" />
    <div class="foot">
      <div>** PAID &amp; VERIFIED **</div>
      <div>Thank you! Keep this POS slip for records.</div>
      <div>Aurora Pathshala OS</div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 180); };</script>
</body></html>`);
  win.document.close();
}
