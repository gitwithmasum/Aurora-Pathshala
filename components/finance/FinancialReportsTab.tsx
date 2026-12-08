'use client';

import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Printer,
  Target,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import { SchoolSettings } from '@/types';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { CategoryBudget, FinanceTransaction } from './finance-store';

interface FinancialReportsTabProps {
  transactions: FinanceTransaction[];
  budgets: CategoryBudget[];
  schoolSettings: SchoolSettings;
  currentSession: string;
  onUpdateBudget: (category: string, nextLimit: number) => void;
}

export const FinancialReportsTab: React.FC<FinancialReportsTabProps> = ({
  transactions,
  budgets,
  schoolSettings,
  currentSession,
  onUpdateBudget,
}) => {
  const [editingCat, setEditingCat] = useState<string | null>(null);
  const [editingLimit, setEditingLimit] = useState<string>('');

  const treasury = useMemo(() => {
    const channels: Record<string, { inflow: number; outflow: number }> = {
      Bank: { inflow: 0, outflow: 0 },
      Cash: { inflow: 0, outflow: 0 },
      bKash: { inflow: 0, outflow: 0 },
      Nagad: { inflow: 0, outflow: 0 },
    };

    const spentByCategory: Record<string, number> = {};
    let totalIncome = 0;
    let totalExpense = 0;

    transactions.forEach((tx) => {
      if (tx.status === 'Rejected') return;
      if (!channels[tx.paymentMode]) channels[tx.paymentMode] = { inflow: 0, outflow: 0 };
      if (tx.type === 'income') {
        channels[tx.paymentMode].inflow += tx.amount;
        totalIncome += tx.amount;
      } else {
        channels[tx.paymentMode].outflow += tx.amount;
        totalExpense += tx.amount;
        spentByCategory[tx.category] = (spentByCategory[tx.category] || 0) + tx.amount;
      }
    });

    return {
      channels: Object.entries(channels).map(([name, vals]) => ({
        name,
        ...vals,
        net: vals.inflow - vals.outflow,
      })),
      spentByCategory,
      totalIncome,
      totalExpense,
      netSurplus: totalIncome - totalExpense,
    };
  }, [transactions]);

  const handleExportCSV = () => {
    const today = new Date().toISOString().slice(0, 10);
    const headers = ['Voucher Ref', 'Date', 'Type', 'Category', 'Description', 'Payee/Source', 'Channel', 'Status', 'Amount (BDT)'];
    const rows = transactions.map((t) => [
      t.ref,
      t.date,
      t.type.toUpperCase(),
      `"${t.category}"`,
      `"${t.title.replace(/"/g, '""')}"`,
      `"${t.payeeOrSource.replace(/"/g, '""')}"`,
      t.paymentMode,
      t.status,
      t.type === 'income' ? t.amount : -t.amount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `aurora-pathshala-ledger-${today}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handlePrintStatement = () => {
    const printBranding = loadAdminConfig().printBranding;
    const win = window.open('', '_blank', 'width=980,height=920');
    if (!win) {
      window.print();
      return;
    }

    const esc = (val: unknown) =>
      String(val ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
    const schoolAddress = schoolSettings.address || 'Dhaka, Bangladesh';
    const schoolEiin = schoolSettings.eiin || '134521';
    const logoUrl = schoolSettings.logoUrl || '';
    const statementNo = `FS-${new Date().getFullYear()}-${String(transactions.length).padStart(3, '0')}`;
    const issuedOn = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const surplusMarginPct =
      treasury.totalIncome > 0
        ? Math.round((treasury.netSurplus / treasury.totalIncome) * 100)
        : 0;
    const expenseRatioPct =
      treasury.totalIncome > 0
        ? Math.min(100, Math.round((treasury.totalExpense / treasury.totalIncome) * 100))
        : 0;
    const approvedCount = transactions.filter((t) => t.status === 'Approved').length;
    const pendingCount = transactions.filter((t) => t.status === 'Pending').length;

    const getChannelChip = (mode: string) => {
      if (mode === 'bKash')
        return `<span class="chip chip-bkash">bKash</span>`;
      if (mode === 'Nagad')
        return `<span class="chip chip-nagad">Nagad</span>`;
      if (mode === 'Bank')
        return `<span class="chip chip-bank">Bank</span>`;
      return `<span class="chip chip-cash">${esc(mode)}</span>`;
    };

    const getStatusBadge = (status: string) => {
      if (status === 'Approved')
        return `<span class="badge badge-ok">● Approved</span>`;
      if (status === 'Rejected')
        return `<span class="badge badge-bad">✕ Rejected</span>`;
      return `<span class="badge badge-pend">◐ Pending</span>`;
    };

    const txRows = transactions
      .map(
        (t, idx) => `
      <tr class="${idx % 2 === 1 ? 'alt' : ''}">
        <td class="mono ref-col">${esc(t.ref)}</td>
        <td class="mono date-col">${esc(t.date)}</td>
        <td>
          <div class="part-title">${esc(t.title)}</div>
          <div class="part-sub">${esc(t.payeeOrSource)}</div>
        </td>
        <td><span class="cat-pill">${esc(t.category)}</span></td>
        <td>${getChannelChip(t.paymentMode)}</td>
        <td>${getStatusBadge(t.status)}</td>
        <td class="amt-col ${t.type === 'income' ? 'amt-inc' : 'amt-exp'}">${
          t.type === 'income' ? '+' : '-'
        }৳${t.amount.toLocaleString()}</td>
      </tr>`
      )
      .join('');

    const signatureImgHtml = printBranding.signatureUrl
      ? `<img src="${esc(printBranding.signatureUrl)}" alt="Signature" class="sig-img" />`
      : `<div class="sig-script">${esc(printBranding.principalName || 'Principal')}</div>`;

    const logoHtml = logoUrl
      ? `<img src="${esc(logoUrl)}" alt="${esc(schoolName)}" class="brand-logo" />`
      : `<div class="brand-monogram">${esc(schoolName.slice(0, 2).toUpperCase())}</div>`;

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Financial Statement — ${esc(schoolName)}</title>
<style>
  @page { size: A4 portrait; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
  .sheet { width: 210mm; min-height: 297mm; margin: 0 auto; padding: 13mm 14mm 12mm; display: flex; flex-direction: column; justify-content: space-between; background: #ffffff; }

  /* Royal Emerald & Gold Futuristic Header */
  .hero {
    position: relative;
    border-radius: 16px;
    overflow: hidden;
    background: linear-gradient(135deg, #031f1e 0%, #073b3a 52%, #0b555a 100%);
    color: #ffffff;
    padding: 16px 20px 15px;
    margin-bottom: 14px;
    border: 1px solid #0f766e;
  }
  .hero-accent {
    position: absolute; top: 0; left: 0; right: 0; height: 4px;
    background: linear-gradient(90deg, #34d399 0%, #2dd4bf 50%, #fbbf24 100%);
  }
  .hero-row { display: flex; justify-content: space-between; align-items: center; gap: 14px; }
  .brand-wrap { display: flex; align-items: center; gap: 12px; min-width: 0; }
  .brand-logo { width: 46px; height: 46px; border-radius: 12px; object-fit: cover; border: 2px solid rgba(52,211,153,0.55); background: #ffffff; flex-shrink: 0; }
  .brand-monogram { width: 46px; height: 46px; border-radius: 12px; background: linear-gradient(135deg, #10b981, #06b6d4); border: 2px solid rgba(251,191,36,0.5); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 16px; color: #022c22; flex-shrink: 0; }
  .school-name { margin: 0; font-size: 18px; font-weight: 900; letter-spacing: -0.02em; color: #ffffff; }
  .school-meta { margin: 3px 0 0; font-size: 10px; color: #a7f3d0; font-weight: 600; }
  .doc-pill { text-align: right; flex-shrink: 0; }
  .doc-tag { display: inline-block; padding: 3px 10px; border-radius: 999px; background: rgba(251,191,36,0.18); border: 1px solid rgba(251,191,36,0.5); color: #fde68a; font-size: 9px; font-weight: 800; letter-spacing: 0.1em; text-transform: uppercase; }
  .doc-title { margin: 5px 0 2px; font-size: 14px; font-weight: 900; color: #ffffff; }
  .doc-sub { font-size: 9.5px; color: #cbd5e1; font-family: ui-monospace, monospace; }

  /* 4 Executive KPI Cards */
  .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px; }
  .kpi { border-radius: 13px; padding: 10px 12px; border: 1px solid #e2e8f0; background: #f8fafc; position: relative; overflow: hidden; }
  .kpi-rev { background: linear-gradient(135deg, #ecfdf5, #f0fdfa); border-color: #6ee7b7; }
  .kpi-exp { background: linear-gradient(135deg, #fff1f2, #fef2f2); border-color: #fda4af; }
  .kpi-net { background: linear-gradient(135deg, #f0f9ff, #ecfeff); border-color: #7dd3fc; }
  .kpi-mrg { background: linear-gradient(135deg, #fffbeb, #fefce8); border-color: #fcd34d; }
  .kpi-lbl { font-size: 8.5px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; color: #475569; }
  .kpi-val { margin-top: 4px; font-size: 15.5px; font-weight: 900; font-family: ui-monospace, SFMono-Regular, monospace; white-space: nowrap; }
  .kpi-note { margin-top: 2px; font-size: 8.5px; color: #64748b; font-weight: 600; }
  .c-em { color: #047857; }
  .c-rs { color: #be123c; }
  .c-tl { color: #0369a1; }
  .c-am { color: #b45309; }

  /* Treasury Ratio Bar */
  .ratio-box { border: 1px solid #e2e8f0; border-radius: 12px; padding: 9px 13px; background: #f8fafc; margin-bottom: 13px; }
  .ratio-top { display: flex; justify-content: space-between; align-items: center; font-size: 9.5px; font-weight: 700; color: #334155; margin-bottom: 6px; }
  .bar-track { width: 100%; height: 7px; border-radius: 999px; background: #e2e8f0; overflow: hidden; display: flex; }
  .bar-exp { background: linear-gradient(90deg, #f43f5e, #e11d48); height: 100%; }
  .bar-sur { background: linear-gradient(90deg, #10b981, #06b6d4); height: 100%; flex: 1; }

  /* Ledger Table */
  .table-card { border: 1px solid #cbd5e1; border-radius: 14px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; font-size: 10px; }
  thead tr { background: linear-gradient(90deg, #063837 0%, #0a4e53 100%); color: #ffffff; }
  th { padding: 8.5px 9px; text-align: left; font-size: 8.8px; font-weight: 800; letter-spacing: 0.06em; text-transform: uppercase; border-bottom: 2px solid #14b8a6; }
  td { padding: 8px 9px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; color: #0f172a; }
  tr.alt td { background: #f8fafc; }
  .mono { font-family: ui-monospace, SFMono-Regular, monospace; }
  .ref-col { font-weight: 800; color: #0f766e; font-size: 9.5px; white-space: nowrap; }
  .date-col { color: #475569; font-size: 9.5px; white-space: nowrap; }
  .part-title { font-weight: 800; color: #0f172a; font-size: 10px; line-height: 1.25; }
  .part-sub { font-size: 8.8px; color: #64748b; margin-top: 1.5px; }
  .cat-pill { display: inline-block; padding: 2px 7px; border-radius: 999px; background: #f1f5f9; border: 1px solid #cbd5e1; color: #334155; font-size: 8.8px; font-weight: 700; white-space: nowrap; }
  .chip { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 8.5px; font-weight: 800; white-space: nowrap; }
  .chip-bank { background: #e0f2fe; color: #0369a1; border: 1px solid #7dd3fc; }
  .chip-bkash { background: #fce7f3; color: #be185d; border: 1px solid #f9a8d4; }
  .chip-nagad { background: #ffedd5; color: #c2410c; border: 1px solid #fdba74; }
  .chip-cash { background: #ecfdf5; color: #047857; border: 1px solid #6ee7b7; }
  .badge { display: inline-block; padding: 2px 7px; border-radius: 999px; font-size: 8.5px; font-weight: 800; white-space: nowrap; }
  .badge-ok { background: #dcfce7; color: #166534; }
  .badge-pend { background: #fef3c7; color: #92400e; }
  .badge-bad { background: #ffe4e6; color: #9f1239; }
  .amt-col { text-align: right; font-family: ui-monospace, SFMono-Regular, monospace; font-weight: 900; font-size: 10.5px; white-space: nowrap; }
  .amt-inc { color: #047857; }
  .amt-exp { color: #be123c; }
  tfoot tr { background: linear-gradient(90deg, #ecfdf5, #f0f9ff); }
  tfoot td { padding: 9px; font-weight: 900; border-top: 2px solid #0f766e; border-bottom: none; font-size: 10.5px; }

  /* Signatures & Verification Footer */
  .bottom-block { margin-top: 22px; }
  .sig-row { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; padding: 0 10px; }
  .sig-box { text-align: center; min-width: 185px; }
  .sig-img { max-height: 36px; max-width: 140px; object-fit: contain; display: block; margin: 0 auto 4px; }
  .sig-script { font-family: 'Georgia', serif; font-style: italic; font-size: 14px; font-weight: 700; color: #0f766e; margin-bottom: 4px; min-height: 22px; }
  .sig-line { border-top: 1.5px solid #334155; padding-top: 5px; }
  .sig-name { font-size: 10.5px; font-weight: 900; color: #0f172a; }
  .sig-role { font-size: 9px; color: #64748b; font-weight: 600; }
  .verify-bar {
    margin-top: 14px;
    padding-top: 8px;
    border-top: 1px dashed #cbd5e1;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 8.5px;
    color: #64748b;
    font-weight: 600;
  }
</style></head><body>
  <div class="sheet">
    <div>
      <div class="hero">
        <div class="hero-accent"></div>
        <div class="hero-row">
          <div class="brand-wrap">
            ${logoHtml}
            <div>
              <h1 class="school-name">${esc(schoolName)}</h1>
              <p class="school-meta">${esc(schoolAddress)} • EIIN: ${esc(schoolEiin)}</p>
            </div>
          </div>
          <div class="doc-pill">
            <span class="doc-tag">Executive Audited Statement</span>
            <div class="doc-title">Financial Statement • Session ${esc(currentSession)}</div>
            <div class="doc-sub">Ref: ${statementNo} • Issued ${issuedOn}</div>
          </div>
        </div>
      </div>

      <div class="kpi-grid">
        <div class="kpi kpi-rev">
          <div class="kpi-lbl">Total Revenue</div>
          <div class="kpi-val c-em">৳${treasury.totalIncome.toLocaleString()}</div>
          <div class="kpi-note">Tuition, forms &amp; grants</div>
        </div>
        <div class="kpi kpi-exp">
          <div class="kpi-lbl">Operating Expenses</div>
          <div class="kpi-val c-rs">৳${treasury.totalExpense.toLocaleString()}</div>
          <div class="kpi-note">${expenseRatioPct}% of revenue spent</div>
        </div>
        <div class="kpi kpi-net">
          <div class="kpi-lbl">${treasury.netSurplus >= 0 ? 'Net Surplus' : 'Net Deficit'}</div>
          <div class="kpi-val c-tl">${treasury.netSurplus >= 0 ? '' : '-'}৳${Math.abs(treasury.netSurplus).toLocaleString()}</div>
          <div class="kpi-note">Reconciled treasury balance</div>
        </div>
        <div class="kpi kpi-mrg">
          <div class="kpi-lbl">Surplus Margin</div>
          <div class="kpi-val c-am">${surplusMarginPct}%</div>
          <div class="kpi-note">${approvedCount} Approved • ${pendingCount} Pending</div>
        </div>
      </div>

      <div class="ratio-box">
        <div class="ratio-top">
          <span>Treasury Allocation Bar — Operating Spend (${expenseRatioPct}%) vs Retained Surplus (${Math.max(0, 100 - expenseRatioPct)}%)</span>
          <span class="mono">${transactions.length} Ledger Entries</span>
        </div>
        <div class="bar-track">
          <div class="bar-exp" style="width:${expenseRatioPct}%"></div>
          <div class="bar-sur"></div>
        </div>
      </div>

      <div class="table-card">
        <table>
          <thead>
            <tr>
              <th>Voucher Ref</th>
              <th>Date</th>
              <th>Particulars &amp; Counterparty</th>
              <th>Category</th>
              <th>Channel</th>
              <th>Status</th>
              <th style="text-align:right;">Amount (BDT)</th>
            </tr>
          </thead>
          <tbody>
            ${
              txRows ||
              `<tr><td colspan="7" style="text-align:center;padding:18px;color:#64748b;">No ledger vouchers recorded for Session ${esc(currentSession)}.</td></tr>`
            }
          </tbody>
          <tfoot>
            <tr>
              <td colspan="4">GRAND TOTAL (${transactions.length} Vouchers) — Inflow ৳${treasury.totalIncome.toLocaleString()} • Outflow ৳${treasury.totalExpense.toLocaleString()}</td>
              <td colspan="3" style="text-align:right;font-family:ui-monospace,monospace;color:${treasury.netSurplus >= 0 ? '#047857' : '#be123c'};white-space:nowrap;">
                NET ${treasury.netSurplus >= 0 ? 'SURPLUS' : 'DEFICIT'}: ${treasury.netSurplus >= 0 ? '+' : '-'}৳${Math.abs(treasury.netSurplus).toLocaleString()}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>

    <div class="bottom-block">
      <div class="sig-row">
        <div class="sig-box">
          <div class="sig-script" style="color:#475569;">Verified</div>
          <div class="sig-line">
            <div class="sig-name">Accounts &amp; Finance Officer</div>
            <div class="sig-role">Prepared &amp; Reconciled</div>
          </div>
        </div>
        <div class="sig-box">
          ${signatureImgHtml}
          <div class="sig-line">
            <div class="sig-name">${esc(printBranding.principalName || 'Head of Institution')}</div>
            <div class="sig-role">${esc(printBranding.principalTitle || 'Principal & Head of Institution')}</div>
          </div>
        </div>
      </div>

      <div class="verify-bar">
        <span>AURORA PATHSHALA OS • INSTITUTIONAL FINANCIAL STATEMENT</span>
        <span>SESSION ${esc(currentSession)} • ${statementNo} • PRINTED ${issuedOn}</span>
      </div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 180); };</script>
</body></html>`);
    win.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* EXPORT & STATEMENT HEADER */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0">
            <FileSpreadsheet className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-black text-[var(--text-main)]">
              Financial Reports & Budget Tracker
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Monitor category budgets, treasury channel balances & export audit statements
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCSV}
            className="px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Ledger CSV</span>
          </button>

          <button
            type="button"
            onClick={handlePrintStatement}
            className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Print Statement (PDF)</span>
          </button>
        </div>
      </div>

      {/* BUDGET VS ACTUAL & TREASURY GRID */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (7 cols): INTERACTIVE BUDGET VS ACTUAL TRACKER */}
        <div className="xl:col-span-7 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5">
              <Target className="w-4 h-4 text-amber-400" />
              <h4 className="text-sm font-black text-[var(--text-main)]">
                Monthly Budget vs Actual Spend
              </h4>
            </div>
            <span className="text-[10.5px] text-[var(--text-muted)]">Click any limit to edit</span>
          </div>

          <div className="space-y-4 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
            {budgets.map((b) => {
              const spent = treasury.spentByCategory[b.category] || 0;
              const pct = b.monthlyLimit > 0 ? Math.round((spent / b.monthlyLimit) * 100) : 0;
              const clampedPct = Math.min(100, pct);
              const isOver = pct >= 95;
              const isWarn = pct >= 75 && pct < 95;
              const barColor = isOver
                ? 'bg-rose-500'
                : isWarn
                ? 'bg-amber-400'
                : 'bg-emerald-400';
              const textColor = isOver
                ? 'text-rose-400'
                : isWarn
                ? 'text-amber-400'
                : 'text-emerald-400';

              const isEditing = editingCat === b.category;

              return (
                <div
                  key={b.category}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[var(--text-main)]">{b.category}</span>
                      {isOver && (
                        <span className="inline-flex items-center gap-1 text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400">
                          <AlertTriangle className="w-2.5 h-2.5" />
                          <span>Near / Over Limit</span>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 font-mono">
                      <span className={`font-black ${textColor}`}>৳{spent.toLocaleString()}</span>
                      <span className="text-[var(--text-muted)]">/</span>
                      {isEditing ? (
                        <input
                          type="number"
                          min={1000}
                          step={5000}
                          autoFocus
                          value={editingLimit}
                          onChange={(e) => setEditingLimit(e.target.value)}
                          onBlur={() => {
                            const val = parseInt(editingLimit, 10);
                            if (!Number.isNaN(val) && val > 0) {
                              onUpdateBudget(b.category, val);
                            }
                            setEditingCat(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const val = parseInt(editingLimit, 10);
                              if (!Number.isNaN(val) && val > 0) {
                                onUpdateBudget(b.category, val);
                              }
                              setEditingCat(null);
                            } else if (e.key === 'Escape') {
                              setEditingCat(null);
                            }
                          }}
                          className="w-24 px-2 py-0.5 rounded-lg bg-black/20 text-cyan-400 font-bold text-right focus:outline-none focus:ring-1 focus:ring-cyan-400"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCat(b.category);
                            setEditingLimit(String(b.monthlyLimit));
                          }}
                          className="text-cyan-400 font-bold hover:underline"
                          title="Click to adjust monthly budget limit"
                        >
                          ৳{b.monthlyLimit.toLocaleString()}
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex-1 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ width: `${clampedPct}%` }}
                      />
                    </div>
                    <span className={`text-[10.5px] font-mono font-bold w-10 text-right ${textColor}`}>
                      {pct}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT (5 cols): TREASURY CHANNEL BALANCES */}
        <div className="xl:col-span-5 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <Wallet className="w-4 h-4 text-emerald-400" />
            <h4 className="text-sm font-black text-[var(--text-main)]">
              Treasury Balance by Channel
            </h4>
          </div>

          <div className="space-y-3.5">
            {treasury.channels.map((ch) => {
              const accent =
                ch.name === 'bKash'
                  ? 'border-pink-500/30 bg-pink-500/5 text-pink-400'
                  : ch.name === 'Nagad'
                  ? 'border-orange-500/30 bg-orange-500/5 text-orange-400'
                  : ch.name === 'Bank'
                  ? 'border-sky-500/30 bg-sky-500/5 text-sky-400'
                  : 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400';

              return (
                <div key={ch.name} className={`p-4 rounded-2xl border space-y-2 ${accent}`}>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black">{ch.name} Account</span>
                    <span className="text-sm font-black font-mono text-[var(--text-main)]">
                      {ch.net >= 0 ? '+' : '-'}৳{Math.abs(ch.net).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[10.5px] font-mono text-[var(--text-muted)]">
                    <span className="text-emerald-400">In: +৳{ch.inflow.toLocaleString()}</span>
                    <span className="text-rose-400">Out: -৳{ch.outflow.toLocaleString()}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
