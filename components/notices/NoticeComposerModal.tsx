'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, FileText, Pin, Sparkles, Image as ImageIcon } from 'lucide-react';
import { NoticeAudience, NoticeCategory, NoticeItem } from '@/types';
import { compressImageFile, loadAdminConfig } from '@/components/settings/admin-store';

interface NoticeComposerModalProps {
  isOpen: boolean;
  editingNotice: NoticeItem | null;
  authorName: string;
  onClose: () => void;
  onSave: (notice: NoticeItem) => void;
}

const CATEGORIES: NoticeCategory[] = ['Academic', 'Exam', 'Holiday', 'Fee', 'Urgent', 'General'];
const AUDIENCES: NoticeAudience[] = ['All', 'Students', 'Parents', 'Teachers', 'Staff'];

export const NoticeComposerModal: React.FC<NoticeComposerModalProps> = ({
  isOpen,
  editingNotice,
  authorName,
  onClose,
  onSave,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mediumOptions, setMediumOptions] = useState<string[]>(['All Mediums', 'Bangla Medium', 'English Version', 'English Medium']);
  const [classOptions, setClassOptions] = useState<string[]>(['All Classes', 'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10']);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState<NoticeCategory>('Academic');
  const [priority, setPriority] = useState<'High' | 'Normal' | 'Low'>('Normal');
  const [targetRole, setTargetRole] = useState<string>('All');
  const [targetMedium, setTargetMedium] = useState<string>('All Mediums');
  const [targetClass, setTargetClass] = useState<string>('All Classes');
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [validUntil, setValidUntil] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [attachmentName, setAttachmentName] = useState('');
  const [attachmentType, setAttachmentType] = useState<'image' | 'pdf' | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const cfg = loadAdminConfig();
    setMediumOptions(['All Mediums', ...cfg.mediums]);
    setClassOptions(['All Classes', ...Array.from(new Set(cfg.classes.map((c) => c.name)))]);

    if (editingNotice) {
      setTitle(editingNotice.title);
      setContent(editingNotice.content);
      setCategory(editingNotice.category || 'General');
      setPriority(editingNotice.priority);
      setTargetRole(editingNotice.targetRole || 'All');
      setTargetMedium(editingNotice.targetMedium || 'All Mediums');
      setTargetClass(editingNotice.targetClass || 'All Classes');
      setDate(editingNotice.date || new Date().toISOString().slice(0, 10));
      setValidUntil(editingNotice.validUntil || '');
      setIsPinned(Boolean(editingNotice.isPinned));
      setAttachmentUrl(editingNotice.attachmentUrl || '');
      setAttachmentName(editingNotice.attachmentName || '');
      setAttachmentType(editingNotice.attachmentType);
    } else {
      setTitle('');
      setContent('');
      setCategory('Academic');
      setPriority('Normal');
      setTargetRole('All');
      setTargetMedium('All Mediums');
      setTargetClass('All Classes');
      setDate(new Date().toISOString().slice(0, 10));
      setValidUntil('');
      setIsPinned(false);
      setAttachmentUrl('');
      setAttachmentName('');
      setAttachmentType(undefined);
    }
    setError(null);
  }, [isOpen, editingNotice]);

  if (!isOpen) return null;

  const handleAttachmentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    if (file.type.startsWith('image/')) {
      try {
        const compressed = await compressImageFile(file, 1200, 1200, 0.84, false);
        setAttachmentUrl(compressed);
        setAttachmentName(file.name);
        setAttachmentType('image');
      } catch {
        setError('Could not process attached image. Please try another file.');
      }
    } else if (file.type === 'application/pdf') {
      if (file.size > 1.5 * 1024 * 1024) {
        setError('PDF attachment must be under 1.5 MB for local preview.');
        e.target.value = '';
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setAttachmentUrl(String(reader.result || ''));
        setAttachmentName(file.name);
        setAttachmentType('pdf');
      };
      reader.readAsDataURL(file);
    } else {
      setError('Only Image (PNG/JPG/WebP) or PDF files are supported.');
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) {
      setError('Please enter both a notice title and message.');
      return;
    }

    const payload: NoticeItem = {
      id: editingNotice?.id || `nt-${Date.now()}`,
      title: title.trim(),
      content: content.trim(),
      category,
      priority,
      targetRole,
      targetMedium,
      targetClass,
      date,
      validUntil: validUntil || undefined,
      isPinned,
      isArchived: editingNotice?.isArchived || false,
      isRead: editingNotice ? editingNotice.isRead : false,
      views: editingNotice?.views ?? 1,
      author: editingNotice?.author || authorName || 'Principal Office',
      attachmentUrl: attachmentUrl || undefined,
      attachmentName: attachmentName || undefined,
      attachmentType,
    };
    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-8 space-y-6 border border-[var(--border-strong)] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
                {editingNotice ? 'Edit Circular Notice' : 'Publish New Notice'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Syncs instantly with the Notice Board & Top Header Bell
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Title */}
          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--text-main)]">Notice Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Half-Yearly Exam Routine Published"
              className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>

          {/* Category + Priority Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Category</label>
              <div className="flex flex-wrap gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                      category === cat
                        ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Priority Level</label>
              <div className="grid grid-cols-3 gap-2">
                {(['High', 'Normal', 'Low'] as const).map((lvl) => {
                  const activeStyle =
                    lvl === 'High'
                      ? 'bg-rose-500/20 border-rose-500/50 text-rose-400'
                      : lvl === 'Normal'
                      ? 'bg-sky-500/20 border-sky-500/50 text-sky-400'
                      : 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400';
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setPriority(lvl)}
                      className={`py-2 rounded-2xl text-[11px] font-bold border transition-all ${
                        priority === lvl
                          ? activeStyle
                          : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)]'
                      }`}
                    >
                      {lvl === 'High' ? 'Urgent' : lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Audience + Medium + Class Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Target Audience</label>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                {AUDIENCES.map((aud) => (
                  <option key={aud} value={aud}>
                    {aud}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Curriculum Medium</label>
              <select
                value={targetMedium}
                onChange={(e) => setTargetMedium(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                {mediumOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Target Class</label>
              <select
                value={targetClass}
                onChange={(e) => setTargetClass(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                {classOptions.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dates & Pin Toggle Row */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Publish Date</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Valid Until (Optional)</label>
              <input
                type="date"
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsPinned((prev) => !prev)}
              className={`h-[42px] px-4 rounded-2xl border font-bold flex items-center justify-center gap-2 transition-all ${
                isPinned
                  ? 'bg-amber-500/15 border-amber-400/50 text-amber-400'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <Pin className={`w-3.5 h-3.5 ${isPinned ? 'fill-amber-400' : ''}`} />
              <span>{isPinned ? 'Pinned to Top' : 'Pin Notice'}</span>
            </button>
          </div>

          {/* Notice Content */}
          <div className="space-y-1.5">
            <label className="block font-bold text-[var(--text-main)]">Circular Message</label>
            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Write the official notice or circular details clearly..."
              className="w-full px-4 py-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] leading-relaxed focus:outline-none focus:ring-1 focus:ring-emerald-400"
            />
          </div>

          {/* Attachment Uploader */}
          <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0">
                {attachmentType === 'pdf' ? (
                  <FileText className="w-4 h-4" />
                ) : (
                  <ImageIcon className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-[var(--text-main)] truncate">
                  {attachmentName || 'Attach Circular Image or PDF'}
                </p>
                <p className="text-[10.5px] text-[var(--text-muted)]">
                  Optional routine, holiday banner, or official PDF (max 1.5 MB)
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 flex-shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,application/pdf"
                onChange={handleAttachmentUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-2 rounded-full bg-sky-500/15 text-sky-400 hover:bg-sky-500 hover:text-white font-bold text-[11px] flex items-center gap-1.5 transition-all"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{attachmentUrl ? 'Replace' : 'Attach File'}</span>
              </button>
              {attachmentUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setAttachmentUrl('');
                    setAttachmentName('');
                    setAttachmentType(undefined);
                  }}
                  className="p-2 rounded-full text-[var(--text-muted)] hover:text-rose-400 hover:bg-rose-500/10"
                  title="Remove attachment"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] font-bold transition-all"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold shadow-lg transition-all"
            >
              {editingNotice ? 'Update Notice' : 'Publish Notice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
