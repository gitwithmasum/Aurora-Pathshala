'use client';

import React, { useState, useMemo } from 'react';
import {
  Sliders,
  Sun,
  Moon,
  Sparkles,
  CheckCircle2,
  Building,
  Calendar,
  Plus,
  Star,
  Archive,
  RotateCcw,
  Trash2,
  RefreshCw,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { useAcademic, formatSessionLabel } from '@/lib/academic-context';
import { useTheme } from '@/lib/theme-context';

export const SchoolSettingsView: React.FC = () => {
  const {
    schoolSettings,
    updateSchoolSettings,
    currentSession,
    setCurrentSession,
    allSessions,
    autoDetectedSession,
    sessionStartMonth,
    setSessionStartMonth,
    autoGenerateSessions,
    setAutoGenerateSessions,
    addCustomSession,
    removeCustomSession,
    togglePinSession,
    toggleArchiveSession,
    resetSessionsToAuto,
    language,
    setLanguage,
  } = useAcademic();
  const { theme, setTheme } = useTheme();

  const [formData, setFormData] = useState({
    schoolName: schoolSettings.schoolName,
    tagline: schoolSettings.tagline,
    address: schoolSettings.address,
    phone: schoolSettings.phone,
    email: schoolSettings.email,
    website: schoolSettings.website,
    currencySymbol: schoolSettings.currencySymbol,
  });

  const [saved, setSaved] = useState(false);
  const [newSessionInput, setNewSessionInput] = useState('');
  const [sessionMsg, setSessionMsg] = useState<{ type: 'error' | 'success'; text: string } | null>(null);
  const [showArchived, setShowArchived] = useState(false);

  const activeSessionItems = useMemo(
    () => allSessions.filter((item) => !item.isArchived),
    [allSessions]
  );

  const archivedSessionItems = useMemo(
    () => allSessions.filter((item) => item.isArchived),
    [allSessions]
  );

  const nextQuickSession = useMemo(() => {
    const years = allSessions
      .map((s) => {
        const match = s.id.match(/\d{4}/);
        return match ? parseInt(match[0], 10) : 0;
      })
      .filter((y) => y > 0);
    const maxYear = years.length > 0 ? Math.max(...years) : new Date().getFullYear();
    return formatSessionLabel(maxYear + 1, sessionStartMonth);
  }, [allSessions, sessionStartMonth]);

  const handleAddSession = (value?: string) => {
    const target = typeof value === 'string' ? value : newSessionInput;
    const res = addCustomSession(target);
    if (!res.ok) {
      setSessionMsg({ type: 'error', text: res.error || 'Could not add session.' });
      return;
    }
    if (typeof value !== 'string') {
      setNewSessionInput('');
    }
    setSessionMsg({ type: 'success', text: `Session "${target.trim()}" added.` });
    setTimeout(() => setSessionMsg(null), 2500);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl mx-auto">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2">
          <Sliders className="w-5 h-5 text-[var(--primary)]" />
          <span>Institutional & System Settings</span>
        </h2>
        <p className="text-xs text-[var(--text-muted)]">
          Configure School Identity, Academic Sessions, Currency & Theme Personalization
        </p>
      </div>

      {/* THEME SELECTION CARD */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <span>Active Interface Theme</span>
        </h3>
        <p className="text-xs text-[var(--text-muted)]">
          Select between the supplied designs. The selection persists per authenticated user.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {/* Option 1: White Theme */}
          <button
            type="button"
            onClick={() => setTheme('white')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'white'
                ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] shadow-lg bg-white text-slate-900'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--primary)] text-[var(--text-main)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Sun className="w-5 h-5 text-amber-500" />
              {theme === 'white' && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
            </div>
            <h4 className="font-bold text-xs">Theme 01 — Premium White</h4>
            <p className="text-[10px] text-slate-500 mt-1">Crisp off-white background with dark teal sidebar.</p>
          </button>

          {/* Option 2: Hybrid Aurora */}
          <button
            type="button"
            onClick={() => setTheme('aurora')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'aurora'
                ? 'border-emerald-400 ring-2 ring-emerald-400 shadow-xl bg-[#051F20] text-emerald-100'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Sparkles className="w-5 h-5 text-emerald-400" />
              {theme === 'aurora' && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
            </div>
            <h4 className="font-bold text-xs text-emerald-300">Theme 02 — Hybrid Aurora ⭐</h4>
            <p className="text-[10px] text-emerald-200/70 mt-1">Emerald + Ocean fusion with glowing glass panels.</p>
          </button>

          {/* Option 3: Ocean Blue */}
          <button
            type="button"
            onClick={() => setTheme('ocean')}
            className={`p-4 rounded-2xl border text-left transition-all ${
              theme === 'ocean'
                ? 'border-sky-400 ring-2 ring-sky-400 shadow-xl bg-[#041014] text-sky-100'
                : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400 text-[var(--text-main)]'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <Moon className="w-5 h-5 text-sky-400" />
              {theme === 'ocean' && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
            </div>
            <h4 className="font-bold text-xs text-sky-300">Theme 03 — Ocean Blue</h4>
            <p className="text-[10px] text-sky-200/70 mt-1">Deep navy and cyan high-contrast futuristic dark mode.</p>
          </button>
        </div>
      </div>

      {/* ACADEMIC SESSION MANAGER CARD (Auto-Generate + Manual Override) */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--primary)]" />
              <span>Academic Session Manager</span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                Auto: {autoDetectedSession}
              </span>
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
              Sessions auto-generate every year (2 upcoming + current + 5 past). Pin, archive, or add custom sessions here — the top header stays minimalist.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <button
              type="button"
              onClick={() => setAutoGenerateSessions(!autoGenerateSessions)}
              className={`px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all flex items-center gap-1.5 ${
                autoGenerateSessions
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-card)]'
              }`}
              title="Toggle automatic yearly session generation"
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  autoGenerateSessions ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                }`}
              />
              <span>Auto-Generate {autoGenerateSessions ? 'ON' : 'OFF'}</span>
            </button>

            <button
              type="button"
              onClick={resetSessionsToAuto}
              className="p-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all"
              title="Reset sessions to automatic defaults"
              aria-label="Reset sessions to automatic defaults"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Academic Calendar Cycle & Add Custom Session */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 text-xs">
          {/* Calendar Cycle Selector */}
          <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2">
            <label className="block text-[11px] font-bold text-[var(--text-main)]">
              Academic Year Cycle (Bangladesh)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setSessionStartMonth('jul')}
                className={`py-1.5 px-2.5 rounded-xl font-bold text-[11px] border transition-all ${
                  sessionStartMonth === 'jul'
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Jul – Jun (2026-27)
              </button>
              <button
                type="button"
                onClick={() => setSessionStartMonth('jan')}
                className={`py-1.5 px-2.5 rounded-xl font-bold text-[11px] border transition-all ${
                  sessionStartMonth === 'jan'
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                Jan – Dec (2026)
              </button>
            </div>
          </div>

          {/* Add Custom Session */}
          <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-[11px] font-bold text-[var(--text-main)]">
                Add Custom / Future Session
              </label>
              <button
                type="button"
                onClick={() => handleAddSession(nextQuickSession)}
                className="text-[10px] font-bold text-[var(--primary)] hover:underline flex items-center gap-0.5"
              >
                <Plus className="w-3 h-3" />
                <span>Quick add {nextQuickSession}</span>
              </button>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newSessionInput}
                onChange={(e) => {
                  setNewSessionInput(e.target.value);
                  if (sessionMsg) setSessionMsg(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSession();
                  }
                }}
                placeholder={sessionStartMonth === 'jul' ? 'e.g. 2029-30' : 'e.g. 2029'}
                className="flex-1 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
              <button
                type="button"
                onClick={() => handleAddSession()}
                className="px-3 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-[11px] flex items-center gap-1 transition-all shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>
            {sessionMsg && (
              <p
                className={`text-[10px] font-semibold ${
                  sessionMsg.type === 'error' ? 'text-rose-500' : 'text-emerald-500'
                }`}
              >
                {sessionMsg.text}
              </p>
            )}
          </div>
        </div>

        {/* Active Sessions Grid */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] px-1">
            <span className="font-bold text-[var(--text-main)]">
              Visible in Top Header ({activeSessionItems.length})
            </span>
            <span>★ Pinned sessions appear at the top</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {activeSessionItems.map((item) => {
              const isSelected = item.id === currentSession;
              return (
                <div
                  key={item.id}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl border transition-all ${
                    isSelected
                      ? 'border-[var(--primary)] bg-[var(--primary)]/10 shadow-sm'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--primary)]/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setCurrentSession(item.id)}
                    className="flex items-center gap-2 text-left min-w-0 flex-1"
                  >
                    <span
                      className={`text-xs font-black tracking-tight ${
                        isSelected ? 'text-[var(--primary)]' : 'text-[var(--text-main)]'
                      }`}
                    >
                      {item.id}
                    </span>

                    <div className="flex items-center gap-1 flex-wrap">
                      {isSelected && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-[var(--primary)] text-white font-bold">
                          Active
                        </span>
                      )}
                      {item.isCurrentAuto && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                          Current
                        </span>
                      )}
                      {item.isUpcoming && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-500 font-bold">
                          Upcoming
                        </span>
                      )}
                      {!item.isAuto && (
                        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 font-bold">
                          Custom
                        </span>
                      )}
                    </div>
                  </button>

                  <div className="flex items-center gap-1 ml-2 flex-shrink-0">
                    {/* Pin / Star */}
                    <button
                      type="button"
                      onClick={() => togglePinSession(item.id)}
                      className={`p-1.5 rounded-xl transition-all ${
                        item.isPinned
                          ? 'text-amber-400 bg-amber-500/15'
                          : 'text-[var(--text-muted)] hover:text-amber-400 hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                      title={item.isPinned ? 'Unpin from top' : 'Pin to top of header menu'}
                      aria-label={item.isPinned ? `Unpin ${item.id}` : `Pin ${item.id}`}
                    >
                      <Star className={`w-3.5 h-3.5 ${item.isPinned ? 'fill-amber-400' : ''}`} />
                    </button>

                    {/* Archive (hide from header dropdown) */}
                    <button
                      type="button"
                      disabled={activeSessionItems.length <= 1}
                      onClick={() => toggleArchiveSession(item.id)}
                      className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                      title="Archive (hide from top header)"
                      aria-label={`Archive ${item.id}`}
                    >
                      <Archive className="w-3.5 h-3.5" />
                    </button>

                    {/* Delete custom session */}
                    {!item.isAuto && (
                      <button
                        type="button"
                        onClick={() => removeCustomSession(item.id)}
                        className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                        title="Delete custom session"
                        aria-label={`Delete ${item.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Archived Sessions Collapsible */}
        {archivedSessionItems.length > 0 && (
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => setShowArchived(!showArchived)}
              className="flex items-center justify-between w-full text-[11px] font-bold text-[var(--text-muted)] hover:text-[var(--text-main)] py-1 transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Archive className="w-3.5 h-3.5" />
                <span>Archived Sessions ({archivedSessionItems.length})</span>
              </span>
              {showArchived ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showArchived && (
              <div className="mt-2 flex flex-wrap gap-2">
                {archivedSessionItems.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-xs"
                  >
                    <span className="text-[var(--text-muted)] font-semibold">{item.id}</span>
                    <button
                      type="button"
                      onClick={() => toggleArchiveSession(item.id)}
                      className="text-[10px] font-bold text-[var(--primary)] hover:underline flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* SCHOOL IDENTITY FORM */}
      <form onSubmit={handleSave} className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
        <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2 pb-2 border-b border-[var(--border-subtle)]">
          <Building className="w-4 h-4 text-[var(--primary)]" />
          <span>School Brand & Identification</span>
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">School Name</label>
            <input
              type="text"
              value={formData.schoolName}
              onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Institutional Tagline</label>
            <input
              type="text"
              value={formData.tagline}
              onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Phone Number</label>
            <input
              type="text"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Campus Address</label>
            <input
              type="text"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Default Currency</label>
            <div className="flex items-center space-x-2">
              <input
                type="text"
                disabled
                value="BDT (৳) - Bangladesh Taka"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-muted)] font-semibold"
              />
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1 text-[var(--text-main)]">Interface Language</label>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`flex-1 py-2 rounded-xl font-bold border transition-all ${
                  language === 'en'
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('bn')}
                className={`flex-1 py-2 rounded-xl font-bold border transition-all ${
                  language === 'bn'
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)]'
                    : 'border-[var(--border-subtle)] text-[var(--text-muted)]'
                }`}
              >
                বাংলা (Bengali)
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end space-x-3 pt-4 border-t border-[var(--border-subtle)]">
          {saved && (
            <span className="text-emerald-500 font-bold flex items-center space-x-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Settings saved successfully!</span>
            </span>
          )}
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
          >
            Save All Settings
          </button>
        </div>
      </form>
    </div>
  );
};
