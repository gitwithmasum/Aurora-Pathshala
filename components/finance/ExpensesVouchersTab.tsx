'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  Clock,
  Printer,
  Edit3,
  Trash2,
  Paperclip,
  RefreshCw,
} from 'lucide-react';
import { FinanceTransaction } from './finance-store';
import { GlassSelect } from '@/components/ui/GlassSelect';

interface ExpensesVouchersTabProps {
  transactions: FinanceTransaction[];
  onEditTx: (tx: FinanceTransaction) => void;
  onDeleteTx: (id: string) => void;
  onToggleApproval: (id: string) => void;
  onPrintTx: (tx: FinanceTransaction) => void;
  onSyncPayroll: () => void;
  syncNotice: string | null;
}

function getChannelBadge(mode: FinanceTransaction['paymentMode']): string {
  switch (mode) {
    case 'bKash':
      return 'bg-pink-500/15 text-pink-400 border-pink-500/30';
    case 'Nagad':
      return 'bg-orange-500/15 text-orange-400 border-orange-500/30';
    case 'Bank':
      return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
    default:
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  }
}

export const ExpensesVouchersTab: React.FC<ExpensesVouchersTabProps> = ({
  transactions,
  onEditTx,
  onDeleteTx,
  onToggleApproval,
  onPrintTx,
  onSyncPayroll,
  syncNotice,
}) => {
  const [filterType, setFilterType] = useState<'All' | 'expense' | 'income' | 'Pending'>('All');
  const [channelFilter, setChannelFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return transactions
      .filter((tx) => {
        if (filterType === 'Pending') return tx.status === 'Pending';
        if (filterType === 'expense') return tx.type === 'expense';
        if (filterType === 'income') return tx.type === 'income';
        return true;
      })
      .filter((tx) => (channelFilter === 'All' ? true : tx.paymentMode === channelFilter))
      .filter((tx) => {
        if (!q) return true;
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.ref.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          tx.payeeOrSource.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, filterType, channelFilter, searchQuery]);

  const pendingCount = useMemo(
    () => transactions.filter((t) => t.status === 'Pending').length,
    [transactions]
  );

  return (
    <div className="space-y-6 animate-fade-in">
      {/* AIRY FILTER, SEARCH & PAYROLL SYNC BAR */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Type Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto ios-scroll pb-1">
            {[
              { id: 'All' as const, label: 'All Entries' },
              { id: 'expense' as const, label: 'Expenses' },
              { id: 'income' as const, label: 'Income' },
              { id: 'Pending' as const, label: `Pending (${pendingCount})` },
            ].map((pill) => {
              const active = filterType === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterType(pill.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill.label}
                </button>
              );
            })}
          </div>

          {/* Search, Channel Select & Sync Payroll */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:w-52">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search vouchers..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <GlassSelect
              value={channelFilter}
              onChange={setChannelFilter}
              options={[
                { value: 'All', label: 'All Channels' },
                { value: 'Bank', label: 'Bank' },
                { value: 'bKash', label: 'bKash' },
                { value: 'Nagad', label: 'Nagad' },
                { value: 'Cash', label: 'Cash' },
              ]}
              className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold min-w-[130px]"
              ariaLabel="Filter by payment channel"
            />

            <button
              type="button"
              onClick={onSyncPayroll}
              className="px-3.5 py-1.5 rounded-full bg-violet-500/15 border border-violet-400/35 text-violet-400 hover:bg-violet-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
              title="Pull disbursed monthly salaries from Staff & Payroll Hub"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Sync Staff Payroll</span>
            </button>
          </div>
        </div>

        {syncNotice && (
          <p className="text-xs font-bold text-emerald-400 flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4" />
            <span>{syncNotice}</span>
          </p>
        )}
      </div>

      {/* VOUCHER LEDGER TABLE */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="overflow-x-auto max-h-[520px] overflow-y-auto ios-scroll">
          <table className="w-full text-left text-xs min-w-[900px]">
            <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
              <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                <th className="py-3 px-3">Voucher & Date</th>
                <th className="py-3 px-3">Particulars & Payee</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Channel</th>
                <th className="py-3 px-3">Approval</th>
                <th className="py-3 px-3 text-right">Amount (৳)</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-[var(--text-muted)]">
                    No vouchers match your current filter.
                  </td>
                </tr>
              ) : (
                filtered.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-black/5 dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                              isIncome
                                ? 'bg-emerald-500/15 text-emerald-400'
                                : 'bg-rose-500/15 text-rose-400'
                            }`}
                          >
                            {isIncome ? (
                              <ArrowUpRight className="w-4 h-4" />
                            ) : (
                              <ArrowDownRight className="w-4 h-4" />
                            )}
                          </div>
                          <div>
                            <p className="font-mono font-bold text-cyan-400">{tx.ref}</p>
                            <p className="text-[10px] font-mono text-[var(--text-muted)]">{tx.date}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 max-w-[260px]">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold text-[var(--text-main)] truncate">{tx.title}</p>
                          {tx.receiptImageUrl && (
                            <Paperclip
                              className="w-3 h-3 text-sky-400 flex-shrink-0"
                              aria-label="Bill attached"
                            />
                          )}
                        </div>
                        <p className="text-[10.5px] text-[var(--text-muted)] truncate mt-0.5">
                          {tx.payeeOrSource}
                        </p>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-main)]">
                          {tx.category}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${getChannelBadge(
                            tx.paymentMode
                          )}`}
                        >
                          {tx.paymentMode}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <button
                          type="button"
                          onClick={() => onToggleApproval(tx.id)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all ${
                            tx.status === 'Approved'
                              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-400'
                              : 'bg-amber-500/15 border-amber-500/35 text-amber-400 hover:bg-emerald-500/15 hover:text-emerald-400'
                          }`}
                          title="Click to toggle Approved / Pending"
                        >
                          {tx.status === 'Approved' ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : (
                            <Clock className="w-3 h-3" />
                          )}
                          <span>{tx.status}</span>
                        </button>
                      </td>

                      <td
                        className={`py-3.5 px-3 text-right font-mono font-black text-sm ${
                          isIncome ? 'text-emerald-400' : 'text-rose-400'
                        }`}
                      >
                        {isIncome ? '+' : '-'}৳{tx.amount.toLocaleString()}
                      </td>

                      <td className="py-3.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onPrintTx(tx)}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-cyan-400 hover:bg-cyan-500/10 transition-colors"
                            title="Print official voucher"
                          >
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onEditTx(tx)}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-sky-400 hover:bg-sky-500/10 transition-colors"
                            title="Edit voucher"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteTx(tx.id)}
                            className="p-1.5 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                            title="Delete voucher"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
