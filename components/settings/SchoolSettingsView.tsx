'use client';

import React, { useState, useMemo, useEffect, useRef } from 'react';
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
  Image as ImageIcon,
  Upload,
  Eye,
  EyeOff,
  ExternalLink,
  X,
} from 'lucide-react';
import { useAcademic, formatSessionLabel } from '@/lib/academic-context';
import { useTheme } from '@/lib/theme-context';

// Resize & compress uploaded images cleanly so localStorage never overflows
function compressImageFile(
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.85,
  preserveTransparency = false
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image file'));
      img.onload = () => {
        let { width, height } = img;
        const ratio = Math.min(maxWidth / width, maxHeight / height, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const mime = preserveTransparency ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(mime, quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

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
    setActiveView,
  } = useAcademic();
  const { theme, setTheme } = useTheme();

  const [formData, setFormData] = useState({
    schoolName: schoolSettings.schoolName,
    tagline: schoolSettings.tagline,
    eiin: schoolSettings.eiin || '134521',
    board: schoolSettings.board || 'Dhaka Board',
    address: schoolSettings.address,
    phone: schoolSettings.phone,
    email: schoolSettings.email,
    website: schoolSettings.website,
    currencySymbol: schoolSettings.currencySymbol,
    schoolLogoUrl: schoolSettings.schoolLogoUrl || '',
    bannerUrl: schoolSettings.bannerUrl || '',
    showDashboardBanner: schoolSettings.showDashboardBanner !== false,
  });

  // Sync local form state when persisted schoolSettings hydrate on mount
  useEffect(() => {
    setFormData({
      schoolName: schoolSettings.schoolName,
      tagline: schoolSettings.tagline,
      eiin: schoolSettings.eiin || '134521',
      board: schoolSettings.board || 'Dhaka Board',
      address: schoolSettings.address,
      phone: schoolSettings.phone,
      email: schoolSettings.email,
      website: schoolSettings.website,
      currencySymbol: schoolSettings.currencySymbol,
      schoolLogoUrl: schoolSettings.schoolLogoUrl || '',
      bannerUrl: schoolSettings.bannerUrl || '',
      showDashboardBanner: schoolSettings.showDashboardBanner !== false,
    });
  }, [schoolSettings]);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const [saved, setSaved] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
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

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid PNG, JPG, or WebP image for the school logo.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 320, 320, 0.9, true);
      setFormData((prev) => ({ ...prev, schoolLogoUrl: dataUrl }));
      updateSchoolSettings({ schoolLogoUrl: dataUrl });
    } catch {
      setUploadError('Could not process school logo image. Please try another file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a valid JPG, PNG, or WebP image for the hero banner.');
      return;
    }
    try {
      const dataUrl = await compressImageFile(file, 1440, 540, 0.84, false);
      setFormData((prev) => ({ ...prev, bannerUrl: dataUrl, showDashboardBanner: true }));
      updateSchoolSettings({ bannerUrl: dataUrl, showDashboardBanner: true });
    } catch {
      setUploadError('Could not process banner image. Please try another file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolSettings(formData);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* FULL-WIDTH TOP HEADER BAR */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[var(--primary)]" />
            <span>Institutional & System Settings</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)] mt-0.5">
            Configure School Identity, Logo, Dashboard Hero Banner, Academic Sessions & Interface Theme
          </p>
        </div>

        <button
          type="button"
          onClick={() => setActiveView('dashboard')}
          className="glass-pill px-3.5 py-2 rounded-full text-xs font-bold text-[var(--primary)] hover:border-[var(--primary)] transition-all flex items-center gap-1.5 self-start sm:self-center"
        >
          <span>View Hero on Dashboard</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* RESPONSIVE FULL-WIDTH BENTO GRID (FITS BODY CLEANLY) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 cols): SCHOOL BRANDING, LOGO, BANNER & IDENTITY FORM */}
        <form
          onSubmit={handleSave}
          className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-5 text-xs"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
              <Building className="w-4 h-4 text-[var(--primary)]" />
              <span>School Brand, Logo & Dashboard Hero Banner</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                const next = !formData.showDashboardBanner;
                setFormData((prev) => ({ ...prev, showDashboardBanner: next }));
                updateSchoolSettings({ showDashboardBanner: next });
              }}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all flex items-center gap-1.5 ${
                formData.showDashboardBanner
                  ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                  : 'border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-card)]'
              }`}
              title="Toggle Dashboard Hero Banner visibility"
            >
              {formData.showDashboardBanner ? (
                <>
                  <Eye className="w-3 h-3" />
                  <span>Hero Visible</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3 h-3" />
                  <span>Hero Hidden</span>
                </>
              )}
            </button>
          </div>

          {/* LIVE MINI HERO BANNER PREVIEW (iOS-Inspired Circle Logo + Banner) */}
          <div className="relative rounded-[26px] overflow-hidden border border-[var(--border-subtle)] min-h-[144px] sm:min-h-[164px] flex items-center p-4 sm:p-5 shadow-lg">
            {formData.bannerUrl ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={formData.bannerUrl}
                  alt="School Hero Banner Preview"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-slate-950/30 backdrop-blur-[1px]" />
              </>
            ) : (
              <div className="absolute inset-0 bg-gradient-to-br from-[#06292B] via-[#0B4F55] to-[#05161A]">
                <div className="absolute -top-12 -right-12 w-48 h-48 rounded-full bg-emerald-400/20 blur-2xl" />
                <div className="absolute -bottom-12 left-1/3 w-44 h-44 rounded-full bg-cyan-400/15 blur-2xl" />
              </div>
            )}

            <div className="relative z-10 flex items-center gap-4 w-full">
              {/* iOS-Inspired Circular School Logo Pod */}
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full p-1 bg-white/15 backdrop-blur-xl ring-2 ring-white/35 shadow-[0_8px_28px_rgba(0,0,0,0.45)] flex items-center justify-center flex-shrink-0 overflow-hidden">
                {formData.schoolLogoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={formData.schoolLogoUrl}
                    alt={formData.schoolName}
                    className="w-full h-full rounded-full object-cover bg-white/90"
                  />
                ) : (
                  <div className="w-full h-full rounded-full bg-gradient-to-tr from-emerald-500/80 to-cyan-500/80 flex items-center justify-center text-white font-black text-xl">
                    {formData.schoolName.trim().slice(0, 2).toUpperCase() || 'AP'}
                  </div>
                )}
              </div>

              <div className="min-w-0 flex-1 text-white">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 border border-white/20 backdrop-blur-md">
                    Dashboard Hero Preview
                  </span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-emerald-200">
                    Session {currentSession}
                  </span>
                </div>
                <h4 className="text-base sm:text-lg font-black tracking-tight truncate mt-1 drop-shadow">
                  {formData.schoolName || 'Your School Name'}
                </h4>
                <p className="text-[11px] text-white/80 truncate">
                  {formData.tagline || 'Institutional Tagline'}
                  {formData.eiin ? ` • EIIN: ${formData.eiin}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* LOGO & BANNER UPLOAD CONTROLS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* School Logo Uploader */}
            <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-10 h-10 rounded-full border border-[var(--border-subtle)] bg-black/10 dark:bg-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {formData.schoolLogoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formData.schoolLogoUrl}
                      alt="School Logo"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-[11px] text-[var(--text-main)] truncate">School Logo</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">Circular iOS badge (1:1)</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white font-bold text-[10px] flex items-center gap-1 transition-all"
                >
                  <Upload className="w-3 h-3" />
                  <span>{formData.schoolLogoUrl ? 'Change' : 'Upload'}</span>
                </button>
                {formData.schoolLogoUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, schoolLogoUrl: '' }));
                      updateSchoolSettings({ schoolLogoUrl: '' });
                    }}
                    className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                    title="Remove school logo"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Hero Banner Uploader */}
            <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-12 h-10 rounded-xl border border-[var(--border-subtle)] bg-black/10 dark:bg-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                  {formData.bannerUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={formData.bannerUrl}
                      alt="School Banner"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-4 h-4 text-[var(--text-muted)]" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-bold text-[11px] text-[var(--text-main)] truncate">Hero Banner</p>
                  <p className="text-[10px] text-[var(--text-muted)] truncate">Dashboard cover (16:5)</p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <input
                  ref={bannerInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleBannerUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  className="px-2.5 py-1.5 rounded-xl bg-[var(--primary)]/15 text-[var(--primary)] hover:bg-[var(--primary)] hover:text-white font-bold text-[10px] flex items-center gap-1 transition-all"
                >
                  <Upload className="w-3 h-3" />
                  <span>{formData.bannerUrl ? 'Change' : 'Upload'}</span>
                </button>
                {formData.bannerUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormData((prev) => ({ ...prev, bannerUrl: '' }));
                      updateSchoolSettings({ bannerUrl: '' });
                    }}
                    className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-rose-500 hover:bg-rose-500/10 transition-all"
                    title="Reset to default Aurora gradient banner"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {uploadError && (
            <p className="text-[11px] font-semibold text-rose-500">{uploadError}</p>
          )}

          {/* SCHOOL IDENTITY FIELDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">School Name</label>
              <input
                type="text"
                value={formData.schoolName}
                onChange={(e) => setFormData({ ...formData, schoolName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Institutional Tagline</label>
              <input
                type="text"
                value={formData.tagline}
                onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">EIIN Number</label>
              <input
                type="text"
                value={formData.eiin}
                onChange={(e) => setFormData({ ...formData, eiin: e.target.value })}
                placeholder="e.g. 134521"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Education Board</label>
              <input
                type="text"
                value={formData.board}
                onChange={(e) => setFormData({ ...formData, board: e.target.value })}
                placeholder="e.g. Dhaka Board"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Phone Number</label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Campus Address</label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[var(--text-main)]">Default Currency</label>
              <input
                type="text"
                disabled
                value="BDT (৳) - Bangladesh Taka"
                className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-[var(--text-muted)] font-semibold"
              />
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
                <span>Settings saved!</span>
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

        {/* RIGHT COLUMN (5 cols): THEME PERSONALIZATION + ACADEMIC SESSION MANAGER */}
        <div className="xl:col-span-5 space-y-5">
          {/* THEME SELECTION CARD */}
          <div className="glass-panel rounded-3xl p-5 space-y-3.5">
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-emerald-400" />
                <span>Active Interface Theme</span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                Persists per authenticated user across sessions.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 xl:grid-cols-1 gap-2.5">
              {/* Option 1: White Theme */}
              <button
                type="button"
                onClick={() => setTheme('white')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                  theme === 'white'
                    ? 'border-[var(--primary)] ring-2 ring-[var(--primary)] shadow-lg bg-white text-slate-900'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--primary)] text-[var(--text-main)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Sun className="w-5 h-5 text-amber-500 flex-shrink-0" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs truncate">Theme 01 — Premium White</h4>
                    <p className="text-[10px] text-slate-500 truncate">Crisp off-white with dark teal sidebar.</p>
                  </div>
                </div>
                {theme === 'white' && <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />}
              </button>

              {/* Option 2: Hybrid Aurora */}
              <button
                type="button"
                onClick={() => setTheme('aurora')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                  theme === 'aurora'
                    ? 'border-emerald-400 ring-2 ring-emerald-400 shadow-xl bg-[#051F20] text-emerald-100'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Sparkles className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-emerald-300 truncate">Theme 02 — Hybrid Aurora ⭐</h4>
                    <p className="text-[10px] text-emerald-200/70 truncate">Emerald + Ocean glowing glass panels.</p>
                  </div>
                </div>
                {theme === 'aurora' && <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />}
              </button>

              {/* Option 3: Ocean Blue */}
              <button
                type="button"
                onClick={() => setTheme('ocean')}
                className={`p-3 rounded-2xl border text-left transition-all flex items-center justify-between gap-3 ${
                  theme === 'ocean'
                    ? 'border-sky-400 ring-2 ring-sky-400 shadow-xl bg-[#041014] text-sky-100'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400 text-[var(--text-main)]'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Moon className="w-5 h-5 text-sky-400 flex-shrink-0" />
                  <div className="min-w-0">
                    <h4 className="font-bold text-xs text-sky-300 truncate">Theme 03 — Ocean Blue</h4>
                    <p className="text-[10px] text-sky-200/70 truncate">Deep navy & cyan high-contrast dark mode.</p>
                  </div>
                </div>
                {theme === 'ocean' && <CheckCircle2 className="w-4 h-4 text-sky-400 flex-shrink-0" />}
              </button>
            </div>
          </div>

          {/* ACADEMIC SESSION MANAGER CARD */}
          <div className="glass-panel rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
              <div className="min-w-0">
                <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2 flex-wrap">
                  <Calendar className="w-4 h-4 text-[var(--primary)] flex-shrink-0" />
                  <span>Academic Sessions</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 font-bold">
                    Auto: {autoDetectedSession}
                  </span>
                </h3>
                <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                  Auto-generated yearly + custom overrides. Top header stays minimalist.
                </p>
              </div>

              <div className="flex items-center gap-1.5 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => setAutoGenerateSessions(!autoGenerateSessions)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all flex items-center gap-1 ${
                    autoGenerateSessions
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-500'
                      : 'border-[var(--border-subtle)] text-[var(--text-muted)] bg-[var(--bg-card)]'
                  }`}
                  title="Toggle automatic yearly session generation"
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      autoGenerateSessions ? 'bg-emerald-400 animate-pulse' : 'bg-slate-400'
                    }`}
                  />
                  <span>Auto {autoGenerateSessions ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={resetSessionsToAuto}
                  className="p-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--primary)] hover:border-[var(--primary)] transition-all"
                  title="Reset sessions to automatic defaults"
                  aria-label="Reset sessions to automatic defaults"
                >
                  <RefreshCw className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Academic Year Cycle */}
            <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2">
              <label className="block text-[11px] font-bold text-[var(--text-main)]">
                Academic Year Cycle (Bangladesh)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSessionStartMonth('jul')}
                  className={`py-1.5 px-2 rounded-xl font-bold text-[11px] border transition-all ${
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
                  className={`py-1.5 px-2 rounded-xl font-bold text-[11px] border transition-all ${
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
                  <span>Quick +{nextQuickSession}</span>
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
                  className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                />
                <button
                  type="button"
                  onClick={() => handleAddSession()}
                  className="px-3 py-1.5 rounded-xl bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold text-[11px] flex items-center gap-1 transition-all shadow-sm flex-shrink-0"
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

            {/* Active Sessions List */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-[10.5px] text-[var(--text-muted)] px-1">
                <span className="font-bold text-[var(--text-main)]">
                  Visible in Header ({activeSessionItems.length})
                </span>
                <span>★ Pinned stays on top</span>
              </div>

              <div className="space-y-1.5 max-h-64 overflow-y-auto pr-0.5">
                {activeSessionItems.map((item) => {
                  const isSelected = item.id === currentSession;
                  return (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between px-3 py-2 rounded-2xl border transition-all ${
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

                      <div className="flex items-center gap-0.5 ml-2 flex-shrink-0">
                        <button
                          type="button"
                          onClick={() => togglePinSession(item.id)}
                          className={`p-1.5 rounded-xl transition-all ${
                            item.isPinned
                              ? 'text-amber-400 bg-amber-500/15'
                              : 'text-[var(--text-muted)] hover:text-amber-400 hover:bg-black/5 dark:hover:bg-white/10'
                          }`}
                          title={item.isPinned ? 'Unpin from top' : 'Pin to top'}
                          aria-label={item.isPinned ? `Unpin ${item.id}` : `Pin ${item.id}`}
                        >
                          <Star className={`w-3.5 h-3.5 ${item.isPinned ? 'fill-amber-400' : ''}`} />
                        </button>

                        <button
                          type="button"
                          disabled={activeSessionItems.length <= 1}
                          onClick={() => toggleArchiveSession(item.id)}
                          className="p-1.5 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                          title="Archive (hide from header)"
                          aria-label={`Archive ${item.id}`}
                        >
                          <Archive className="w-3.5 h-3.5" />
                        </button>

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
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {archivedSessionItems.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-xs"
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
        </div>
      </div>
    </div>
  );
};
