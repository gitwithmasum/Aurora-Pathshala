'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Upload,
  ArrowDownRight,
  ArrowUpRight,
  Image as ImageIcon,
  Receipt,
} from 'lucide-react';
import { compressImageFile } from '@/components/settings/admin-store';
import {
  ApprovalStatus,
  EXPENSE_CATEGORIES,
  FinanceTransaction,
  INCOME_CATEGORIES,
  PaymentChannel,
  TxType,
} from './finance-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';

interface VoucherModalProps {
  isOpen: boolean;
  editingTx: FinanceTransaction | null;
  suggestedExpenseRef: string;
  suggestedIncomeRef: string;
  onClose: () => void;
  onSave: (tx: FinanceTransaction) => void;
}

export const VoucherModal: React.FC<VoucherModalProps> = ({
  isOpen,
  editingTx,
  suggestedExpenseRef,
  suggestedIncomeRef,
  onClose,
  onSave,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);

  const [type, setType] = useState<TxType>('expense');
  const [title, setTitle] = useState('');
  const [refCode, setRefCode] = useState(suggestedExpenseRef);
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [paymentMode, setPaymentMode] = useState<PaymentChannel>('Bank');
  const [status, setStatus] = useState<ApprovalStatus>('Approved');
  const [payeeOrSource, setPayeeOrSource] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptImageUrl, setReceiptImageUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setType(editingTx.type);
      setTitle(editingTx.title);
      setRefCode(editingTx.ref);
      setCategory(editingTx.category);
      setAmount(String(editingTx.amount));
      setDate(editingTx.date);
      setPaymentMode(editingTx.paymentMode);
      setStatus(editingTx.status);
      setPayeeOrSource(editingTx.payeeOrSource);
      setNotes(editingTx.notes || '');
      setReceiptImageUrl(editingTx.receiptImageUrl || '');
    } else {
      setType('expense');
      setTitle('');
      setRefCode(suggestedExpenseRef);
      setCategory(EXPENSE_CATEGORIES[0]);
      setAmount('');
      setDate(new Date().toISOString().slice(0, 10));
      setPaymentMode('Bank');
      setStatus('Approved');
      setPayeeOrSource('');
      setNotes('');
      setReceiptImageUrl('');
    }
    setError(null);
  }, [isOpen, editingTx, suggestedExpenseRef]);

  if (!isOpen) return null;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const handleTypeSwitch = (nextType: TxType) => {
    setType(nextType);
    const nextCats = nextType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
    if (!editingTx) {
      setRefCode(nextType === 'income' ? suggestedIncomeRef : suggestedExpenseRef);
    }
  };

  const handleReceiptUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageFile(file, 1000, 1000, 0.82, false);
      setReceiptImageUrl(compressed);
    } catch {
      setError('Could not process receipt image.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseInt(amount, 10);
    if (!title.trim() || Number.isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid voucher description and amount in BDT.');
      return;
    }

    const payload: FinanceTransaction = {
      id: editingTx?.id || `tx-${Date.now()}`,
      ref: refCode.trim() || (type === 'income' ? suggestedIncomeRef : suggestedExpenseRef),
      title: title.trim(),
      type,
      category,
      amount: numAmount,
      date,
      paymentMode,
      status,
      payeeOrSource: payeeOrSource.trim() || (type === 'income' ? 'School Counter' : 'Vendor / Supplier'),
      notes: notes.trim() || undefined,
      receiptImageUrl: receiptImageUrl || undefined,
      isSystemDerived: editingTx?.isSystemDerived,
    };
    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-8 space-y-6 border border-[var(--border-strong)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-full border flex items-center justify-center ${
                type === 'income'
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-400'
                  : 'bg-rose-500/15 border-rose-400/30 text-rose-400'
              }`}
            >
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
                {editingTx ? 'Edit Ledger Voucher' : 'Record New Voucher'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Auditable general ledger entry with optional bill attachment
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* iOS Expense / Income Toggle */}
          <div className="grid grid-cols-2 gap-2 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => handleTypeSwitch('expense')}
              className={`py-2 rounded-full font-bold flex items-center justify-center gap-1.5 transition-all ${
                type === 'expense'
                  ? 'bg-rose-500/20 text-rose-400 border border-rose-500/40 shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <ArrowDownRight className="w-4 h-4" />
              <span>Expense Voucher</span>
            </button>

            <button
              type="button"
              onClick={() => handleTypeSwitch('income')}
              className={`py-2 rounded-full font-bold flex items-center justify-center gap-1.5 transition-all ${
                type === 'income'
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <ArrowUpRight className="w-4 h-4" />
              <span>Income / Revenue</span>
            </button>
          </div>

          {/* Core Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Voucher Description</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  type === 'expense'
                    ? 'e.g. Monthly Electricity & Generator Fuel'
                    : 'e.g. Science Fair Registration & Book Sales'
                }
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Voucher Ref</label>
              <input
                type="text"
                value={refCode}
                onChange={(e) => setRefCode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-cyan-400 font-mono font-bold focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Amount (BDT ৳)</label>
              <input
                type="number"
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g. 25000"
                className={`w-full px-3.5 py-2.5 rounded-2xl border bg-[var(--bg-card)] font-mono font-black focus:outline-none ${
                  type === 'income'
                    ? 'border-emerald-500/35 text-emerald-400'
                    : 'border-rose-500/35 text-rose-400'
                }`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Category</label>
              <GlassSelect
                value={category}
                onChange={setCategory}
                options={categories}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                ariaLabel="Voucher category"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Date</label>
              <GlassDatePicker
                value={date}
                onChange={setDate}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold"
                ariaLabel="Voucher date"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Payment Channel</label>
              <GlassSelect
                value={paymentMode}
                onChange={(val) => setPaymentMode(val as PaymentChannel)}
                options={[
                  { value: 'Bank', label: 'Bank Transfer' },
                  { value: 'Cash', label: 'Cash Counter' },
                  { value: 'bKash', label: 'bKash' },
                  { value: 'Nagad', label: 'Nagad' },
                ]}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                ariaLabel="Payment channel"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Approval Status</label>
              <GlassSelect
                value={status}
                onChange={(val) => setStatus(val as ApprovalStatus)}
                options={[
                  { value: 'Approved', label: 'Approved' },
                  { value: 'Pending', label: 'Pending Approval' },
                ]}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                ariaLabel="Approval status"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">
                {type === 'income' ? 'Received From' : 'Paid To (Vendor)'}
              </label>
              <input
                type="text"
                value={payeeOrSource}
                onChange={(e) => setPayeeOrSource(e.target.value)}
                placeholder={type === 'income' ? 'e.g. Admission Desk' : 'e.g. DESCO / Supplier'}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--text-main)]">Remarks / Audit Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional reference memo or bill number..."
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
            />
          </div>

          {/* Bill / Receipt Photo Attachment */}
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-11 h-11 rounded-2xl border border-[var(--border-subtle)] bg-black/10 overflow-hidden flex items-center justify-center flex-shrink-0">
                {receiptImageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={receiptImageUrl} alt="Bill" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="w-4 h-4 text-sky-400" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-[var(--text-main)] truncate">
                  {receiptImageUrl ? 'Bill / Receipt Attached' : 'Attach Bill or Receipt Photo'}
                </p>
                <p className="text-[10.5px] text-[var(--text-muted)]">
                  Optional scanned invoice or cash memo for audit verification
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5 flex-shrink-0">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleReceiptUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="px-3.5 py-2 rounded-full bg-sky-500/15 text-sky-400 hover:bg-sky-500 hover:text-white font-bold text-[11px] flex items-center gap-1.5 transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{receiptImageUrl ? 'Replace' : 'Upload'}</span>
              </button>
              {receiptImageUrl && (
                <button
                  type="button"
                  onClick={() => setReceiptImageUrl('')}
                  className="p-2 rounded-full text-[var(--text-muted)] hover:text-rose-400"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold shadow-lg transition-all"
            >
              {editingTx ? 'Update Voucher' : 'Save Voucher'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
