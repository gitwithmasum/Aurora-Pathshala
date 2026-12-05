'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Database,
  Download,
  Upload,
  FileSpreadsheet,
  Activity,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  Cloud,
  RefreshCw,
} from 'lucide-react';
import { AdminConfigBundle, AuditLogEntry } from './admin-store';
import { SchoolSettings, Student } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { fetchFullCloudSchoolBackup } from '@/lib/supabase/media-storage';

interface BackupAuditTabProps {
  adminConfig: AdminConfigBundle;
  schoolSettings: SchoolSettings;
  students: Student[];
  sessions: string[];
  currentSession: string;
  onRestoreBackup: (bundle: Partial<AdminConfigBundle>, school?: Partial<SchoolSettings>) => void;
  onClearAuditLogs: () => void;
  onLogExport: (action: string, detail: string) => void;
}

export const BackupAuditTab: React.FC<BackupAuditTabProps> = ({
  adminConfig,
  schoolSettings,
  students,
  sessions,
  currentSession,
  onRestoreBackup,
  onClearAuditLogs,
  onLogExport,
}) => {
  const { activeSchool, isDemoMode } = useAuth();
  const restoreInputRef = useRef<HTMLInputElement>(null);
  const [categoryFilter, setCategoryFilter] = useState<'All' | AuditLogEntry['category']>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [cloudExporting, setCloudExporting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const filteredLogs = useMemo(() => {
    return adminConfig.auditLogs.filter((entry) => {
      const catMatch = categoryFilter === 'All' || entry.category === categoryFilter;
      const q = searchTerm.trim().toLowerCase();
      const textMatch =
        !q ||
        entry.action.toLowerCase().includes(q) ||
        entry.detail.toLowerCase().includes(q) ||
        entry.actor.toLowerCase().includes(q);
      return catMatch && textMatch;
    });
  }, [adminConfig.auditLogs, categoryFilter, searchTerm]);

  const showStatus = (type: 'success' | 'error', text: string) => {
    setStatusBanner({ type, text });
    setTimeout(() => setStatusBanner(null), 3500);
  };

  const triggerDownload = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportCloudDatabase = async () => {
    if (isDemoMode || !activeSchool?.schoolId || activeSchool.schoolId.startsWith('demo-')) {
      showStatus(
        'error',
        'Sign in with a live Cloud School to export PostgreSQL tables (or use Local JSON Backup below).'
      );
      return;
    }
    setCloudExporting(true);
    try {
      const backup = await fetchFullCloudSchoolBackup(activeSchool.schoolId);
      if (!backup) {
        showStatus('error', 'Could not reach Supabase Cloud database. Please try again.');
        return;
      }
      const today = new Date().toISOString().slice(0, 10);
      const safeCode = (activeSchool.schoolCode || 'school').toLowerCase().replace(/[^a-z0-9-]/g, '');
      const filename = `aurora-cloud-db-${safeCode}-${today}.json`;
      triggerDownload(JSON.stringify(backup, null, 2), filename, 'application/json');
      const summary = `${backup.counts.students} students, ${backup.counts.feeTransactions} fee receipts, ${backup.counts.attendanceRecords} attendance rows, ${backup.counts.notices} notices & ${backup.counts.moduleSnapshots} module snapshots`;
      onLogExport('Full Cloud PostgreSQL Backup Exported', summary);
      showStatus('success', `Cloud PostgreSQL backup downloaded (${summary}).`);
    } catch {
      showStatus('error', 'Cloud backup export failed. Check your connection.');
    } finally {
      setCloudExporting(false);
    }
  };

  const handleExportFullJSON = () => {
    const today = new Date().toISOString().slice(0, 10);
    const payload = {
      exportedAt: new Date().toISOString(),
      platform: 'Aurora Pathshala',
      currentSession,
      sessions,
      schoolSettings,
      adminConfig,
      students,
    };
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `aurora-pathshala-backup-${today}.json`,
      'application/json'
    );
    onLogExport('Full JSON Backup Exported', `Downloaded complete institutional snapshot (${students.length} students & all settings).`);
    showStatus('success', `Full backup downloaded (aurora-pathshala-backup-${today}.json).`);
  };

  const handleExportStudentsCSV = () => {
    const today = new Date().toISOString().slice(0, 10);
    const headers = ['Admission No', 'Name', 'Class', 'Section', 'Roll', 'Session', 'Contact', 'Status', 'Total Fee', 'Paid', 'Due'];
    const rows = students.map((s) => [
      s.admissionNo,
      `"${s.name.replace(/"/g, '""')}"`,
      s.class,
      s.section,
      s.roll,
      s.academicSession,
      s.contact,
      s.status,
      s.fees.totalFee,
      s.fees.paidAmount,
      s.fees.balance,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    triggerDownload(csv, `aurora-pathshala-students-${today}.csv`, 'text/csv;charset=utf-8;');
    onLogExport('Students Directory Exported (CSV)', `Exported ${students.length} student records to CSV.`);
    showStatus('success', `Students CSV exported (${students.length} records).`);
  };

  const handleRestoreFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        if (!parsed.adminConfig && !parsed.schoolSettings) {
          showStatus('error', 'Invalid backup file. Expected Aurora Pathshala JSON export.');
          return;
        }
        onRestoreBackup(parsed.adminConfig || {}, parsed.schoolSettings);
        showStatus('success', 'Backup restored successfully! All settings synced.');
      } catch {
        showStatus('error', 'Could not parse JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const severityStyles: Record<AuditLogEntry['severity'], { dot: string; text: string; badge: string }> = {
    success: {
      dot: 'bg-emerald-400',
      text: 'text-emerald-400',
      badge: 'bg-emerald-500/15 text-emerald-400',
    },
    info: {
      dot: 'bg-sky-400',
      text: 'text-sky-400',
      badge: 'bg-sky-500/15 text-sky-400',
    },
    warning: {
      dot: 'bg-amber-400',
      text: 'text-amber-400',
      badge: 'bg-amber-500/15 text-amber-400',
    },
    critical: {
      dot: 'bg-rose-400',
      text: 'text-rose-400',
      badge: 'bg-rose-500/15 text-rose-400',
    },
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start animate-fade-in">
      {/* LEFT (5 cols): BACKUP, EXPORT & RESTORE */}
      <div className="xl:col-span-5 glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[var(--border-subtle)]">
          <div className="w-8 h-8 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
            <Database className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-extrabold text-sm text-[var(--text-main)]">
              Backup, Export & Restore
            </h3>
            <p className="text-[11px] text-[var(--text-muted)]">
              Portable JSON snapshots & Excel-ready CSV exports
            </p>
          </div>
        </div>

        {/* Live Data Snapshot Metrics */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-center">
            <p className="text-lg font-black text-emerald-400">{students.length}</p>
            <p className="text-[10px] text-[var(--text-muted)] font-semibold">Students</p>
          </div>
          <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-center">
            <p className="text-lg font-black text-sky-400">{adminConfig.classes.length}</p>
            <p className="text-[10px] text-[var(--text-muted)] font-semibold">Classes</p>
          </div>
          <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-center">
            <p className="text-lg font-black text-amber-400">{sessions.length}</p>
            <p className="text-[10px] text-[var(--text-muted)] font-semibold">Sessions</p>
          </div>
        </div>

        {statusBanner && (
          <div
            className={`p-3 rounded-2xl border flex items-center gap-2 text-[11px] font-bold ${
              statusBanner.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-400'
                : 'bg-rose-500/10 border-rose-500/35 text-rose-400'
            }`}
          >
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
            )}
            <span>{statusBanner.text}</span>
          </div>
        )}

        {/* Action Cards */}
        <div className="space-y-2.5">
          <button
            type="button"
            disabled={cloudExporting}
            onClick={() => void handleExportCloudDatabase()}
            className="w-full p-3.5 rounded-2xl border border-cyan-500/40 bg-gradient-to-r from-cyan-500/15 to-emerald-500/10 hover:from-cyan-500/20 hover:to-emerald-500/15 transition-all flex items-center justify-between gap-3 text-left disabled:opacity-60"
          >
            <div>
              <p className="font-black text-cyan-600 dark:text-cyan-300 text-xs flex items-center gap-1.5">
                <span>1-Click Full Cloud PostgreSQL Backup (.JSON)</span>
              </p>
              <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                {cloudExporting
                  ? 'Fetching live rows from all 7 Supabase tables...'
                  : 'Live export of students, fee receipts, reversals, attendance, notices & all 12 modules'}
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-500 to-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              {cloudExporting ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <Cloud className="w-4 h-4" />
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportFullJSON}
            className="w-full p-3.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 hover:bg-emerald-500/15 transition-all flex items-center justify-between gap-3 text-left"
          >
            <div>
              <p className="font-black text-emerald-400 text-xs">Download Full System Backup (.JSON)</p>
              <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                Includes branding, roles, classes, holidays, gateways & students
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-emerald-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <Download className="w-4 h-4" />
            </div>
          </button>

          <button
            type="button"
            onClick={handleExportStudentsCSV}
            className="w-full p-3.5 rounded-2xl border border-sky-500/35 bg-sky-500/10 hover:bg-sky-500/15 transition-all flex items-center justify-between gap-3 text-left"
          >
            <div>
              <p className="font-black text-sky-400 text-xs">Export Student Directory (.CSV)</p>
              <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                Excel & Google Sheets ready roster with fee balances
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-sky-500 text-white flex items-center justify-center flex-shrink-0 shadow-md">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
          </button>

          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleRestoreFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="w-full p-3.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 hover:bg-amber-500/15 transition-all flex items-center justify-between gap-3 text-left"
          >
            <div>
              <p className="font-black text-amber-400 text-xs">Restore From Backup File (.JSON)</p>
              <p className="text-[10.5px] text-[var(--text-muted)] mt-0.5">
                Upload a previously exported Aurora Pathshala snapshot
              </p>
            </div>
            <div className="w-9 h-9 rounded-full bg-amber-500 text-slate-950 flex items-center justify-center flex-shrink-0 shadow-md">
              <Upload className="w-4 h-4" />
            </div>
          </button>
        </div>
      </div>

      {/* RIGHT (7 cols): LIVE AUDIT & ACTIVITY LOG */}
      <div className="xl:col-span-7 glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
                <span>Audit & Activity Log</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--text-muted)]">
                  {filteredLogs.length} events
                </span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Real-time trail of settings, permissions, fee & export events
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClearAuditLogs}
            className="px-3 py-1.5 rounded-full border border-[var(--border-subtle)] text-[10.5px] font-bold text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-400/40 flex items-center gap-1 transition-all self-start sm:self-center"
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear Log</span>
          </button>
        </div>

        {/* Category Pills & Search */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 flex-wrap">
            {(['All', 'Settings', 'Security', 'Finance', 'Academic'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1 rounded-full text-[10.5px] font-bold transition-all ${
                  categoryFilter === cat
                    ? 'bg-[var(--primary)] text-white shadow-sm'
                    : 'bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative sm:w-48">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter logs..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-[11px] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        {/* Timeline Feed */}
        <div className="space-y-2 max-h-[420px] overflow-y-auto ios-scroll pr-1.5">
          {filteredLogs.length === 0 ? (
            <div className="py-10 text-center text-[var(--text-muted)]">
              No audit events match your filter.
            </div>
          ) : (
            filteredLogs.map((log) => {
              const style = severityStyles[log.severity];
              return (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3"
                >
                  <span className={`w-2.5 h-2.5 rounded-full mt-1.5 flex-shrink-0 ${style.dot}`} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <h4 className={`font-bold text-xs ${style.text}`}>{log.action}</h4>
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">{log.timestamp}</span>
                    </div>
                    <p className="text-[11px] text-[var(--text-main)]/85 mt-0.5 leading-relaxed">
                      {log.detail}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full ${style.badge}`}>
                        {log.category}
                      </span>
                      <span className="text-[10px] text-[var(--text-muted)]">
                        by <strong className="text-[var(--text-main)]">{log.actor}</strong> ({log.role})
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
