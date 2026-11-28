'use client';

import React, { useState } from 'react';
import { Sliders, Sun, Moon, Sparkles, CheckCircle2, Globe, Building } from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { useTheme } from '@/lib/theme-context';

export const SchoolSettingsView: React.FC = () => {
  const { schoolSettings, updateSchoolSettings, currentSession, setCurrentSession, sessions, language, setLanguage } = useAcademic();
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
