'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Plus,
  Search,
  Pin,
  Printer,
  Share2,
  Copy,
  Check,
  Edit3,
  Archive,
  RotateCcw,
  Trash2,
  Eye,
  Paperclip,
  Calendar,
  Users,
  BookOpen,
  CheckCheck,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { canAccessView, isFullAdminRole } from '@/lib/rbac';
import { NoticeItem } from '@/types';
import { NoticeComposerModal } from './NoticeComposerModal';
import { OfficialNoticePrintModal } from './OfficialNoticePrintModal';
import { GlassSelect } from '@/components/ui/GlassSelect';

type FilterTab = 'All' | 'Pinned' | 'Urgent' | 'Exam' | 'Fee' | 'Holiday' | 'Archived';

function getCategoryStyle(category?: string): string {
  switch (category) {
    case 'Urgent':
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
    case 'Exam':
      return 'bg-sky-500/15 text-sky-400 border-sky-500/30';
    case 'Holiday':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Fee':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'Academic':
      return 'bg-violet-500/15 text-violet-400 border-violet-500/30';
    default:
      return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
  }
}

function isNoticeExpired(validUntil?: string): boolean {
  if (!validUntil) return false;
  const today = new Date().toISOString().slice(0, 10);
  return validUntil < today;
}

export const NoticeBoardView: React.FC = () => {
  const {
    notices,
    unreadNoticeCount,
    addNotice,
    updateNotice,
    deleteNotice,
    togglePinNotice,
    toggleArchiveNotice,
    markNoticeRead,
    markAllNoticesRead,
    schoolSettings,
    currentSession,
    currentUser,
  } = useAcademic();

  const [filterTab, setFilterTab] = useState<FilterTab>('All');
  const [audienceFilter, setAudienceFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNoticeId, setSelectedNoticeId] = useState<string | null>(notices[0]?.id || null);

  const [composerOpen, setComposerOpen] = useState(false);
  const [editingNotice, setEditingNotice] = useState<NoticeItem | null>(null);
  const [printNotice, setPrintNotice] = useState<NoticeItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeCount = useMemo(() => notices.filter((n) => !n.isArchived).length, [notices]);
  const pinnedCount = useMemo(
    () => notices.filter((n) => !n.isArchived && n.isPinned).length,
    [notices]
  );

  const filteredNotices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notices
      .filter((n) => {
        if (filterTab === 'Archived') return Boolean(n.isArchived);
        if (n.isArchived) return false;
        if (filterTab === 'Pinned') return Boolean(n.isPinned);
        if (filterTab === 'Urgent') return n.priority === 'High' || n.category === 'Urgent';
        if (filterTab !== 'All') return n.category === filterTab;
        return true;
      })
      .filter((n) => (audienceFilter === 'All' ? true : n.targetRole === audienceFilter))
      .filter((n) => {
        if (!q) return true;
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          (n.targetMedium || '').toLowerCase().includes(q) ||
          (n.targetClass || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return b.date.localeCompare(a.date);
      });
  }, [notices, filterTab, audienceFilter, searchQuery]);

  // Keep selected notice synced when filters or deletions happen
  useEffect(() => {
    if (filteredNotices.length === 0) {
      setSelectedNoticeId(null);
      return;
    }
    if (!selectedNoticeId || !filteredNotices.some((n) => n.id === selectedNoticeId)) {
      setSelectedNoticeId(filteredNotices[0].id);
    }
  }, [filteredNotices, selectedNoticeId]);

  const selectedNotice = useMemo(
    () => filteredNotices.find((n) => n.id === selectedNoticeId) || filteredNotices[0] || null,
    [filteredNotices, selectedNoticeId]
  );

  const handleSelectNotice = (notice: NoticeItem) => {
    setSelectedNoticeId(notice.id);
    if (!notice.isRead) {
      markNoticeRead(notice.id);
    }
  };

  const handleCopyNotice = async (notice: NoticeItem) => {
    const text = `📢 ${schoolSettings.schoolName} — Official Notice\n\n${notice.title}\nDate: ${notice.date} | Session: ${currentSession}\nAudience: ${notice.targetRole} (${notice.targetMedium || 'All Mediums'})\n\n${notice.content}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(notice.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleShareWhatsApp = (notice: NoticeItem) => {
    const text = `📢 *${schoolSettings.schoolName}* — Official Notice\n\n*${notice.title}*\n📅 ${notice.date} • Session ${currentSession}\n👥 ${notice.targetRole} (${notice.targetMedium || 'All Mediums'})\n\n${notice.content}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
  };

  const isAdmin = isFullAdminRole(currentUser.role);
  const canViewFeeNotices = canAccessView(currentUser.role, 'fee-collection');

  const canModifyNotice = (notice: NoticeItem): boolean => {
    if (isAdmin) return true;
    // Teachers may edit/delete ONLY their own class circulars — never Principal/Admin official notices!
    const author = (notice.author || '').trim().toLowerCase();
    const myName = (currentUser.name || '').trim().toLowerCase();
    return Boolean(myName && author && author === myName);
  };

  const filterTabs: FilterTab[] = (
    ['All', 'Pinned', 'Urgent', 'Exam', 'Fee', 'Holiday', 'Archived'] as FilterTab[]
  ).filter((tab) => !(tab === 'Fee' && !canViewFeeNotices) && !(tab === 'Archived' && !isAdmin));

  return (
    <div className="w-full space-y-6 animate-fade-in">
      {/* 1. MINIMALIST TOP HEADER & CONTROLS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-sky-500/20 via-cyan-500/20 to-emerald-500/20 border border-sky-400/30 flex items-center justify-center text-sky-400 flex-shrink-0 shadow-sm">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight">
                  Notice Board & Circulars
                </h2>
                <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  {activeCount} Active
                </span>
                {pinnedCount > 0 && (
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400">
                    {pinnedCount} Pinned
                  </span>
                )}
                {unreadNoticeCount > 0 && (
                  <span className="text-[10.5px] font-bold px-2.5 py-0.5 rounded-full bg-rose-500/15 text-rose-400">
                    {unreadNoticeCount} Unread
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Official announcements, exam circulars & guardian alerts for Session {currentSession}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 self-start md:self-center">
            {unreadNoticeCount > 0 && (
              <button
                type="button"
                onClick={markAllNoticesRead}
                className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-muted)] hover:text-emerald-400 hover:border-emerald-400/40 flex items-center gap-1.5 transition-all"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span>Mark all read</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setEditingNotice(null);
                setComposerOpen(true);
              }}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-lg transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>New Notice</span>
            </button>
          </div>
        </div>

        {/* AIRY FILTER PILLS + SEARCH ROW */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-1">
          {/* iOS Category Pills */}
          <div className="flex items-center gap-2 overflow-x-auto ios-scroll pb-1">
            {filterTabs.map((tab) => {
              const isActive = filterTab === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setFilterTab(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                    isActive
                      ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  {tab}
                </button>
              );
            })}
          </div>

          {/* Search + Audience Select */}
          <div className="flex items-center gap-3">
            <div className="relative flex-1 sm:w-56">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search circulars..."
                className="w-full pl-9 pr-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            <GlassSelect
              value={audienceFilter}
              onChange={setAudienceFilter}
              options={[
                { value: 'All', label: 'All Audiences' },
                { value: 'Students', label: 'Students' },
                { value: 'Parents', label: 'Parents' },
                { value: 'Teachers', label: 'Teachers' },
                { value: 'Staff', label: 'Staff' },
              ]}
              className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold min-w-[135px]"
              ariaLabel="Filter by target audience"
            />
          </div>
        </div>
      </div>

      {/* 2. SPACIOUS iOS MASTER-DETAIL WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (5 cols): MINIMALIST NOTICE FEED */}
        <div className="xl:col-span-5 space-y-4 max-h-[640px] overflow-y-auto ios-scroll pr-1.5">
          {filteredNotices.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-sky-500/10 border border-sky-400/20 flex items-center justify-center text-sky-400 mx-auto">
                <Bell className="w-5 h-5" />
              </div>
              <p className="text-sm font-bold text-[var(--text-main)]">No notices found</p>
              <p className="text-xs text-[var(--text-muted)]">
                Try switching filters or publish a new circular notice.
              </p>
            </div>
          ) : (
            filteredNotices.map((notice) => {
              const isSelected = selectedNotice?.id === notice.id;
              const expired = isNoticeExpired(notice.validUntil);
              return (
                <button
                  key={notice.id}
                  type="button"
                  onClick={() => handleSelectNotice(notice)}
                  className={`w-full text-left glass-panel rounded-3xl p-5 space-y-3 transition-all duration-200 ${
                    isSelected
                      ? 'ring-2 ring-[var(--primary)] border-[var(--primary)] shadow-lg'
                      : 'hover:border-[var(--primary)]/50'
                  }`}
                >
                  {/* Top Meta Strip */}
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      {!notice.isRead && (
                        <span
                          className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]"
                          title="Unread"
                        />
                      )}
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getCategoryStyle(
                          notice.category
                        )}`}
                      >
                        {notice.category || 'General'}
                      </span>
                      {notice.priority === 'High' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-400">
                          Urgent
                        </span>
                      )}
                      {notice.isPinned && (
                        <Pin className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      )}
                    </div>

                    <span className="text-[10.5px] font-mono text-[var(--text-muted)] flex-shrink-0">
                      {notice.date}
                    </span>
                  </div>

                  {/* Title & Clean 2-line Summary */}
                  <div className="space-y-1.5">
                    <h3 className="text-sm font-black text-[var(--text-main)] leading-snug line-clamp-1">
                      {notice.title}
                    </h3>
                    <p className="text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                      {notice.content}
                    </p>
                  </div>

                  {/* Bottom Subtle Tags */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[var(--border-subtle)] text-[10.5px] text-[var(--text-muted)]">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-semibold text-cyan-400 truncate">
                        {notice.targetRole}
                      </span>
                      {notice.targetMedium && notice.targetMedium !== 'All Mediums' && (
                        <span className="truncate opacity-85">• {notice.targetMedium}</span>
                      )}
                      {expired && (
                        <span className="text-rose-400 font-bold">• Expired</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5 flex-shrink-0">
                      {notice.attachmentUrl && (
                        <Paperclip className="w-3.5 h-3.5 text-sky-400" />
                      )}
                      <span className="inline-flex items-center gap-1 font-mono">
                        <Eye className="w-3 h-3" />
                        <span>{notice.views || 1}</span>
                      </span>
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* RIGHT (7 cols): SPACIOUS NOTICE READER & ACTIONS PANE */}
        <div className="xl:col-span-7">
          {selectedNotice ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
              {/* Reader Header Tags */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full border ${getCategoryStyle(
                      selectedNotice.category
                    )}`}
                  >
                    {selectedNotice.category || 'General'}
                  </span>

                  <span
                    className={`text-[11px] font-bold px-3 py-1 rounded-full ${
                      selectedNotice.priority === 'High'
                        ? 'bg-rose-500/15 text-rose-400'
                        : selectedNotice.priority === 'Normal'
                        ? 'bg-sky-500/15 text-sky-400'
                        : 'bg-emerald-500/15 text-emerald-400'
                    }`}
                  >
                    {selectedNotice.priority === 'High' ? 'Urgent Priority' : `${selectedNotice.priority} Priority`}
                  </span>

                  {selectedNotice.isPinned && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1 rounded-full bg-amber-500/15 text-amber-400">
                      <Pin className="w-3 h-3 fill-amber-400" />
                      <span>Pinned</span>
                    </span>
                  )}

                  {isNoticeExpired(selectedNotice.validUntil) && (
                    <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-rose-500/15 text-rose-400">
                      Expired
                    </span>
                  )}
                </div>

                <span className="text-xs font-mono text-[var(--text-muted)] flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{selectedNotice.views || 1} views</span>
                </span>
              </div>

              {/* Notice Title & Body */}
              <div className="space-y-4">
                <h3 className="text-xl sm:text-2xl font-black text-[var(--text-main)] leading-snug tracking-tight">
                  {selectedNotice.title}
                </h3>

                {/* Subtle Airy Metadata Chips */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)]">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Published {selectedNotice.date}</span>
                  </span>
                  {selectedNotice.validUntil && (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                      <span>Valid until {selectedNotice.validUntil}</span>
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                    <Users className="w-3.5 h-3.5 text-violet-400" />
                    <span>{selectedNotice.targetRole}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)]">
                    <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {selectedNotice.targetMedium || 'All Mediums'} • {selectedNotice.targetClass || 'All Classes'}
                    </span>
                  </span>
                </div>

                {/* Body Copy */}
                <div className="p-5 sm:p-6 rounded-2xl bg-black/5 dark:bg-white/[0.03] border border-[var(--border-subtle)]">
                  <p className="text-sm text-[var(--text-main)] leading-8 whitespace-pre-wrap">
                    {selectedNotice.content}
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] mt-5 pt-3 border-t border-[var(--border-subtle)]">
                    Issued by <strong className="text-[var(--text-main)]">{selectedNotice.author || 'Principal Office'}</strong>
                  </p>
                </div>
              </div>

              {/* Attachment Preview (if present) */}
              {selectedNotice.attachmentUrl && (
                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[var(--text-muted)] flex items-center gap-1.5">
                    <Paperclip className="w-3.5 h-3.5 text-sky-400" />
                    <span>Attached Circular</span>
                  </p>
                  {selectedNotice.attachmentType === 'image' ? (
                    <div className="rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-black/10">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={selectedNotice.attachmentUrl}
                        alt={selectedNotice.attachmentName || 'Notice attachment'}
                        className="w-full max-h-72 object-contain"
                      />
                    </div>
                  ) : (
                    <a
                      href={selectedNotice.attachmentUrl}
                      download={selectedNotice.attachmentName || 'circular.pdf'}
                      className="flex items-center justify-between p-4 rounded-2xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/15 transition-all"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <FileText className="w-5 h-5 text-sky-400 flex-shrink-0" />
                        <span className="text-xs font-bold text-sky-400 truncate">
                          {selectedNotice.attachmentName || 'Official Circular.pdf'}
                        </span>
                      </div>
                      <ExternalLink className="w-4 h-4 text-sky-400 flex-shrink-0" />
                    </a>
                  )}
                </div>
              )}

              {/* SPACIOUS ACTION BAR */}
              <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[var(--border-subtle)]">
                {/* Primary Sharing & Print Actions */}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setPrintNotice(selectedNotice)}
                    className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Official Print / PDF</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleShareWhatsApp(selectedNotice)}
                    className="px-4 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold flex items-center gap-1.5 transition-all"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopyNotice(selectedNotice)}
                    className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-main)] hover:border-sky-400 flex items-center gap-1.5 transition-all"
                  >
                    {copiedId === selectedNotice.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-sky-400" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Minimalist Circular Icon Controls (Strictly Admin OR own authored notice) */}
                {(isAdmin || canModifyNotice(selectedNotice)) && (
                  <div className="flex items-center gap-2">
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => togglePinNotice(selectedNotice.id)}
                        className={`w-9 h-9 rounded-full border flex items-center justify-center transition-all ${
                          selectedNotice.isPinned
                            ? 'bg-amber-500/15 border-amber-400/50 text-amber-400'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-amber-400'
                        }`}
                        title={selectedNotice.isPinned ? 'Unpin notice' : 'Pin notice to top'}
                      >
                        <Pin className={`w-4 h-4 ${selectedNotice.isPinned ? 'fill-amber-400' : ''}`} />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingNotice(selectedNotice);
                        setComposerOpen(true);
                      }}
                      className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-sky-400 hover:border-sky-400/50 flex items-center justify-center transition-all"
                      title="Edit notice"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => toggleArchiveNotice(selectedNotice.id)}
                        className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-emerald-400 hover:border-emerald-400/50 flex items-center justify-center transition-all"
                        title={selectedNotice.isArchived ? 'Restore from archive' : 'Archive notice'}
                      >
                        {selectedNotice.isArchived ? (
                          <RotateCcw className="w-4 h-4" />
                        ) : (
                          <Archive className="w-4 h-4" />
                        )}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteNotice(selectedNotice.id)}
                      className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-400/50 flex items-center justify-center transition-all"
                      title="Delete notice permanently"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-14 text-center space-y-3">
              <div className="w-14 h-14 rounded-full bg-emerald-500/10 border border-emerald-400/25 flex items-center justify-center text-emerald-400 mx-auto">
                <Bell className="w-6 h-6" />
              </div>
              <h3 className="text-base font-black text-[var(--text-main)]">Select a notice to read</h3>
              <p className="text-xs text-[var(--text-muted)] max-w-sm mx-auto">
                Choose any circular from the left list or create a new official notice for your school community.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* COMPOSER MODAL */}
      <NoticeComposerModal
        isOpen={composerOpen}
        editingNotice={editingNotice}
        authorName={currentUser.name}
        onClose={() => {
          setComposerOpen(false);
          setEditingNotice(null);
        }}
        onSave={(payload) => {
          if (editingNotice) {
            updateNotice(payload);
          } else {
            addNotice(payload);
            setFilterTab('All');
          }
          setSelectedNoticeId(payload.id);
        }}
      />

      {/* OFFICIAL PRINT / PDF LETTERHEAD MODAL */}
      <OfficialNoticePrintModal
        notice={printNotice}
        schoolSettings={schoolSettings}
        currentSession={currentSession}
        onClose={() => setPrintNotice(null)}
      />
    </div>
  );
};
