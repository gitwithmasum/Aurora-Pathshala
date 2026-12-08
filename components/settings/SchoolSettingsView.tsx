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
  ShieldCheck,
  Layers,
  Printer,
  Database,
} from 'lucide-react';
import { useAcademic, formatSessionLabel } from '@/lib/academic-context';
import { useAuth } from '@/lib/auth-context';
import { onCloudModuleSync } from '@/lib/supabase/cloud-sync';
import { uploadSchoolMedia } from '@/lib/supabase/media-storage';
import { useTheme } from '@/lib/theme-context';
import {
  AdminConfigBundle,
  AuditLogEntry,
  getDefaultAdminConfig,
  loadAdminConfig,
  saveAdminConfig,
  formatNowTimestamp,
  compressImageFile,
} from './admin-store';
import { RolesPermissionsTab } from './RolesPermissionsTab';
import { CloudPortalAccountsPanel } from './CloudPortalAccountsPanel';
import { ClassesCalendarTab } from './ClassesCalendarTab';
import { PrintGatewaysTab } from './PrintGatewaysTab';
import { BackupAuditTab } from './BackupAuditTab';

type AdminTabKey = 'general' | 'roles' | 'classes' | 'print' | 'backup';

export const SchoolSettingsView: React.FC = () => {
  const {
    schoolSettings,
    updateSchoolSettings,
    currentSession,
    setCurrentSession,
    sessions,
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
    students,
    currentUser,
  } = useAcademic();
  const { theme, setTheme } = useTheme();
  const { activeSchool, isDemoMode } = useAuth();
  const cloudSchoolId = !isDemoMode && activeSchool?.schoolId ? activeSchool.schoolId : null;

  const [activeTab, setActiveTab] = useState<AdminTabKey>('general');
  const [adminConfig, setAdminConfig] = useState<AdminConfigBundle>(getDefaultAdminConfig);
  const [configHydrated, setConfigHydrated] = useState(false);

  // Hydrate Admin Control Center config from localStorage on client mount + live Cloud sync
  useEffect(() => {
    setAdminConfig(loadAdminConfig());
    setConfigHydrated(true);
    return onCloudModuleSync('admin_config', () => setAdminConfig(loadAdminConfig()));
  }, []);

  // Persist Admin Control Center config whenever updated
  useEffect(() => {
    if (!configHydrated) return;
    saveAdminConfig(adminConfig);
  }, [adminConfig, configHydrated]);

  const appendAudit = (
    category: AuditLogEntry['category'],
    severity: AuditLogEntry['severity'],
    action: string,
    detail: string,
    prevLogs?: AuditLogEntry[]
  ): AuditLogEntry[] => {
    const newEntry: AuditLogEntry = {
      id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: `Today, ${formatNowTimestamp()}`,
      actor: currentUser.name || 'Admin',
      role: 'Super Admin',
      category,
      severity,
      action,
      detail,
    };
    const base = prevLogs ?? adminConfig.auditLogs;
    return [newEntry, ...base].slice(0, 60);
  };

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
    setAdminConfig((prev) => ({
      ...prev,
      auditLogs: appendAudit(
        'Settings',
        'success',
        'Academic Session Added',
        `Added custom session "${target.trim()}" to the institutional calendar.`,
        prev.auditLogs
      ),
    }));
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
      const uploaded = await uploadSchoolMedia(dataUrl, {
        schoolId: cloudSchoolId,
        folder: 'branding',
        preservePng: true,
      });
      setFormData((prev) => ({ ...prev, schoolLogoUrl: uploaded.url }));
      updateSchoolSettings({ schoolLogoUrl: uploaded.url });
      setAdminConfig((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          'Settings',
          'success',
          'School Logo Updated',
          uploaded.storedInCloud
            ? 'Uploaded institutional school logo to Supabase Cloud Storage.'
            : 'Uploaded a new institutional circular school logo.',
          prev.auditLogs
        ),
      }));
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
      const uploaded = await uploadSchoolMedia(dataUrl, {
        schoolId: cloudSchoolId,
        folder: 'branding',
        maxDim: 1440,
        preservePng: false,
      });
      setFormData((prev) => ({ ...prev, bannerUrl: uploaded.url, showDashboardBanner: true }));
      updateSchoolSettings({ bannerUrl: uploaded.url, showDashboardBanner: true });
      setAdminConfig((prev) => ({
        ...prev,
        auditLogs: appendAudit(
          'Settings',
          'success',
          'Dashboard Hero Banner Updated',
          uploaded.storedInCloud
            ? 'Uploaded institutional cover banner to Supabase Cloud Storage.'
            : 'Uploaded a new institutional cover banner for the Dashboard.',
          prev.auditLogs
        ),
      }));
    } catch {
      setUploadError('Could not process banner image. Please try another file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSchoolSettings(formData);
    setAdminConfig((prev) => ({
      ...prev,
      auditLogs: appendAudit(
        'Settings',
        'success',
        'Institutional Identity Saved',
        `Updated branding details for "${formData.schoolName}" (EIIN: ${formData.eiin}).`,
        prev.auditLogs
      ),
    }));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const tabs: {
    id: AdminTabKey;
    label: string;
    icon: React.ElementType;
    activeAccent: string;
    iconColor: string;
  }[] = [
    {
      id: 'general',
      label: 'General & Branding',
      icon: Building,
      activeAccent: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40',
      iconColor: 'text-emerald-400',
    },
    {
      id: 'roles',
      label: 'Roles & Access',
      icon: ShieldCheck,
      activeAccent: 'bg-violet-500/15 text-violet-400 border-violet-400/40',
      iconColor: 'text-violet-400',
    },
    {
      id: 'classes',
      label: 'Classes & Calendar',
      icon: Layers,
      activeAccent: 'bg-sky-500/15 text-sky-400 border-sky-400/40',
      iconColor: 'text-sky-400',
    },
    {
      id: 'print',
      label: 'Print & Gateways',
      icon: Printer,
      activeAccent: 'bg-pink-500/15 text-pink-400 border-pink-400/40',
      iconColor: 'text-pink-400',
    },
    {
      id: 'backup',
      label: 'Backup & Audit',
      icon: Database,
      activeAccent: 'bg-amber-500/15 text-amber-400 border-amber-400/40',
      iconColor: 'text-amber-400',
    },
  ];

  return (
    <div className="w-full space-y-5 animate-fade-in">
      {/* FULL-WIDTH TOP HEADER + iOS-INSPIRED SEGMENTED TAB BAR */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-500/20 via-teal-500/20 to-sky-500/20 border border-emerald-400/30 flex items-center justify-center text-emerald-400 shadow-sm flex-shrink-0">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-black text-[var(--text-main)] tracking-tight flex items-center gap-2 flex-wrap">
                <span>Admin Control Center</span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">
                  Session {currentSession}
                </span>
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Minimalist institutional setup — branding, sessions, roles, classes, gateways & audit trail
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setActiveView('dashboard')}
            className="glass-pill px-3.5 py-2 rounded-full text-xs font-bold text-cyan-400 hover:border-cyan-400/60 transition-all flex items-center gap-1.5 self-start sm:self-center"
          >
            <span>Preview Hero on Dashboard</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* iOS-Inspired Horizontal Segmented Capsule Tabs */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex-1 min-w-max px-3.5 py-2 rounded-full text-xs font-bold transition-all duration-200 flex items-center justify-center gap-1.5 border ${
                  isActive
                    ? `${tab.activeAccent} shadow-sm`
                    : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? tab.iconColor : 'opacity-75'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ================================================================== */}
      {/* TAB 1: GENERAL, BRANDING, THEME & ACADEMIC SESSION MANAGER         */}
      {/* ================================================================== */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fade-in">
          {/* LEFT COLUMN (7 cols): SCHOOL BRANDING, LOGO, BANNER & IDENTITY */}
          <form
            onSubmit={handleSave}
            className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-5 text-xs"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
              <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
                <Building className="w-4 h-4 text-emerald-400" />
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
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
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

            {/* LIVE MINI HERO BANNER PREVIEW */}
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
                  <div
                    className="absolute inset-0 pointer-events-none"
                    style={{
                      background:
                        'radial-gradient(circle 180px at 85% 15%, rgba(16,185,129,0.25), transparent 70%), radial-gradient(circle 180px at 32% 95%, rgba(34,211,238,0.2), transparent 70%)',
                    }}
                  />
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
                      <ImageIcon className="w-4 h-4 text-emerald-400" />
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
                    className="px-2.5 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white font-bold text-[10px] flex items-center gap-1 transition-all"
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
                      <ImageIcon className="w-4 h-4 text-sky-400" />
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
                    className="px-2.5 py-1.5 rounded-xl bg-sky-500/15 text-sky-400 hover:bg-sky-500 hover:text-white font-bold text-[10px] flex items-center gap-1 transition-all"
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
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Institutional Tagline</label>
                <input
                  type="text"
                  value={formData.tagline}
                  onChange={(e) => setFormData({ ...formData, tagline: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">EIIN Number</label>
                <input
                  type="text"
                  value={formData.eiin}
                  onChange={(e) => setFormData({ ...formData, eiin: e.target.value })}
                  placeholder="e.g. 134521"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-cyan-400 font-mono font-bold focus:outline-none focus:ring-1 focus:ring-cyan-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Education Board</label>
                <input
                  type="text"
                  value={formData.board}
                  onChange={(e) => setFormData({ ...formData, board: e.target.value })}
                  placeholder="e.g. Dhaka Board"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Phone Number</label>
                <input
                  type="text"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Official Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Campus Address</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Default Currency</label>
                <input
                  type="text"
                  disabled
                  value="BDT (৳) - Bangladesh Taka"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-emerald-400 font-bold"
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
                <span className="text-emerald-400 font-bold flex items-center space-x-1">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Settings saved!</span>
                </span>
              )}
              <button
                type="submit"
                className="px-6 py-2.5 rounded-full font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-md transition-all"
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
                    <Calendar className="w-4 h-4 text-cyan-400 flex-shrink-0" />
                    <span>Academic Sessions</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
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
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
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
                    className="p-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-cyan-400 hover:border-cyan-400 transition-all"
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
                    className="text-[10px] font-bold text-cyan-400 hover:underline flex items-center gap-0.5"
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
                    className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] bg-transparent text-[var(--text-main)] text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-cyan-400"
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
                      sessionMsg.type === 'error' ? 'text-rose-400' : 'text-emerald-400'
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
                  <span className="text-amber-400/90">★ Pinned stays on top</span>
                </div>

                <div className="space-y-1.5 max-h-60 overflow-y-auto ios-scroll pr-1.5">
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
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
                                Current
                              </span>
                            )}
                            {item.isUpcoming && (
                              <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-amber-500/15 text-amber-400 font-bold">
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
                    <div className="mt-2 flex flex-wrap gap-1.5 max-h-28 overflow-y-auto ios-scroll pr-1">
                      {archivedSessionItems.map((item) => (
                        <div
                          key={item.id}
                          className="flex items-center gap-2 px-2.5 py-1 rounded-full border border-[var(--border-subtle)] bg-black/5 dark:bg-white/5 text-xs"
                        >
                          <span className="text-[var(--text-muted)] font-semibold">{item.id}</span>
                          <button
                            type="button"
                            onClick={() => toggleArchiveSession(item.id)}
                            className="text-[10px] font-bold text-cyan-400 hover:underline flex items-center gap-0.5"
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
      )}

      {/* ================================================================== */}
      {/* TAB 2: ROLES, PORTAL ACCOUNTS & PERMISSIONS (RBAC)                 */}
      {/* ================================================================== */}
      {activeTab === 'roles' && (
        <div className="space-y-6">
          <CloudPortalAccountsPanel
            onAuditLog={(action, detail, severity = 'info') =>
              setAdminConfig((prev) => ({
                ...prev,
                auditLogs: appendAudit('Security', severity, action, detail, prev.auditLogs),
              }))
            }
          />
          <RolesPermissionsTab
            roles={adminConfig.roles}
            onUpdateRoles={(nextRoles, detail) =>
              setAdminConfig((prev) => ({
                ...prev,
                roles: nextRoles,
                auditLogs: appendAudit(
                  'Security',
                  'info',
                  'Role Permission Updated',
                  detail,
                  prev.auditLogs
                ),
              }))
            }
          />
        </div>
      )}

      {/* ================================================================== */}
      {/* TAB 3: CLASSES, SECTIONS, SHIFTS & HOLIDAY CALENDAR                */}
      {/* ================================================================== */}
      {activeTab === 'classes' && (
        <ClassesCalendarTab
          mediums={adminConfig.mediums}
          classes={adminConfig.classes}
          weekendDays={adminConfig.weekendDays}
          holidays={adminConfig.holidays}
          onUpdateMediums={(nextMediums, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              mediums: nextMediums,
              auditLogs: appendAudit('Academic', 'success', 'Curriculum Mediums Updated', detail, prev.auditLogs),
            }))
          }
          onUpdateClasses={(nextClasses, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              classes: nextClasses,
              auditLogs: appendAudit('Academic', 'info', 'Class Matrix Updated', detail, prev.auditLogs),
            }))
          }
          onUpdateWeekendDays={(nextWeekends, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              weekendDays: nextWeekends,
              auditLogs: appendAudit('Academic', 'info', 'Working Days Updated', detail, prev.auditLogs),
            }))
          }
          onUpdateHolidays={(nextHolidays, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              holidays: nextHolidays,
              auditLogs: appendAudit('Academic', 'success', 'Holiday Calendar Updated', detail, prev.auditLogs),
            }))
          }
        />
      )}

      {/* ================================================================== */}
      {/* TAB 4: DOCUMENT/PRINT BRANDING & PAYMENT/SMS GATEWAYS              */}
      {/* ================================================================== */}
      {activeTab === 'print' && (
        <PrintGatewaysTab
          schoolName={formData.schoolName}
          currentSession={currentSession}
          printBranding={adminConfig.printBranding}
          gateways={adminConfig.gateways}
          onUpdatePrintBranding={(nextPrint, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              printBranding: nextPrint,
              auditLogs: appendAudit('Settings', 'info', 'Print Branding Updated', detail, prev.auditLogs),
            }))
          }
          onUpdateGateways={(nextGateways, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              gateways: nextGateways,
              auditLogs: appendAudit('Finance', 'warning', 'Gateway / Alert Updated', detail, prev.auditLogs),
            }))
          }
        />
      )}

      {/* ================================================================== */}
      {/* TAB 5: BACKUP, EXPORT, RESTORE & AUDIT ACTIVITY LOG                */}
      {/* ================================================================== */}
      {activeTab === 'backup' && (
        <BackupAuditTab
          adminConfig={adminConfig}
          schoolSettings={schoolSettings}
          students={students}
          sessions={sessions}
          currentSession={currentSession}
          onRestoreBackup={(restoredBundle, restoredSchool) => {
            if (restoredSchool) {
              updateSchoolSettings(restoredSchool);
            }
            setAdminConfig((prev) => ({
              ...prev,
              ...restoredBundle,
              auditLogs: appendAudit(
                'Security',
                'warning',
                'System Snapshot Restored',
                'Restored institutional configuration from uploaded JSON backup file.',
                restoredBundle.auditLogs || prev.auditLogs
              ),
            }));
          }}
          onClearAuditLogs={() =>
            setAdminConfig((prev) => ({
              ...prev,
              auditLogs: appendAudit(
                'Security',
                'critical',
                'Audit Log Cleared',
                'Previous audit log entries were cleared by Super Admin.',
                []
              ),
            }))
          }
          onLogExport={(action, detail) =>
            setAdminConfig((prev) => ({
              ...prev,
              auditLogs: appendAudit('Security', 'warning', action, detail, prev.auditLogs),
            }))
          }
        />
      )}
    </div>
  );
};
