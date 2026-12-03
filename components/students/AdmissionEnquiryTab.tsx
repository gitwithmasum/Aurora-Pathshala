'use client';

import React, { useMemo, useState } from 'react';
import {
  UserPlus,
  Search,
  Plus,
  MessageSquare,
  ArrowRightCircle,
  Trash2,
  X,
  Calendar,
  Phone,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { formatBDPhoneForWhatsApp } from '@/components/fees/fees-store';
import { AdmissionEnquiry, EnquiryStatus } from './students-store';

interface Props {
  enquiries: AdmissionEnquiry[];
  onAddEnquiry: (item: AdmissionEnquiry) => void;
  onUpdateStatus: (id: string, status: EnquiryStatus) => void;
  onDeleteEnquiry: (id: string) => void;
  onConvertToAdmission: (item: AdmissionEnquiry) => void;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

const PILL_INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]';

function enquiryStatusStyle(status: EnquiryStatus): string {
  switch (status) {
    case 'New':
      return 'bg-sky-500/15 text-sky-400 border-sky-400/30';
    case 'Follow-Up':
      return 'bg-amber-500/15 text-amber-400 border-amber-400/30';
    case 'Interview':
      return 'bg-violet-500/15 text-violet-400 border-violet-400/30';
    case 'Admitted':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-400/30';
    default:
      return 'bg-slate-500/15 text-slate-400 border-slate-400/30';
  }
}

export const AdmissionEnquiryTab: React.FC<Props> = ({
  enquiries,
  onAddEnquiry,
  onUpdateStatus,
  onDeleteEnquiry,
  onConvertToAdmission,
}) => {
  const { schoolSettings } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);

  const [statusFilter, setStatusFilter] = useState<'All' | EnquiryStatus>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Add Enquiry Form state
  const [studentName, setStudentName] = useState('');
  const [parentName, setParentName] = useState('');
  const [phone, setPhone] = useState('');
  const [targetClass, setTargetClass] = useState('Class 6');
  const [medium, setMedium] = useState(adminConfig.mediums[0] || 'Bangla Medium');
  const [previousSchool, setPreviousSchool] = useState('');
  const [source, setSource] = useState<AdmissionEnquiry['source']>('Walk-in');
  const [followUpDate, setFollowUpDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        e.studentName.toLowerCase().includes(q) ||
        e.parentName.toLowerCase().includes(q) ||
        e.phone.toLowerCase().includes(q) ||
        e.targetClass.toLowerCase().includes(q)
      );
    });
  }, [enquiries, statusFilter, searchQuery]);

  const handleCreate = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!studentName.trim() || !phone.trim()) return;
    onAddEnquiry({
      id: `enq-${Date.now()}`,
      studentName: studentName.trim(),
      parentName: parentName.trim() || 'Guardian',
      phone: phone.trim(),
      targetClass,
      medium,
      previousSchool: previousSchool.trim() || undefined,
      source,
      followUpDate,
      status: 'New',
      notes: notes.trim() || undefined,
      createdAt: new Date().toISOString().split('T')[0],
    });
    setStudentName('');
    setParentName('');
    setPhone('');
    setPreviousSchool('');
    setNotes('');
    setShowAddModal(false);
  };

  const handleWhatsAppFollowUp = (enq: AdmissionEnquiry) => {
    const p = formatBDPhoneForWhatsApp(enq.phone);
    const msg = `Assalamu Alaikum ${enq.parentName}! Thank you for inquiring about ${enq.targetClass} (${enq.medium}) admission for ${enq.studentName} at ${schoolSettings.schoolName}. We would love to schedule your campus visit & admission interview.`;
    const url = p
      ? `https://wa.me/${p}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Pipeline Filter Bar */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex items-center gap-1.5 overflow-x-auto ios-scroll pb-0.5">
            {(['All', 'New', 'Follow-Up', 'Interview', 'Admitted', 'Closed'] as const).map((pill) => {
              const active = statusFilter === pill;
              const count =
                pill === 'All'
                  ? enquiries.length
                  : enquiries.filter((e) => e.status === pill).length;
              return (
                <button
                  key={pill}
                  type="button"
                  onClick={() => setStatusFilter(pill)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {pill} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[190px] sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search student, parent, phone..."
                className="w-full pl-9 pr-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <button
              type="button"
              onClick={() => setShowAddModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Log Enquiry</span>
            </button>
          </div>
        </div>
      </div>

      {/* Enquiries Cards Grid */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-3xl p-12 text-center space-y-2">
          <UserPlus className="w-10 h-10 text-sky-400 mx-auto" />
          <p className="text-sm font-bold text-[var(--text-main)]">No admission enquiries found</p>
          <p className="text-xs text-[var(--text-muted)]">
            Log prospective parents &amp; students here to track follow-ups and convert them in 1 click.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {filtered.map((enq) => (
            <div
              key={enq.id}
              className="glass-panel rounded-3xl p-5 border border-[var(--border-subtle)] hover:border-[var(--primary)]/35 transition-all space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className="font-black text-base text-[var(--text-main)]">{enq.studentName}</h4>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${enquiryStatusStyle(
                        enq.status
                      )}`}
                    >
                      {enq.status}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    Parent: <strong className="text-[var(--text-main)]">{enq.parentName}</strong> •{' '}
                    <span className="font-mono">{enq.phone}</span>
                  </p>
                </div>

                <div className="w-32 flex-shrink-0">
                  <GlassSelect
                    value={enq.status}
                    onChange={(v) => onUpdateStatus(enq.id, v as EnquiryStatus)}
                    options={['New', 'Follow-Up', 'Interview', 'Admitted', 'Closed']}
                    className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[11px] font-bold text-[var(--text-main)]"
                    ariaLabel="Update enquiry status"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-2 text-[11px]">
                <span className="px-2.5 py-1 rounded-full bg-sky-500/15 text-sky-400 font-bold">
                  {enq.targetClass}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-400 font-bold">
                  {enq.medium}
                </span>
                <span className="px-2.5 py-1 rounded-full bg-black/5 dark:bg-white/5 text-[var(--text-muted)] font-semibold">
                  Source: {enq.source}
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400 font-mono font-bold">
                  <Calendar className="w-3 h-3" />
                  Follow-up: {enq.followUpDate}
                </span>
              </div>

              {(enq.previousSchool || enq.notes) && (
                <div className="p-3 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)]/70 text-xs text-[var(--text-muted)] space-y-1">
                  {enq.previousSchool && (
                    <p>
                      Previous School: <strong className="text-[var(--text-main)]">{enq.previousSchool}</strong>
                    </p>
                  )}
                  {enq.notes && <p>{enq.notes}</p>}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center gap-1.5">
                  <a
                    href={`tel:${enq.phone}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                  >
                    <Phone className="w-3 h-3" />
                    <span>Call</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => handleWhatsAppFollowUp(enq)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-400/35 hover:bg-emerald-500 hover:text-white transition-all"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEnquiry(enq.id)}
                    className="w-7 h-7 rounded-full inline-flex items-center justify-center bg-rose-500/10 text-rose-400 border border-rose-400/25 hover:bg-rose-500 hover:text-white transition-all"
                    title="Delete Enquiry"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {enq.status !== 'Admitted' && (
                  <button
                    type="button"
                    onClick={() => onConvertToAdmission(enq)}
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-sm transition-all"
                  >
                    <ArrowRightCircle className="w-3.5 h-3.5" />
                    <span>Convert to Admission</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add Enquiry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
          <div className="glass-panel w-full max-w-lg rounded-3xl p-6 border border-[var(--border-subtle)] shadow-2xl space-y-5 relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
                  <UserPlus className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-black text-[var(--text-main)]">New Admission Enquiry</h3>
                  <p className="text-[11px] text-[var(--text-muted)]">Capture prospective parent lead &amp; follow-up</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Student Name *</label>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className={PILL_INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Parent / Guardian *</label>
                  <input
                    type="text"
                    required
                    value={parentName}
                    onChange={(e) => setParentName(e.target.value)}
                    className={PILL_INPUT_CLASS}
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Phone / WhatsApp *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="017XX-XXXXXX"
                    className={`${PILL_INPUT_CLASS} font-mono`}
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Target Class</label>
                  <GlassSelect
                    value={targetClass}
                    onChange={setTargetClass}
                    options={['Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10', 'Class 11', 'Class 12']}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Target class"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Medium</label>
                  <GlassSelect
                    value={medium}
                    onChange={setMedium}
                    options={adminConfig.mediums}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Target medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Follow-up Date</label>
                  <GlassDatePicker
                    value={followUpDate}
                    onChange={setFollowUpDate}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Follow-up date"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Lead Source</label>
                  <GlassSelect
                    value={source}
                    onChange={(v) => setSource(v as AdmissionEnquiry['source'])}
                    options={['Walk-in', 'Website', 'Referral', 'Social Media', 'Phone Call']}
                    className={PILL_TRIGGER_CLASS}
                    ariaLabel="Lead source"
                  />
                </div>
                <div>
                  <label className="block font-bold text-[var(--text-muted)] mb-1">Previous School</label>
                  <input
                    type="text"
                    value={previousSchool}
                    onChange={(e) => setPreviousSchool(e.target.value)}
                    className={PILL_INPUT_CLASS}
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-[var(--text-muted)] mb-1">Counselling Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-full font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg"
                >
                  Save Enquiry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
