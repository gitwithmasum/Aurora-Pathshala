'use client';

import React, { useMemo, useState } from 'react';
import {
  Layers,
  Plus,
  Edit3,
  Trash2,
  Sparkles,
  CheckCircle2,
  X,
  CalendarPlus,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  FEE_MONTH_OPTIONS,
  FeeStructureItem,
  normalizeClassMatch,
} from '@/components/fees/fees-store';

interface Props {
  structures: FeeStructureItem[];
  onSaveStructure: (item: FeeStructureItem) => void;
  onDeleteStructure: (id: string) => void;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

export const FeeStructureTab: React.FC<Props> = ({
  structures,
  onSaveStructure,
  onDeleteStructure,
}) => {
  const { students, updateStudent, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);

  const [mediumFilter, setMediumFilter] = useState('All Mediums');
  const [editingItem, setEditingItem] = useState<FeeStructureItem | null>(null);

  // Bulk Monthly Fee Generator state
  const [bulkClass, setBulkClass] = useState('All Active Students');
  const [bulkMonth, setBulkMonth] = useState('June 2027');
  const [bulkHead, setBulkHead] = useState<'tuitionFee' | 'examFee' | 'labFee'>('tuitionFee');
  const [bulkBanner, setBulkBanner] = useState<string | null>(null);

  const mediumOptions = useMemo(() => {
    const all = new Set<string>([
      ...adminConfig.mediums,
      ...structures.map((s) => s.medium),
    ]);
    return ['All Mediums', ...Array.from(all)];
  }, [adminConfig.mediums, structures]);

  const classOptionsForModal = useMemo(() => {
    const set = new Set<string>([
      ...adminConfig.classes.map((c) => c.name),
      'Class 6',
      'Class 7',
      'Class 8',
      'Class 9',
      'Class 10',
      'Class 11',
      'Class 12',
    ]);
    return Array.from(set);
  }, [adminConfig.classes]);

  const filteredStructures = useMemo(() => {
    if (mediumFilter === 'All Mediums') return structures;
    return structures.filter((s) => s.medium === mediumFilter);
  }, [mediumFilter, structures]);

  const handleOpenNew = () => {
    setEditingItem({
      id: `fs-${Date.now()}`,
      className: classOptionsForModal[0] || 'Class 10',
      medium: adminConfig.mediums[0] || 'Bangla Medium',
      admissionFee: 6000,
      tuitionFee: 3000,
      examFee: 1200,
      labFee: 500,
      transportFee: 1200,
      ictFee: 400,
      lateFinePerDay: 25,
      dueDayOfMonth: 10,
      siblingDiscountPct: 10,
    });
  };

  const handleSubmitStructure = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    onSaveStructure(editingItem);
    setEditingItem(null);
  };

