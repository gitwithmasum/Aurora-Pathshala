'use client';

import React, { useMemo } from 'react';
import { TrendingUp, ArrowUpRight, ArrowDownRight, PieChart } from 'lucide-react';
import { FinanceTransaction } from './finance-store';

interface IncomeExpenseTabProps {
  transactions: FinanceTransaction[];
  currentSession: string;
}

export const IncomeExpenseTab: React.FC<IncomeExpenseTabProps> = ({
  transactions,
  currentSession,
}) => {
  const analytics = useMemo(() => {
    const revByCat: Record<string, number> = {};
    const expByCat: Record<string, number> = {};
    let currentIncome = 0;
    let currentExpense = 0;

    transactions.forEach((tx) => {
      if (tx.status === 'Rejected') return;
      if (tx.type === 'income') {
        currentIncome += tx.amount;
        revByCat[tx.category] = (revByCat[tx.category] || 0) + tx.amount;
      } else {
        currentExpense += tx.amount;
        expByCat[tx.category] = (expByCat[tx.category] || 0) + tx.amount;
      }
    });

    // 6-Month Institutional Trend (Current month reflects live ledger totals!)
    const monthlySeries = [
      { month: 'Nov', income: 1480000, expense: 910000 },
      { month: 'Dec', income: 1390000, expense: 980000 },
      { month: 'Jan', income: 1720000, expense: 940000 },
      { month: 'Feb', income: 1560000, expense: 895000 },
      { month: 'Mar', income: 1640000, expense: 930000 },
      {
        month: 'Apr (Live)',
        income: Math.max(100000, currentIncome),
        expense: Math.max(50000, currentExpense),
      },
    ];

    const maxBar = Math.max(
      ...monthlySeries.flatMap((m) => [m.income, m.expense]),
      1
    );

    const surplusRatio =
      currentIncome > 0
        ? Math.round(((currentIncome - currentExpense) / currentIncome) * 100)
        : 0;

    return {
      monthlySeries,
      maxBar,
      currentIncome,
      currentExpense,
      surplusRatio,
      topRevenue: Object.entries(revByCat)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
      topExpense: Object.entries(expByCat)
        .map(([name, amount]) => ({ name, amount }))
        .sort((a, b) => b.amount - a.amount),
    };
  }, [transactions]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 6-MONTH PAIRED BAR CHART + SURPLUS HEALTH */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
        {/* Paired Income vs Expense Bar Chart (8 cols) */}
        <div className="xl:col-span-8 glass-panel rounded-3xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-full bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center text-cyan-400">
                <TrendingUp className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-black text-[var(--text-main)]">
                  6-Month Cash Flow — Income vs Expense
                </h3>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Session {currentSession} • BDT (৳) Institutional Comparison
                </p>
              </div>
            </div>

            <div className="flex items-center gap-4 text-[11px] font-bold">
              <span className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Income</span>
              </span>
              <span className="flex items-center gap-1.5 text-rose-400">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-400" />
                <span>Expense</span>
              </span>
            </div>
          </div>

          {/* Chart Bars */}
          <div className="h-60 flex items-end justify-between gap-3 sm:gap-5 pt-6 pb-2">
            {analytics.monthlySeries.map((m) => {
              const incH = Math.max(8, Math.round((m.income / analytics.maxBar) * 100));
              const expH = Math.max(8, Math.round((m.expense / analytics.maxBar) * 100));
              return (
                <div key={m.month} className="flex-1 flex flex-col items-center group">
                  <div className="text-[9.5px] font-mono font-bold text-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity mb-1.5 whitespace-nowrap">
                    +৳{((m.income - m.expense) / 100000).toFixed(1)}L net
                  </div>
                  <div className="w-full h-44 flex items-end justify-center gap-1.5 px-1">
                    <div
                      className="w-1/2 max-w-[26px] rounded-t-xl bg-gradient-to-t from-emerald-600 to-emerald-400 transition-all duration-500 group-hover:brightness-125"
                      style={{ height: `${incH}%` }}
                      title={`Income: ৳${m.income.toLocaleString()}`}
                    />
                    <div
                      className="w-1/2 max-w-[26px] rounded-t-xl bg-gradient-to-t from-rose-600 to-rose-400 transition-all duration-500 group-hover:brightness-125"
                      style={{ height: `${expH}%` }}
                      title={`Expense: ৳${m.expense.toLocaleString()}`}
                    />
                  </div>
                  <span className="text-[11px] font-bold text-[var(--text-muted)] group-hover:text-[var(--text-main)] mt-2.5 whitespace-nowrap">
                    {m.month}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fiscal Surplus Health Card (4 cols) */}
        <div className="xl:col-span-4 glass-panel rounded-3xl p-6 flex flex-col justify-between space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
            <PieChart className="w-4 h-4 text-emerald-400" />
            <h4 className="text-sm font-black text-[var(--text-main)]">Fiscal Health Ratio</h4>
          </div>

          <div className="flex flex-col items-center justify-center py-3">
            <div className="w-36 h-36 rounded-full p-2.5 bg-gradient-to-tr from-emerald-500/20 via-cyan-500/20 to-sky-500/20 border-2 border-emerald-400/40 flex items-center justify-center shadow-xl">
              <div className="w-full h-full rounded-full bg-[var(--bg-card-solid)] flex flex-col items-center justify-center">
                <span className="text-3xl font-black font-mono text-emerald-400">
                  {analytics.surplusRatio}%
                </span>
                <span className="text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider mt-0.5">
                  Surplus Margin
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-2 text-xs pt-3 border-t border-[var(--border-subtle)]">
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Live Inflow</span>
              <strong className="font-mono text-emerald-400">
                ৳{analytics.currentIncome.toLocaleString()}
              </strong>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-muted)]">Live Outflow</span>
              <strong className="font-mono text-rose-400">
                ৳{analytics.currentExpense.toLocaleString()}
              </strong>
            </div>
            <div className="flex justify-between pt-1.5 border-t border-[var(--border-subtle)]">
              <span className="font-bold text-[var(--text-main)]">Net Position</span>
              <strong className="font-mono text-cyan-400">
                ৳{(analytics.currentIncome - analytics.currentExpense).toLocaleString()}
              </strong>
            </div>
          </div>
        </div>
      </div>

      {/* SIDE-BY-SIDE TOP REVENUE VS TOP EXPENSE HEADS */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h4 className="text-sm font-black text-emerald-400 flex items-center gap-2">
              <ArrowUpRight className="w-4 h-4" />
              <span>Revenue Sources Breakdown</span>
            </h4>
            <span className="text-xs font-mono font-bold text-emerald-400">
              ৳{analytics.currentIncome.toLocaleString()}
            </span>
          </div>

          <div className="space-y-3.5">
            {analytics.topRevenue.map((item) => {
              const pct =
                analytics.currentIncome > 0
                  ? Math.round((item.amount / analytics.currentIncome) * 100)
                  : 0;
              return (
                <div key={item.name} className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-[var(--text-main)]">{item.name}</span>
                    <span className="font-mono font-bold text-emerald-400">
                      ৳{item.amount.toLocaleString()}{' '}
                      <span className="text-[10px] text-[var(--text-muted)]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-emerald-400" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h4 className="text-sm font-black text-rose-400 flex items-center gap-2">
              <ArrowDownRight className="w-4 h-4" />
              <span>Operating Expense Heads</span>
            </h4>
            <span className="text-xs font-mono font-bold text-rose-400">
              ৳{analytics.currentExpense.toLocaleString()}
            </span>
          </div>

          <div className="space-y-3.5">
            {analytics.topExpense.map((item) => {
              const pct =
                analytics.currentExpense > 0
                  ? Math.round((item.amount / analytics.currentExpense) * 100)
                  : 0;
              return (
                <div key={item.name} className="space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="font-bold text-[var(--text-main)]">{item.name}</span>
                    <span className="font-mono font-bold text-rose-400">
                      ৳{item.amount.toLocaleString()}{' '}
                      <span className="text-[10px] text-[var(--text-muted)]">({pct}%)</span>
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className="h-full rounded-full bg-rose-400" style={{ width: `${pct}%` }} />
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
