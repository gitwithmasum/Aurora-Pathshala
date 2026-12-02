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
    const win = window.open('', '_blank', 'width=960,height=920');
    if (!win) {
      window.print();
      return;
    }

    const txRows = transactions
      .map(
        (t) => `
      <tr>
        <td style="font-family:monospace;">${t.ref}</td>
        <td>${t.date}</td>
        <td><strong>${t.title}</strong><div style="font-size:10px;color:#64748b;">${t.payeeOrSource}</div></td>
        <td>${t.category}</td>
        <td>${t.paymentMode}</td>
        <td>${t.status}</td>
        <td style="text-align:right;font-family:monospace;font-weight:800;color:${
          t.type === 'income' ? '#047857' : '#be123c'
        };">${t.type === 'income' ? '+' : '-'}৳${t.amount.toLocaleString()}</td>
      </tr>`
      )
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Financial Statement — ${schoolSettings.schoolName}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color:#0f172a; padding:28px; }
  .head { display:flex; justify-content:space-between; align-items:center; border-bottom:2px solid #087e83; padding-bottom:14px; margin-bottom:18px; }
  .kpis { display:grid; grid-template-columns:1fr 1fr 1fr; gap:14px; margin-bottom:20px; }
  .kpi { padding:12px 16px; border-radius:12px; border:1px solid #cbd5e1; background:#f8fafc; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; }
  th, td { border:1px solid #cbd5e1; padding:8px 10px; text-align:left; }
  th { background:#f1f5f9; font-weight:800; }
  .foot { display:flex; justify-content:space-between; margin-top:44px; }
  .sig { text-align:center; min-width:190px; border-top:1px solid #334155; padding-top:6px; font-size:11.5px; }
</style></head><body>
  <div class="head">
    <div><h1 style="margin:0;font-size:20px;">${schoolSettings.schoolName}</h1><p style="margin:3px 0 0;font-size:11px;color:#475569;">${schoolSettings.address} • EIIN: ${schoolSettings.eiin || '134521'}</p></div>
    <div style="text-align:right;"><div style="font-size:11px;font-weight:800;color:#087e83;text-transform:uppercase;">Financial Statement</div><div style="font-size:13px;font-weight:900;">Session ${currentSession}</div></div>
  </div>
  <div class="kpis">
    <div class="kpi"><div style="font-size:10px;color:#475569;">TOTAL REVENUE</div><div style="font-size:18px;font-weight:900;color:#047857;font-family:monospace;">৳${treasury.totalIncome.toLocaleString()}</div></div>
    <div class="kpi"><div style="font-size:10px;color:#475569;">OPERATING EXPENSES</div><div style="font-size:18px;font-weight:900;color:#be123c;font-family:monospace;">৳${treasury.totalExpense.toLocaleString()}</div></div>
    <div class="kpi"><div style="font-size:10px;color:#475569;">NET SURPLUS</div><div style="font-size:18px;font-weight:900;color:#087e83;font-family:monospace;">৳${treasury.netSurplus.toLocaleString()}</div></div>
  </div>
  <table>
    <thead><tr><th>Ref</th><th>Date</th><th>Particulars</th><th>Category</th><th>Channel</th><th>Status</th><th style="text-align:right;">Amount</th></tr></thead>
    <tbody>${txRows}</tbody>
  </table>
  <div class="foot">
    <div class="sig"><strong>Accounts Officer</strong><br /><span style="font-size:10px;color:#64748b;">Audited & Verified</span></div>
    <div class="sig"><strong>${printBranding.principalName}</strong><br /><span style="font-size:10px;color:#64748b;">${printBranding.principalTitle}</span></div>
  </div>
  <script>window.onload = () => { window.print(); };</script>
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