  const handleGenerateBulkBilling = () => {
    const matchingStudents = students.filter((s) => {
      if (s.status !== 'Active') return false;
      if (bulkClass === 'All Active Students') return true;
      return normalizeClassMatch(s.class) === normalizeClassMatch(bulkClass);
    });

    if (matchingStudents.length === 0) {
      alert('No active students found for the selected class.');
      return;
    }

    let totalBilled = 0;
    for (const st of matchingStudents) {
      const matched =
        structures.find(
          (fs) => normalizeClassMatch(fs.className) === normalizeClassMatch(st.class)
        ) || structures[0];
      const charge = matched ? matched[bulkHead] : 2500;
      totalBilled += charge;
      updateStudent({
        ...st,
        fees: {
          ...st.fees,
          totalFee: st.fees.totalFee + charge,
          balance: st.fees.balance + charge,
          tuitionFee:
            bulkHead === 'tuitionFee' ? st.fees.tuitionFee + charge : st.fees.tuitionFee,
          others: bulkHead !== 'tuitionFee' ? st.fees.others + charge : st.fees.others,
        },
      });
    }

    const headLabel =
      bulkHead === 'tuitionFee'
        ? 'Monthly Tuition'
        : bulkHead === 'examFee'
        ? 'Examination Fee'
        : 'Laboratory Fee';

    setBulkBanner(
      `Generated ${headLabel} (${bulkMonth}) for ${matchingStudents.length} active students — Added ৳${totalBilled.toLocaleString()}.`
    );
    setTimeout(() => setBulkBanner(null), 6000);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* iOS Bulk Monthly Fee Billing Card */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center flex-shrink-0">
              <CalendarPlus className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                Bulk Monthly Fee Billing Generator
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Auto-charge each active student from their class fee matrix for a new billing cycle
              </p>
            </div>
          </div>

          {bulkBanner && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/30">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{bulkBanner}</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          <GlassSelect
            value={bulkClass}
            onChange={setBulkClass}
            options={['All Active Students', ...structures.map((s) => s.className)]}
            className={PILL_TRIGGER_CLASS}
            ariaLabel="Target class for bulk billing"
          />
          <GlassSelect
            value={bulkMonth}
            onChange={setBulkMonth}
            options={FEE_MONTH_OPTIONS}
            className={PILL_TRIGGER_CLASS}
            ariaLabel="Billing month"
          />
          <GlassSelect
            value={bulkHead}
            onChange={(val) => setBulkHead(val as 'tuitionFee' | 'examFee' | 'labFee')}
            options={[
              { value: 'tuitionFee', label: 'Monthly Tuition Fee' },
              { value: 'examFee', label: 'Examination Fee' },
              { value: 'labFee', label: 'Laboratory Fee' },
            ]}
            className={PILL_TRIGGER_CLASS}
            ariaLabel="Fee head to bill"
          />
          <button
            type="button"
            onClick={handleGenerateBulkBilling}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white transition-all"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Generate Billing</span>
          </button>
        </div>
      </div>

      {/* Institutional Fee Structure Matrix */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-400 flex items-center justify-center flex-shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
                Class &amp; Medium Fee Structure Matrix
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Session {currentSession} • Synced with Admin Settings &amp; POS Quick Fee Collect auto-fill
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Medium Quick Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto ios-scroll">
              {mediumOptions.map((med) => {
                const active = mediumFilter === med;
                return (
                  <button
                    key={med}
                    type="button"
                    onClick={() => setMediumFilter(med)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                      active
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    {med}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleOpenNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Class</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredStructures.map((st) => {
            const monthlyStandard = st.tuitionFee + st.ictFee;
            return (
              <div
                key={st.id}
                className="p-5 rounded-3xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] hover:border-[var(--primary)]/40 transition-all space-y-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="font-black text-base text-[var(--text-main)]">{st.className}</h4>
                    <span className="inline-block mt-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/25">
                      {st.medium}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setEditingItem({ ...st })}
                      className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)]/40 transition-all"
                      title="Edit Fee Structure"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    {structures.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteStructure(st.id)}
                        className="w-8 h-8 rounded-full inline-flex items-center justify-center bg-rose-500/10 border border-rose-400/25 text-rose-400 hover:bg-rose-500 hover:text-white transition-all"
                        title="Delete Fee Structure"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="rounded-2xl bg-black/[0.03] dark:bg-white/[0.03] border border-[var(--border-subtle)]/70 p-3.5 space-y-2 text-xs">
                  {[
                    { label: 'Admission Fee (One-time)', val: st.admissionFee },
                    { label: 'Monthly Tuition Fee', val: st.tuitionFee, highlight: true },
                    { label: 'Examination Fee (Term)', val: st.examFee },
                    { label: 'Laboratory Fee', val: st.labFee },
                    { label: 'ICT & Smart Lab Fee', val: st.ictFee },
                    { label: 'School Transport (Optional)', val: st.transportFee },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between py-1 border-b border-[var(--border-subtle)]/50 last:border-b-0"
                    >
                      <span className="text-[var(--text-muted)]">{row.label}</span>
                      <span
                        className={`font-mono font-bold ${
                          row.highlight ? 'text-emerald-400' : 'text-[var(--text-main)]'
                        }`}
                      >
                        ৳{row.val.toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px]">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-400/25 font-bold">
                    Sibling Waiver: {st.siblingDiscountPct}%
                  </span>
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-400/25 font-bold">
                    Late Fine: ৳{st.lateFinePerDay}/day (after {st.dueDayOfMonth}th)
                  </span>
                </div>

                <div className="pt-2.5 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <span className="text-[var(--text-muted)] font-semibold">Standard Monthly</span>
                  <span className="font-mono font-black text-sm text-[var(--primary)]">
                    ৳{monthlyStandard.toLocaleString()}/mo
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* iOS Frosted Add / Edit Fee Structure Sheet */}
      {editingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 border border-[var(--border-subtle)] shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto ios-scroll relative">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
                  <Layers className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">
                    Configure Class Fee Structure
                  </h3>
                  <p className="text-[11px] text-[var(--text-muted)]">
                    Auto-syncs with POS billing &amp; monthly generator
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitStructure} className="space-y-4 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1.5">Class</label>
                  <GlassSelect
                    value={editingItem.className}
                    onChange={(val) => setEditingItem({ ...editingItem, className: val })}
                    options={classOptionsForModal}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Select class name"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1.5">Medium</label>
                  <GlassSelect
                    value={editingItem.medium}
                    onChange={(val) => setEditingItem({ ...editingItem, medium: val })}
                    options={adminConfig.mediums}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Select medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['admissionFee', 'Admission Fee (৳)'],
                    ['tuitionFee', 'Monthly Tuition (৳)'],
                    ['examFee', 'Exam Fee (৳)'],
                    ['labFee', 'Lab Fee (৳)'],
                    ['ictFee', 'ICT Fee (৳)'],
                    ['transportFee', 'Transport Fee (৳)'],
                    ['lateFinePerDay', 'Late Fine / Day (৳)'],
                    ['siblingDiscountPct', 'Sibling Waiver (%)'],
                  ] as const
                ).map(([field, label]) => (
                  <div key={field}>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">{label}</label>
                    <input
                      type="number"
                      min={0}
                      value={editingItem[field]}
                      onChange={(e) =>
                        setEditingItem({
                          ...editingItem,
                          [field]: Math.max(0, Number(e.target.value)),
                        })
                      }
                      className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono font-bold text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-full font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
                >
                  Save Fee Structure
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
