'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  Activity,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Search,
  RefreshCw,
  Settings,
  Lock,
  KeyRound,
  Mail,
  ShieldCheck,
  RotateCcw,
  FolderArchive,
  Calendar,
  ExternalLink,
  Loader2,
  Send,
  Save,
  HardDrive,
  AlertTriangle,
  Sparkles,
  Unlink,
  X,
} from 'lucide-react';
import { AdminConfigBundle, AuditLogEntry } from './admin-store';
import { SchoolSettings, Student } from '@/types';
import { useAuth } from '@/lib/auth-context';
import { useAcademic } from '@/lib/academic-context';
import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { GlassSelect } from '@/components/ui/GlassSelect';
import {
  exportMasterAllModulesExcel,
  generateMasterAllModulesExcelBlob,
} from '@/lib/master-excel-export';
import {
  BackupSettingsConfig,
  DEFAULT_BACKUP_CONFIG,
  DriveCloudFile,
  SavedBackupRecord,
  assembleLiveFullBackupPayload,
  buildBackupFilename,
  buildRecoveryKeyFileContent,
  decryptAndVerifyBackupEnvelope,
  encryptBackupPayload,
  formatBytes,
  getEnvGoogleDriveClientId,
  getKeyFingerprint,
  getOrCreateRecoveryKeyBase64,
  loadBackupSettings,
  loadDriveFilesCache,
  loadSavedBackupEnvelope,
  loadSavedBackups,
  parseRecoveryKeyFile,
  persistSavedBackups,
  requestGoogleDriveAccessToken,
  restoreSecondaryModulesFromBackup,
  sanitizeGoogleClientId,
  saveBackupSettings,
  saveDriveFilesCache,
  uploadBinaryFileToGoogleDrive,
  uploadEncryptedBackupToGoogleDrive,
  validateGoogleClientId,
} from '@/lib/backup-vault';

const autoBackupTriggeredInSession = new Set<string>();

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

const GoogleDriveEmblem: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 87.3 78" className={className} aria-hidden="true">
    <path
      d="m6.6 66.85 3.85 6.65c.8 1.4 1.95 2.5 3.3 3.3l13.75-23.8h-27.5c0 1.55.4 3.1 1.2 4.5z"
      fill="#0066da"
    />
    <path
      d="m43.65 25-13.75-23.8c-1.35.8-2.5 1.9-3.3 3.3l-25.4 44a9.06 9.06 0 0 0 -1.2 4.5h27.5z"
      fill="#00ac47"
    />
    <path
      d="m73.55 76.8c1.35-.8 2.5-1.9 3.3-3.3l1.6-2.75 7.65-13.25c.8-1.4 1.2-2.95 1.2-4.5h-27.502l5.852 11.5z"
      fill="#ea4335"
    />
    <path
      d="m43.65 25 13.75-23.8c-1.35-.8-2.9-1.2-4.5-1.2h-18.5c-1.6 0-3.15.45-4.5 1.2z"
      fill="#00832d"
    />
    <path
      d="m59.8 53h-32.3l-13.75 23.8c1.35.8 2.9 1.2 4.5 1.2h50.8c1.6 0 3.15-.45 4.5-1.2z"
      fill="#2684fc"
    />
    <path
      d="m73.4 26.5-12.7-22c-.8-1.4-1.95-2.5-3.3-3.3l-13.75 23.8 16.15 28h27.45c0-1.55-.4-3.1-1.2-4.5z"
      fill="#ffba00"
    />
  </svg>
);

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
  const { activeSchool, isDemoMode, user } = useAuth();
  const { notices } = useAcademic();
  const baseSchoolKey = activeSchool?.schoolId || 'demo-school';
  // Scope per signed-in user + school so every Google account gets its own isolated Drive & settings vault
  const schoolKey = user?.id ? `${baseSchoolKey}__${user.id}` : baseSchoolKey;
  const userEmail = user?.email || '';
  const schoolCode = activeSchool?.schoolCode || 'DVPS';
  const schoolName = schoolSettings.schoolName || activeSchool?.schoolName || 'Aurora Pathshala';

  const backupFileRef = useRef<HTMLInputElement>(null);
  const keyFileRef = useRef<HTMLInputElement>(null);

  const [config, setConfig] = useState<BackupSettingsConfig>(DEFAULT_BACKUP_CONFIG);
  const [hydratedKey, setHydratedKey] = useState<string>('');
  const [savedBackups, setSavedBackups] = useState<SavedBackupRecord[]>([]);
  const [driveFiles, setDriveFiles] = useState<DriveCloudFile[]>([]);
  const [recoveryKeyB64, setRecoveryKeyB64] = useState('');
  const [keyFingerprint, setKeyFingerprint] = useState('');

  // UI panels & interactive states
  const [showAutoConfig, setShowAutoConfig] = useState(false);
  const [showDriveSetup, setShowDriveSetup] = useState(false);
  const [driveAccessToken, setDriveAccessToken] = useState('');

  // Restore states
  const [restoreBackupFile, setRestoreBackupFile] = useState<File | null>(null);
  const [restoreKeyFile, setRestoreKeyFile] = useState<File | null>(null);
  const [restoreConfirmText, setRestoreConfirmText] = useState('');
  const [isRestoring, setIsRestoring] = useState(false);

  // Action loaders
  const [busyAction, setBusyAction] = useState<
    null | 'download' | 'excel' | 'manual' | 'drive' | 'driveExcel' | 'emailTest' | 'emailBackup'
  >(null);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [verifiedMap, setVerifiedMap] = useState<Record<string, 'ok' | 'fail'>>({});

  // Audit filter states
  const [categoryFilter, setCategoryFilter] = useState<'All' | AuditLogEntry['category']>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error' | 'info';
    text: string;
  } | null>(null);

  const showStatus = useCallback((type: 'success' | 'error' | 'info', text: string) => {
    setStatusBanner({ type, text });
    window.setTimeout(() => {
      setStatusBanner((prev) => (prev?.text === text ? null : prev));
    }, 5200);
  }, []);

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

  // Load persisted config, recovery key & saved backups on mount / school switch
  useEffect(() => {
    const loadedCfg = loadBackupSettings(schoolKey);
    if (!loadedCfg.emailSender && schoolSettings.email) {
      loadedCfg.emailSender = schoolSettings.email;
    }
    setConfig(loadedCfg);
    setSavedBackups(loadSavedBackups(schoolKey));
    setDriveFiles(loadDriveFilesCache(schoolKey));

    const key = getOrCreateRecoveryKeyBase64(schoolKey);
    setRecoveryKeyB64(key);
    void getKeyFingerprint(key).then(setKeyFingerprint);
    setHydratedKey(schoolKey);
  }, [schoolKey, schoolSettings.email]);

  const updateConfig = useCallback(
    (patch: Partial<BackupSettingsConfig>) => {
      setConfig((prev) => {
        const next = { ...prev, ...patch };
        saveBackupSettings(schoolKey, next);
        return next;
      });
    },
    [schoolKey]
  );

  // Core encrypted backup generator (shared across Auto, Manual, Download, Drive, Email, Pre-Restore Safety)
  const buildEncryptedSnapshot = useCallback(
    async (kind: 'auto' | 'manual' | 'safety') => {
      const key = recoveryKeyB64 || getOrCreateRecoveryKeyBase64(schoolKey);
      const { payload, summaryText } = await assembleLiveFullBackupPayload({
        schoolId: activeSchool?.schoolId,
        isDemoMode,
        schoolCode,
        schoolName,
        currentSession,
        sessions,
        schoolSettings,
        adminConfig,
        students,
        notices,
      });

      const envelope = await encryptBackupPayload({
        payload,
        schoolCode,
        schoolName,
        summaryText,
        keyBase64: key,
      });

      const envelopeJson = JSON.stringify(envelope, null, 2);
      const filename = buildBackupFilename(schoolCode, kind);
      const sizeBytes = new Blob([envelopeJson]).size;

      const record: SavedBackupRecord = {
        id: `bkp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        filename,
        createdAt: envelope.createdAt,
        sizeBytes,
        kind,
        encrypted: true,
        checksum: envelope.sha256,
        summaryText,
        envelopeJson,
      };

      return { record, envelopeJson, payload };
    },
    [
      recoveryKeyB64,
      schoolKey,
      activeSchool?.schoolId,
      isDemoMode,
      schoolCode,
      schoolName,
      currentSession,
      sessions,
      schoolSettings,
      adminConfig,
      students,
      notices,
    ]
  );

  // Helper to prepend a backup record into IndexedDB vault + React state
  const appendSavedBackupRecord = useCallback(
    async (record: SavedBackupRecord) => {
      const current = loadSavedBackups(schoolKey);
      const updated = await persistSavedBackups(
        schoolKey,
        [record, ...current],
        config.retentionCount
      );
      setSavedBackups(updated);
    },
    [schoolKey, config.retentionCount]
  );

  // Auto-Backup schedule check (runs strictly AFTER config hydrates & at most once per session)
  useEffect(() => {
    if (hydratedKey !== schoolKey) return;
    if (!config.autoBackupEnabled || !recoveryKeyB64) return;
    if (autoBackupTriggeredInSession.has(schoolKey)) return;

    const intervalMs =
      config.frequency === '12h'
        ? 12 * 60 * 60 * 1000
        : config.frequency === 'weekly'
        ? 7 * 24 * 60 * 60 * 1000
        : 24 * 60 * 60 * 1000;

    const lastMs = config.lastAutoBackupAt ? new Date(config.lastAutoBackupAt).getTime() : 0;
    if (Date.now() - lastMs < intervalMs) return;

    autoBackupTriggeredInSession.add(schoolKey);
    let cancelled = false;
    const runAuto = async () => {
      try {
        const { record, envelopeJson } = await buildEncryptedSnapshot('auto');
        if (cancelled) return;

        let finalRecord = record;

        // If user enabled daily auto-backup to their own Google Drive, attempt silent upload (zero popup!)
        const cidCheck = validateGoogleClientId(config.googleDriveClientId);
        if (config.googleDriveConnected && config.googleDriveAutoDaily && cidCheck.valid) {
          try {
            const silentAuth = await requestGoogleDriveAccessToken(
              cidCheck.cleaned,
              '',
              userEmail || undefined
            );
            if (silentAuth.accessToken) {
              setDriveAccessToken(silentAuth.accessToken);
              const uploaded = await uploadEncryptedBackupToGoogleDrive({
                accessToken: silentAuth.accessToken,
                filename: record.filename,
                envelopeJson,
                schoolFolderName: `${schoolName} (${schoolCode})`,
              });
              if (uploaded.ok && uploaded.file) {
                finalRecord = {
                  ...record,
                  driveFileId: uploaded.file.id,
                  driveWebLink: uploaded.file.webViewLink,
                };
                setDriveFiles((prev) => {
                  const next = [uploaded.file!, ...prev.filter((f) => f.id !== uploaded.file!.id)];
                  saveDriveFilesCache(schoolKey, next);
                  return next;
                });
              }
            }
          } catch {
            // Silent Drive token expired — skip quietly without interrupting user with a popup
          }
        }

        await appendSavedBackupRecord(finalRecord);
        updateConfig({ lastAutoBackupAt: finalRecord.createdAt });
        onLogExport(
          finalRecord.driveFileId
            ? 'Automatic Backup Created & Uploaded to Google Drive'
            : 'Automatic Encrypted Backup Created',
          `${finalRecord.filename} (${finalRecord.summaryText})`
        );
      } catch {
        autoBackupTriggeredInSession.delete(schoolKey);
      }
    };
    void runAuto();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydratedKey, config.autoBackupEnabled, schoolKey, recoveryKeyB64]);

  // 1. Download Full Backup (.json.enc)
  const handleDownloadFullBackup = async () => {
    setBusyAction('download');
    try {
      const { record, envelopeJson } = await buildEncryptedSnapshot('manual');
      triggerDownload(envelopeJson, record.filename, 'application/octet-stream');
      await appendSavedBackupRecord(record);
      onLogExport('Encrypted Full Backup Downloaded', `${record.filename} • ${record.summaryText}`);
      showStatus(
        'success',
        `Encrypted full backup downloaded (${record.filename} — ${formatBytes(record.sizeBytes)}).`
      );
    } catch {
      showStatus('error', 'Could not generate encrypted backup. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  // 1B. Master Multi-Sheet Excel Workbook (.xlsx) containing EVERY Sidebar Module
  const handleExportMasterExcel = async () => {
    setBusyAction('excel');
    try {
      const result = await exportMasterAllModulesExcel({
        schoolCode,
        schoolName,
        currentSession,
        sessions,
        schoolSettings,
        adminConfig,
        students,
        notices,
      });
      onLogExport(
        'Master All-Modules Excel Exported (.xlsx)',
        `${result.filename} (${result.sheetCount} sheets, ${result.totalRows} total records across all Sidebar modules)`
      );
      showStatus(
        'success',
        `Master Excel downloaded (${result.filename}) — ${result.sheetCount} sheets covering every Sidebar module!`
      );
    } catch {
      showStatus('error', 'Could not build Master Excel workbook. Please try again.');
    } finally {
      setBusyAction(null);
    }
  };

  // Optional Plain JSON & Students CSV quick exports
  const handleExportPlainJson = async () => {
    setBusyAction('download');
    try {
      const { payload, summaryText } = await assembleLiveFullBackupPayload({
        schoolId: activeSchool?.schoolId,
        isDemoMode,
        schoolCode,
        schoolName,
        currentSession,
        sessions,
        schoolSettings,
        adminConfig,
        students,
        notices,
      });
      const today = new Date().toISOString().slice(0, 10);
      const filename = `aurora-plain-${schoolCode.toLowerCase()}-${today}.json`;
      triggerDownload(JSON.stringify(payload, null, 2), filename, 'application/json');
      onLogExport('Plain JSON Snapshot Exported', summaryText);
      showStatus('success', `Plain JSON backup downloaded (${filename}).`);
    } catch {
      showStatus('error', 'Plain JSON export failed.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleExportStudentsCSV = () => {
    const today = new Date().toISOString().slice(0, 10);
    const headers = [
      'Admission No',
      'Name',
      'Class',
      'Section',
      'Roll',
      'Session',
      'Contact',
      'Status',
      'Total Fee',
      'Paid',
      'Due',
    ];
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
    triggerDownload(csv, `aurora-students-${schoolCode.toLowerCase()}-${today}.csv`, 'text/csv;charset=utf-8;');
    onLogExport('Students Directory Exported (CSV)', `Exported ${students.length} students to CSV.`);
    showStatus('success', `Students CSV exported (${students.length} records).`);
  };

  // 2. Create Manual Backup into Saved Backups Vault
  const handleCreateManualBackup = async () => {
    setBusyAction('manual');
    try {
      const { record } = await buildEncryptedSnapshot('manual');
      await appendSavedBackupRecord(record);
      onLogExport('Manual Encrypted Backup Saved', `${record.filename} (${formatBytes(record.sizeBytes)})`);
      showStatus(
        'success',
        `Manual encrypted backup saved to Encrypted Vault (${record.filename} — ${formatBytes(record.sizeBytes)}).`
      );
    } catch {
      showStatus('error', 'Failed to create manual backup.');
    } finally {
      setBusyAction(null);
    }
  };

  // 3. Download Backup Recovery Key (.key)
  const handleDownloadRecoveryKey = () => {
    const key = recoveryKeyB64 || getOrCreateRecoveryKeyBase64(schoolKey);
    const content = buildRecoveryKeyFileContent({
      schoolName,
      schoolCode,
      keyBase64: key,
      fingerprint: keyFingerprint || 'ACTIVE',
    });
    const filename = `aurora-recovery-${schoolCode.toLowerCase()}.key`;
    triggerDownload(content, filename, 'application/json');
    onLogExport('Backup Recovery Key Downloaded', `Downloaded AES-256 recovery key (${filename}).`);
    showStatus(
      'success',
      `Recovery Key downloaded (${filename}). Store it separately from your backup files!`
    );
  };

  // 4. Restore Backup (with automatic pre-restore Safety Backup + RESTORE confirmation gate)
  const handleExecuteRestore = async () => {
    if (!restoreBackupFile) {
      showStatus('error', 'Please choose a backup file (.json.enc or .json) first.');
      return;
    }
    if (restoreConfirmText.trim().toUpperCase() !== 'RESTORE') {
      showStatus('error', 'Type RESTORE in the confirmation box to proceed.');
      return;
    }

    setIsRestoring(true);
    try {
      // Step A: Create verified pre-restore safety snapshot before changing anything
      const { record: safetyRecord } = await buildEncryptedSnapshot('safety');
      await appendSavedBackupRecord(safetyRecord);

      // Step B: Read key (either uploaded .key file or local device key)
      let activeKey = recoveryKeyB64 || getOrCreateRecoveryKeyBase64(schoolKey);
      if (restoreKeyFile) {
        const keyText = await restoreKeyFile.text();
        const parsedKey = parseRecoveryKeyFile(keyText);
        if (!parsedKey) {
          showStatus('error', 'Invalid Recovery Key (.key) file selected.');
          return;
        }
        activeKey = parsedKey;
      }

      // Step C: Decrypt & verify SHA-256 checksum
      const backupText = await restoreBackupFile.text();
      const result = await decryptAndVerifyBackupEnvelope(backupText, activeKey);
      if (!result.ok || !result.payload) {
        showStatus('error', result.error || 'Backup restore failed — no data was changed.');
        return;
      }

      const restoredAdmin = (result.payload.adminConfig || {}) as Partial<AdminConfigBundle>;
      const restoredSchool = result.payload.schoolSettings as Partial<SchoolSettings> | undefined;

      if (!result.payload.adminConfig && !result.payload.schoolSettings) {
        showStatus('error', 'Backup file did not contain valid Aurora Pathshala settings.');
        return;
      }

      onRestoreBackup(restoredAdmin, restoredSchool);
      const restoredModuleCount = restoreSecondaryModulesFromBackup(result.payload);
      onLogExport(
        'Verified Full Backup Restored',
        `Restored ${restoreBackupFile.name} (${restoredModuleCount + 2} modules, SHA-256 verified). Pre-restore safety copy: ${safetyRecord.filename}`
      );
      showStatus(
        'success',
        `All modules restored & SHA-256 verified! Safety snapshot (${safetyRecord.filename}) was saved automatically.`
      );
      setRestoreBackupFile(null);
      setRestoreKeyFile(null);
      setRestoreConfirmText('');
      if (backupFileRef.current) backupFileRef.current.value = '';
      if (keyFileRef.current) keyFileRef.current.value = '';
    } catch {
      showStatus('error', 'Restore aborted due to unexpected error — no data was modified.');
    } finally {
      setIsRestoring(false);
    }
  };

  // 5. Google Drive Cloud Backup (Connect & Upload via Google Identity Services + Drive API v3)
  const handleConnectGoogleDrive = async () => {
    const check = validateGoogleClientId(config.googleDriveClientId);
    if (!check.valid) {
      setShowDriveSetup(true);
      showStatus('error', check.reason || 'Please enter a valid Google OAuth Web Client ID.');
      return;
    }

    if (check.cleaned !== config.googleDriveClientId) {
      updateConfig({ googleDriveClientId: check.cleaned });
    }

    setBusyAction('drive');
    try {
      const auth = await requestGoogleDriveAccessToken(
        check.cleaned,
        'consent',
        userEmail || undefined
      );
      if (!auth.accessToken) {
        setShowDriveSetup(true);
        showStatus('error', auth.error || 'Google Drive sign-in was cancelled.');
        return;
      }
      setDriveAccessToken(auth.accessToken);
      updateConfig({
        googleDriveConnected: true,
        googleDriveClientId: check.cleaned,
        googleDriveAccountEmail: userEmail || config.googleDriveAccountEmail,
      });
      setShowDriveSetup(false);
      onLogExport(
        'Google Drive Cloud Backup Connected',
        `Authorized personal Google Drive (${userEmail || 'active Google account'}, drive.file scope).`
      );
      showStatus(
        'success',
        `Connected to ${userEmail ? `${userEmail}'s` : 'your'} Google Drive! Click "Upload Backup to Drive" anytime.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleUploadBackupToDrive = async () => {
    const check = validateGoogleClientId(config.googleDriveClientId);
    if (!check.valid) {
      setShowDriveSetup(true);
      showStatus(
        'error',
        check.reason || 'Paste a valid Google OAuth Web Client ID ending in .apps.googleusercontent.com.'
      );
      return;
    }

    setBusyAction('drive');
    try {
      let token = driveAccessToken;
      if (!token) {
        const auth = await requestGoogleDriveAccessToken(
          check.cleaned,
          config.googleDriveConnected ? '' : 'consent',
          userEmail || undefined
        );
        if (!auth.accessToken) {
          setShowDriveSetup(true);
          showStatus('error', auth.error || 'Google Drive authorization required.');
          return;
        }
        token = auth.accessToken;
        setDriveAccessToken(token);
        updateConfig({
          googleDriveConnected: true,
          googleDriveClientId: check.cleaned,
          googleDriveAccountEmail: userEmail || config.googleDriveAccountEmail,
        });
      }

      const { record, envelopeJson } = await buildEncryptedSnapshot('manual');
      const uploaded = await uploadEncryptedBackupToGoogleDrive({
        accessToken: token,
        filename: record.filename,
        envelopeJson,
        schoolFolderName: `${schoolName} (${schoolCode})`,
      });

      if (!uploaded.ok || !uploaded.file) {
        setDriveAccessToken('');
        showStatus('error', uploaded.error || 'Google Drive upload failed.');
        return;
      }

      const updatedRecord: SavedBackupRecord = {
        ...record,
        driveFileId: uploaded.file.id,
        driveWebLink: uploaded.file.webViewLink,
      };

      await appendSavedBackupRecord(updatedRecord);
      setDriveFiles((prev) => {
        const next = [uploaded.file!, ...prev.filter((f) => f.id !== uploaded.file!.id)];
        saveDriveFilesCache(schoolKey, next);
        return next;
      });

      onLogExport(
        'Google Drive Cloud Backup Uploaded',
        `${uploaded.file.name} (${formatBytes(uploaded.file.size)}) uploaded to Aurora Pathshala Backups folder.`
      );
      showStatus(
        'success',
        `Uploaded ${uploaded.file.name} directly to your Google Drive ("Aurora Pathshala Backups" folder)!`
      );
    } finally {
      setBusyAction(null);
    }
  };

  // 5B. Upload 16-Sheet Master Excel (.xlsx) directly to the user's Google Drive (opens in Google Sheets)
  const handleUploadMasterExcelToDrive = async () => {
    const check = validateGoogleClientId(config.googleDriveClientId);
    if (!check.valid) {
      setShowDriveSetup(true);
      showStatus(
        'error',
        check.reason || 'Paste a valid Google OAuth Web Client ID ending in .apps.googleusercontent.com.'
      );
      return;
    }

    setBusyAction('driveExcel');
    try {
      let token = driveAccessToken;
      if (!token) {
        const auth = await requestGoogleDriveAccessToken(
          check.cleaned,
          config.googleDriveConnected ? '' : 'consent',
          userEmail || undefined
        );
        if (!auth.accessToken) {
          setShowDriveSetup(true);
          showStatus('error', auth.error || 'Google Drive authorization required.');
          return;
        }
        token = auth.accessToken;
        setDriveAccessToken(token);
        updateConfig({
          googleDriveConnected: true,
          googleDriveClientId: check.cleaned,
          googleDriveAccountEmail: userEmail || config.googleDriveAccountEmail,
        });
      }

      const { blob, filename, sheetCount, totalRows } = await generateMasterAllModulesExcelBlob({
        schoolCode,
        schoolName,
        currentSession,
        sessions,
        schoolSettings,
        adminConfig,
        students,
        notices,
      });

      const uploaded = await uploadBinaryFileToGoogleDrive({
        accessToken: token,
        filename,
        blob,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        schoolFolderName: `${schoolName} (${schoolCode})`,
      });

      if (!uploaded.ok || !uploaded.file) {
        setDriveAccessToken('');
        showStatus('error', uploaded.error || 'Google Drive Excel upload failed.');
        return;
      }

      setDriveFiles((prev) => {
        const next = [uploaded.file!, ...prev.filter((f) => f.id !== uploaded.file!.id)];
        saveDriveFilesCache(schoolKey, next);
        return next;
      });

      onLogExport(
        'Master Excel Uploaded to Google Drive',
        `${uploaded.file.name} (${sheetCount} sheets, ${totalRows} rows) saved to Aurora Pathshala Backups folder.`
      );
      showStatus(
        'success',
        `Master Excel (${sheetCount} sheets) uploaded to your Google Drive! Click "Open in Drive" to view in Google Sheets.`
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleDisconnectDrive = () => {
    setDriveAccessToken('');
    updateConfig({ googleDriveConnected: false });
    showStatus('info', 'Disconnected Google Drive session.');
  };

  // 6. Email Backup (Save Settings, Send Test Email, Email Encrypted Backup Now via Resend)
  const parseRecipients = (raw: string) =>
    raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

  const handleSaveEmailSettings = () => {
    const recipients = parseRecipients(config.emailRecipients);
    const hasRecipients = recipients.length > 0;
    updateConfig({ emailEnabled: hasRecipients });
    onLogExport(
      'Email Backup Settings Saved',
      hasRecipients ? `Recipients: ${recipients.join(', ')}` : 'Email backup recipients cleared'
    );
    showStatus('success', 'Email backup configuration saved.');
  };

  const getBearerToken = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return '';
    const { data } = await supabase.auth.getSession();
    return data.session?.access_token || '';
  };

  const handleSendTestEmail = async () => {
    const recipients = parseRecipients(config.emailRecipients);
    if (recipients.length === 0) {
      showStatus('error', 'Enter at least one recipient email in "Send Backup To" first.');
      return;
    }

    setBusyAction('emailTest');
    try {
      const token = await getBearerToken();
      const res = await fetch('/api/backup/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode: 'test',
          schoolId: activeSchool?.schoolId || '',
          schoolName,
          schoolCode,
          recipients,
          replyTo: config.emailSender.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showStatus('error', data.error || 'Could not send test email.');
        return;
      }
      updateConfig({ emailEnabled: true });
      onLogExport('Backup Test Email Sent', `Verified delivery to ${recipients.join(', ')}.`);
      showStatus('success', data.message || `Test email sent to ${recipients.join(', ')}!`);
    } catch {
      showStatus('error', 'Network error while sending test email.');
    } finally {
      setBusyAction(null);
    }
  };

  const handleEmailBackupNow = async () => {
    const recipients = parseRecipients(config.emailRecipients);
    if (recipients.length === 0) {
      showStatus('error', 'Enter at least one recipient email in "Send Backup To" first.');
      return;
    }

    setBusyAction('emailBackup');
    try {
      const { record, envelopeJson } = await buildEncryptedSnapshot('manual');
      const token = await getBearerToken();
      const res = await fetch('/api/backup/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          mode: 'backup',
          schoolId: activeSchool?.schoolId || '',
          schoolName,
          schoolCode,
          recipients,
          replyTo: config.emailSender.trim(),
          filename: record.filename,
          summaryText: record.summaryText,
          checksum: record.checksum,
          envelopeJson,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        showStatus('error', data.error || 'Could not email backup.');
        return;
      }

      updateConfig({ emailEnabled: true });
      await appendSavedBackupRecord(record);
      onLogExport(
        'Encrypted Backup Emailed',
        `${record.filename} emailed to ${recipients.join(', ')}.`
      );
      showStatus('success', data.message || `Encrypted backup emailed to ${recipients.join(', ')}!`);
    } catch {
      showStatus('error', 'Network error while sending encrypted email backup.');
    } finally {
      setBusyAction(null);
    }
  };

  // 7. Saved Backups Table Actions (Download & Real Cryptographic Integrity Verify)
  const handleDownloadSavedRecord = async (rec: SavedBackupRecord) => {
    const raw = await loadSavedBackupEnvelope(rec);
    if (raw) {
      triggerDownload(raw, rec.filename, 'application/octet-stream');
      showStatus('success', `Downloaded ${rec.filename}.`);
      return;
    }
    showStatus('error', 'This older backup archive is metadata only; create a fresh backup above.');
  };

  const handleVerifySavedRecord = async (rec: SavedBackupRecord) => {
    setVerifyingId(rec.id);
    try {
      const raw = await loadSavedBackupEnvelope(rec);
      if (!raw) {
        setVerifiedMap((prev) => ({ ...prev, [rec.id]: 'fail' }));
        showStatus('error', 'Archive blob not cached on this device for verification.');
        return;
      }
      const key = recoveryKeyB64 || getOrCreateRecoveryKeyBase64(schoolKey);
      const check = await decryptAndVerifyBackupEnvelope(raw, key);
      if (check.ok && check.checksumValid) {
        setVerifiedMap((prev) => ({ ...prev, [rec.id]: 'ok' }));
        showStatus(
          'success',
          `Verified ${rec.filename} — AES-256 decryption & SHA-256 checksum 100% intact!`
        );
      } else {
        setVerifiedMap((prev) => ({ ...prev, [rec.id]: 'fail' }));
        showStatus('error', check.error || 'Backup integrity verification failed.');
      }
    } finally {
      setVerifyingId(null);
    }
  };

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

  const freqLabel =
    config.frequency === '12h'
      ? 'every 12 hours'
      : config.frequency === 'weekly'
      ? 'every week'
      : 'every day';

  const formatShortDate = (iso: string) => {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return iso;
    return `${dt.toISOString().slice(0, 10)} at ${dt.toTimeString().slice(0, 5)}`;
  };

  return (
    <div className="space-y-5 animate-fade-in text-xs">
      {/* Live Global Toast Banner */}
      {statusBanner && (
        <div
          className={`p-3.5 rounded-2xl border flex items-center gap-2.5 text-xs font-bold shadow-md animate-fade-in ${
            statusBanner.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
              : statusBanner.type === 'info'
              ? 'bg-sky-500/15 border-sky-500/40 text-sky-400'
              : 'bg-rose-500/15 border-rose-500/40 text-rose-400'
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

      {/* ===================================================================== */}
      {/* 1. AUTOMATIC BACKUP CARD                                              */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-indigo-400/25 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-400/35 text-indigo-400 flex items-center justify-center flex-shrink-0">
              <RefreshCw className="w-5 h-5" />
            </div>
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                  Automatic Backup
                </h3>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                    config.autoBackupEnabled
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/35'
                      : 'bg-amber-500/15 text-amber-400 border-amber-400/35'
                  }`}
                >
                  {config.autoBackupEnabled ? `ON — ${freqLabel}` : 'PAUSED'}
                </span>
              </div>

              <div className="space-y-1 text-[11.5px] text-[var(--text-muted)]">
                <p className="flex flex-wrap items-center gap-1.5">
                  <HardDrive className="w-3.5 h-3.5 text-indigo-400 flex-shrink-0" />
                  <strong className="text-[var(--text-main)]">Cloud &amp; Device Vault:</strong>
                  <span>
                    {config.lastAutoBackupAt
                      ? `Last automatic backup ${formatShortDate(config.lastAutoBackupAt)} (${savedBackups.length} kept)`
                      : `Ready — will auto-snapshot on schedule (${savedBackups.length} kept)`}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <GoogleDriveEmblem className="w-3.5 h-3.5 flex-shrink-0" />
                  <strong className="text-[var(--text-main)]">Google Drive:</strong>
                  <span className={config.googleDriveConnected ? 'text-emerald-400 font-bold' : ''}>
                    {config.googleDriveConnected ? 'ON (Connected)' : 'OFF — connect below'}
                  </span>
                </p>
                <p className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
                  <strong className="text-[var(--text-main)]">Email:</strong>
                  <span className={config.emailEnabled ? 'text-emerald-400 font-bold' : ''}>
                    {config.emailEnabled && config.emailRecipients
                      ? `ON — ${config.emailRecipients}`
                      : 'OFF — set up below'}
                  </span>
                </p>
              </div>

              <div className="pt-1 flex flex-wrap items-center gap-2 text-[11px]">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-sky-500/10 border border-sky-400/25 text-sky-400 font-mono font-bold">
                  <FolderArchive className="w-3.5 h-3.5" />
                  <span>
                    Encrypted Vault: {schoolCode.toUpperCase()} (AES-256-GCM • IndexedDB + Cloud)
                  </span>
                </span>
              </div>
              <p className="text-[10.5px] text-[var(--text-muted)]">
                Runs automatically when Admin Settings opens if the previous snapshot is older than the configured schedule.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowAutoConfig((v) => !v)}
            className="px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--primary)] text-[var(--text-main)] font-bold inline-flex items-center gap-1.5 transition-all"
          >
            <Settings className="w-3.5 h-3.5 text-[var(--primary)]" />
            <span>Configure</span>
          </button>
        </div>

        {/* Inline Configure Panel */}
        {showAutoConfig && (
          <div className="pt-4 border-t border-[var(--border-subtle)] grid grid-cols-1 sm:grid-cols-3 gap-4 animate-fade-in">
            <div className="flex items-center justify-between p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
              <div>
                <p className="font-bold text-[var(--text-main)]">Auto Schedule</p>
                <p className="text-[10.5px] text-[var(--text-muted)]">Encrypted snapshots</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={config.autoBackupEnabled}
                onClick={() => updateConfig({ autoBackupEnabled: !config.autoBackupEnabled })}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  config.autoBackupEnabled ? 'bg-emerald-500' : 'bg-slate-400/40'
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                    config.autoBackupEnabled ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-[var(--text-main)]">Backup Frequency</label>
              <GlassSelect
                value={config.frequency}
                onChange={(val) =>
                  updateConfig({ frequency: val as BackupSettingsConfig['frequency'] })
                }
                options={[
                  { value: 'daily', label: 'Every Day (24 hours)' },
                  { value: '12h', label: 'Every 12 Hours' },
                  { value: 'weekly', label: 'Weekly (7 days)' },
                ]}
                className="w-full px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-semibold"
                ariaLabel="Backup frequency"
              />
            </div>

            <div className="space-y-1">
              <label className="block font-bold text-[var(--text-main)]">Snapshots Kept</label>
              <GlassSelect
                value={String(config.retentionCount)}
                onChange={(val) => updateConfig({ retentionCount: Number(val) || 10 })}
                options={[
                  { value: '5', label: 'Keep latest 5 backups' },
                  { value: '10', label: 'Keep latest 10 backups' },
                  { value: '20', label: 'Keep latest 20 backups' },
                ]}
                className="w-full px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-semibold"
                ariaLabel="Retention count"
              />
            </div>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 2 & 3. DOWNLOAD FULL BACKUP + CREATE MANUAL BACKUP (2-COLUMN ROW)     */}
      {/* ===================================================================== */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Download Full Backup */}
        <div className="glass-panel rounded-3xl p-5 border border-emerald-400/30 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">Download Full Backup</h3>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Fresh encrypted backup of <strong>all 12 Sidebar modules</strong> (Students, Fees,
                Academics, Exams, Marks, Staff, Payroll, Finance, Notices &amp; Settings) or download
                a <strong>16-Sheet Master Excel (.xlsx)</strong> workbook.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleDownloadFullBackup()}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-60"
            >
              {busyAction === 'download' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              <span>Download Full Backup</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExportMasterExcel()}
              className="px-4 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-black shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-60"
              title="Download a single Excel (.xlsx) file with 16 sheets covering every Sidebar module"
            >
              {busyAction === 'excel' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Master Excel (.xlsx)</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleExportPlainJson()}
              className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400/50 text-[var(--text-main)] font-bold inline-flex items-center gap-1.5 transition-all"
              title="Download human-readable unencrypted JSON of all 12 modules"
            >
              <span>.JSON</span>
            </button>

            <button
              type="button"
              onClick={handleExportStudentsCSV}
              className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/50 text-sky-400 font-bold inline-flex items-center gap-1.5 transition-all"
              title="Export Students CSV"
            >
              <span>CSV</span>
            </button>
          </div>
        </div>

        {/* Create Manual Backup */}
        <div className="glass-panel rounded-3xl p-5 border border-amber-400/30 flex flex-col justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-400 flex items-center justify-center flex-shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-black text-[var(--text-main)]">Create Manual Backup</h3>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Save an encrypted full backup (database + records + SHA-256 seal) straight into your
                Saved Backups &amp; Cloud Vault right now.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleCreateManualBackup()}
              className="px-4 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-60"
            >
              {busyAction === 'manual' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Sparkles className="w-4 h-4" />
              )}
              <span>+ Create Backup Now</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 4. RESTORE BACKUP CARD (SAFETY SNAPSHOT + .KEY + RESTORE GATE)        */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-rose-400/30 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-400 flex items-center justify-center flex-shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div className="max-w-2xl">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                Restore Backup
              </h3>
              <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
                Upload a full encrypted backup (<code>.json.enc</code>) or plain Aurora{' '}
                <code>.json</code> export. A verified safety backup of your current data is created
                automatically before anything is overwritten — if that safety backup cannot be
                created, the restore is stopped and nothing is changed.
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full bg-rose-500/15 border border-rose-400/35 text-rose-400 text-[10.5px] font-black inline-flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>This will replace all current data</span>
          </span>
        </div>

        {/* File Picker 1: Backup File */}
        <div className="space-y-2">
          <input
            ref={backupFileRef}
            type="file"
            accept=".enc,.json,application/json,application/octet-stream"
            onChange={(e) => setRestoreBackupFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => backupFileRef.current?.click()}
                className="px-3.5 py-1.5 rounded-xl bg-violet-500/15 border border-violet-400/35 text-violet-400 font-bold inline-flex items-center gap-1.5 hover:bg-violet-500 hover:text-white transition-all flex-shrink-0"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Choose Backup File</span>
              </button>
              <span className="text-[11.5px] font-mono text-[var(--text-muted)] truncate">
                {restoreBackupFile ? restoreBackupFile.name : 'No file chosen'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {restoreBackupFile && (
                <button
                  type="button"
                  onClick={() => {
                    setRestoreBackupFile(null);
                    if (backupFileRef.current) backupFileRef.current.value = '';
                  }}
                  title="Clear selected backup file"
                  className="p-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-rose-400 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => backupFileRef.current?.click()}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] font-bold hover:border-[var(--primary)] transition-all"
              >
                Browse
              </button>
            </div>
          </div>
        </div>

        {/* File Picker 2: Optional Recovery Key File */}
        <div className="space-y-2">
          <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1.5">
            <KeyRound className="w-3.5 h-3.5 text-amber-400 flex-shrink-0" />
            <span>
              Restoring on a <strong>NEW / different computer</strong>? Also select the Recovery Key
              file (<code>.key</code>) of the computer the backup was made on (not needed on the same
              computer):
            </span>
          </p>
          <input
            ref={keyFileRef}
            type="file"
            accept=".key,.json,.txt"
            onChange={(e) => setRestoreKeyFile(e.target.files?.[0] || null)}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => keyFileRef.current?.click()}
                className="px-3.5 py-1.5 rounded-xl bg-amber-500/15 border border-amber-400/35 text-amber-400 font-bold inline-flex items-center gap-1.5 hover:bg-amber-500 hover:text-white transition-all flex-shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>Choose Recovery Key File</span>
              </button>
              <span className="text-[11.5px] font-mono text-[var(--text-muted)] truncate">
                {restoreKeyFile ? restoreKeyFile.name : 'Using this device key automatically'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              {restoreKeyFile && (
                <button
                  type="button"
                  onClick={() => {
                    setRestoreKeyFile(null);
                    if (keyFileRef.current) keyFileRef.current.value = '';
                  }}
                  title="Clear selected recovery key file"
                  className="p-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-rose-400 transition-all"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() => keyFileRef.current?.click()}
                className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)] text-[var(--text-main)] font-bold hover:border-[var(--primary)] transition-all"
              >
                Browse
              </button>
            </div>
          </div>
        </div>

        {/* RESTORE Confirmation Row */}
        <div className="space-y-1.5 pt-1">
          <label className="block text-[11px] font-bold text-[var(--text-muted)]">
            Type <strong className="text-[var(--text-main)] font-mono">RESTORE</strong> below to
            confirm you understand this replaces all current data:
          </label>
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <input
              type="text"
              value={restoreConfirmText}
              onChange={(e) => setRestoreConfirmText(e.target.value)}
              placeholder="Type RESTORE to confirm"
              className="flex-1 px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold focus:outline-none focus:ring-1 focus:ring-rose-400"
            />
            <button
              type="button"
              disabled={
                isRestoring ||
                !restoreBackupFile ||
                restoreConfirmText.trim().toUpperCase() !== 'RESTORE'
              }
              onClick={() => void handleExecuteRestore()}
              className="px-6 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-black shadow-md inline-flex items-center justify-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isRestoring ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <RotateCcw className="w-4 h-4" />
              )}
              <span>{isRestoring ? 'Verifying & Restoring...' : 'Restore Now'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 5. BACKUP RECOVERY KEY CARD                                           */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-amber-400/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5 max-w-2xl">
          <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/35 text-amber-400 flex items-center justify-center flex-shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                Backup Recovery Key
              </h3>
              {keyFingerprint && (
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/35 text-amber-400 font-mono text-[10px] font-bold">
                  KEY ID: {keyFingerprint}
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] leading-relaxed">
              All backups are locked (AES-256-GCM encrypted) with a key stored on this device. If
              this computer fails, your encrypted backups can be opened on a new computer only with
              this key file. Download it once and keep it safe (separate drive / email) — never
              share it with anyone else.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleDownloadRecoveryKey}
          className="px-5 py-2.5 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-black shadow-md inline-flex items-center gap-2 transition-all flex-shrink-0"
        >
          <KeyRound className="w-4 h-4" />
          <span>Download Recovery Key</span>
        </button>
      </div>

      {/* ===================================================================== */}
      {/* 6. GOOGLE DRIVE CLOUD BACKUP CARD                                     */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-sky-400/35 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-white border border-sky-300/60 shadow-sm flex items-center justify-center flex-shrink-0">
              <GoogleDriveEmblem className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                Google Drive Cloud Backup
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10.5px] font-black border ${
                    config.googleDriveConnected
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-400/35'
                      : 'bg-sky-500/15 text-sky-400 border-sky-400/35'
                  }`}
                >
                  <CheckCircle2 className="w-3 h-3" />
                  <span>
                    {config.googleDriveConnected
                      ? 'Connected to Google Drive'
                      : 'Ready to Connect Google Drive'}
                  </span>
                </span>
                {(userEmail || config.googleDriveAccountEmail) && (
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-400 font-mono text-[10px] font-bold">
                    Drive ID: {userEmail || config.googleDriveAccountEmail}
                  </span>
                )}
              </div>

              <p className="text-[11px] text-[var(--text-muted)]">
                Backs up <strong>all 12 Sidebar modules</strong> directly to your own Google Drive
                folder: <code>Aurora Pathshala Backups / {schoolName}</code>
              </p>

              <label className="flex items-center gap-2 pt-1 cursor-pointer font-semibold text-[var(--text-main)]">
                <input
                  type="checkbox"
                  checked={config.googleDriveAutoDaily}
                  onChange={(e) => updateConfig({ googleDriveAutoDaily: e.target.checked })}
                  className="accent-sky-600 w-3.5 h-3.5 rounded"
                />
                <span>Daily automatic backup to Google Drive too (recommended)</span>
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleUploadBackupToDrive()}
              className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-60"
            >
              {busyAction === 'drive' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              <span>Upload Backup to Drive</span>
            </button>

            <button
              type="button"
              disabled={busyAction !== null}
              onClick={() => void handleUploadMasterExcelToDrive()}
              className="px-4 py-2.5 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-black shadow-md inline-flex items-center gap-2 transition-all disabled:opacity-60"
              title="Upload 16-Sheet Master Excel (.xlsx) directly to Google Drive / Google Sheets"
            >
              {busyAction === 'driveExcel' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-4 h-4" />
              )}
              <span>Upload Master Excel to Drive</span>
            </button>

            <button
              type="button"
              onClick={() =>
                config.googleDriveConnected && !showDriveSetup
                  ? setShowDriveSetup(true)
                  : setShowDriveSetup((v) => !v)
              }
              title="Configure Google Drive OAuth Connection"
              className="w-10 h-10 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-sky-400/60 text-[var(--text-main)] flex items-center justify-center transition-all"
            >
              <Settings className="w-4 h-4" />
            </button>

            {config.googleDriveConnected && (
              <button
                type="button"
                onClick={handleDisconnectDrive}
                title="Disconnect Google Drive"
                className="w-10 h-10 rounded-2xl border border-rose-400/35 bg-rose-500/10 hover:bg-rose-500 hover:text-white text-rose-400 flex items-center justify-center transition-all"
              >
                <Unlink className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Optional Google Drive OAuth Client Setup Drawer */}
        {showDriveSetup && (
          <div className="p-4 rounded-2xl border border-sky-400/30 bg-sky-500/[0.06] space-y-3 animate-fade-in">
            <div className="space-y-1">
              <label className="block font-black text-[var(--text-main)]">
                Google OAuth 2.0 Web Client ID (One-Time Setup)
              </label>
              <p className="text-[11px] text-[var(--text-muted)]">
                Uses strict <code>drive.file</code> scope — Aurora Pathshala can only access its own{' '}
                <strong>Aurora Pathshala Backups</strong> folder in your Google Drive.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={config.googleDriveClientId}
                onChange={(e) =>
                  updateConfig({ googleDriveClientId: sanitizeGoogleClientId(e.target.value) })
                }
                placeholder="1234567890-xxxxxxxx.apps.googleusercontent.com"
                className="flex-1 px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-mono text-xs"
              />
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={() => void handleConnectGoogleDrive()}
                className="px-4 py-2 rounded-2xl bg-sky-600 hover:bg-sky-500 text-white font-black shadow inline-flex items-center justify-center gap-1.5 transition-all"
              >
                <span>Save &amp; Connect Drive</span>
              </button>
              {getEnvGoogleDriveClientId() &&
                config.googleDriveClientId !== getEnvGoogleDriveClientId() && (
                  <button
                    type="button"
                    onClick={() =>
                      updateConfig({ googleDriveClientId: getEnvGoogleDriveClientId() })
                    }
                    className="px-3 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold hover:border-sky-400 transition-all"
                  >
                    Use Default
                  </button>
                )}
              <a
                href="https://drive.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold inline-flex items-center justify-center gap-1.5 hover:border-sky-400 transition-all"
              >
                <span>Open Drive</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <p className="text-[10.5px] text-[var(--text-muted)]">
              Troubleshooting <strong>Error 401: invalid_client</strong>: Copy the exact{' '}
              <strong>Web Client ID</strong> (ends with <code>.apps.googleusercontent.com</code>, NOT
              the Client Secret <code>GOCSPX-...</code>) from{' '}
              <strong>Google Cloud Console &rarr; APIs &amp; Services &rarr; Credentials</strong>{' '}
              and ensure <code>https://aurora-pathshala.vercel.app</code> is listed under{' '}
              <strong>Authorized JavaScript origins</strong>.
            </p>
          </div>
        )}

        {/* Cloud Backups on Google Drive List */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5">
          <p className="font-black text-[var(--text-main)]">
            Cloud Backups on Google Drive ({driveFiles.length}):
          </p>
          {driveFiles.length === 0 ? (
            <p className="text-[11px] text-[var(--text-muted)]">
              No cloud backups on Google Drive yet. Click &ldquo;Upload Backup to Drive&rdquo; to
              create your first encrypted cloud copy.
            </p>
          ) : (
            <div className="space-y-2">
              {driveFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-mono font-bold text-[var(--text-main)] truncate">
                        {file.name}
                      </p>
                      {file.name.endsWith('.xlsx') ? (
                        <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-400 text-[9.5px] font-black">
                          Excel • 16 Sheets
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 text-[9.5px] font-black">
                          AES-256 Vault
                        </span>
                      )}
                    </div>
                    <p className="text-[10.5px] text-[var(--text-muted)]">
                      {formatShortDate(file.createdTime)} • {formatBytes(file.size)}
                    </p>
                  </div>
                  {file.webViewLink && (
                    <a
                      href={file.webViewLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1 rounded-full bg-sky-500/15 border border-sky-400/35 text-sky-400 font-bold text-[10.5px] inline-flex items-center gap-1 hover:bg-sky-500 hover:text-white transition-all"
                    >
                      <span>Open in Drive</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* 7. EMAIL BACKUP CARD (POWERED BY LIVE RESEND CLOUD MAILER)            */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 border border-violet-400/35 space-y-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-violet-500/15 border border-violet-400/35 text-violet-400 flex items-center justify-center flex-shrink-0">
            <Mail className="w-5 h-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
                Email Backup
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 text-[10px] font-black">
                Cloud Mailer Active
              </span>
            </div>
            <p className="text-[11.5px] text-[var(--text-muted)] mt-0.5 leading-relaxed">
              Sends the AES-256 encrypted backup (<code>.json.enc</code>) to your inbox as an
              attachment — automatically every day and/or whenever you click &ldquo;Email Backup
              Now&rdquo;.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
          <div className="sm:col-span-6 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Sender / Reply-To Email
            </label>
            <input
              type="email"
              value={config.emailSender}
              onChange={(e) => updateConfig({ emailSender: e.target.value })}
              placeholder="yourschool@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
            />
          </div>

          <div className="sm:col-span-6 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Delivery Engine
            </label>
            <div className="w-full px-3.5 py-2.5 rounded-2xl border border-emerald-400/35 bg-emerald-500/10 text-emerald-400 font-bold flex items-center justify-between">
              <span>Aurora Cloud Mailer (Resend API)</span>
              <ShieldCheck className="w-4 h-4 flex-shrink-0" />
            </div>
          </div>

          <div className="sm:col-span-7 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Send Backup To (One or more emails, comma separated)
            </label>
            <input
              type="text"
              value={config.emailRecipients}
              onChange={(e) => updateConfig({ emailRecipients: e.target.value })}
              placeholder="owner@gmail.com, principal@gmail.com"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
            />
          </div>

          <div className="sm:col-span-3 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Mail Gateway
            </label>
            <input
              type="text"
              readOnly
              value="api.resend.com"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] font-mono focus:outline-none cursor-default"
            />
          </div>

          <div className="sm:col-span-2 space-y-1">
            <label className="block text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
              Protocol
            </label>
            <input
              type="text"
              readOnly
              value="443 (TLS)"
              className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] font-mono focus:outline-none cursor-default"
            />
          </div>
        </div>

        <label className="inline-flex items-center gap-2 cursor-pointer font-semibold text-[var(--text-main)]">
          <input
            type="checkbox"
            checked={config.emailAutoDaily}
            onChange={(e) => updateConfig({ emailAutoDaily: e.target.checked })}
            className="accent-violet-600 w-3.5 h-3.5 rounded"
          />
          <span>Email the automatic backup every day</span>
        </label>

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleSaveEmailSettings}
            className="px-4 py-2.5 rounded-2xl bg-violet-600 hover:bg-violet-500 text-white font-black shadow-md inline-flex items-center gap-1.5 transition-all"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Settings</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleSendTestEmail()}
            className="px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-violet-400/60 text-[var(--text-main)] font-bold inline-flex items-center gap-1.5 transition-all disabled:opacity-60"
          >
            {busyAction === 'emailTest' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Send className="w-3.5 h-3.5 text-sky-400" />
            )}
            <span>Send Test Email</span>
          </button>

          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void handleEmailBackupNow()}
            className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-black shadow-md inline-flex items-center gap-1.5 transition-all disabled:opacity-60"
          >
            {busyAction === 'emailBackup' ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Mail className="w-3.5 h-3.5" />
            )}
            <span>Email Backup Now</span>
          </button>
        </div>

        <p className="text-[10.5px] text-[var(--text-muted)]">
          Zero App-Password hassle: Aurora Pathshala uses your verified Resend Cloud Mailer to
          deliver encrypted <code>.json.enc</code> backups straight to Principal &amp; Owner inboxes.
        </p>
      </div>

      {/* ===================================================================== */}
      {/* 8. SAVED BACKUPS TABLE                                                */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl overflow-hidden border border-[var(--border-subtle)]">
        <div className="px-5 sm:px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center">
              <FolderArchive className="w-4 h-4" />
            </div>
            <h3 className="text-sm sm:text-base font-black text-[var(--text-main)]">
              Saved Backups ({savedBackups.length})
            </h3>
          </div>
          <span className="text-[10.5px] font-mono text-[var(--text-muted)]">
            AES-256-GCM • SHA-256 Checksummed
          </span>
        </div>

        {savedBackups.length === 0 ? (
          <div className="p-8 text-center text-[var(--text-muted)] space-y-2">
            <p className="font-bold text-[var(--text-main)]">No saved backups recorded yet.</p>
            <p className="text-[11px]">
              Click <strong>+ Create Backup Now</strong> or <strong>Download Full Backup</strong>{' '}
              above to create your first encrypted snapshot.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto ios-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[10px] font-black uppercase tracking-wider text-[var(--text-muted)]">
                  <th className="py-3 px-4 w-10">#</th>
                  <th className="py-3 px-4">File Name</th>
                  <th className="py-3 px-4 whitespace-nowrap">Date</th>
                  <th className="py-3 px-4 whitespace-nowrap">Size</th>
                  <th className="py-3 px-4 text-right">Download / Verify</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {savedBackups.map((rec, idx) => {
                  const vState = verifiedMap[rec.id];
                  return (
                    <tr key={rec.id} className="transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-muted)] align-top">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 space-y-1.5 min-w-[280px]">
                        <p className="font-mono font-black text-[var(--text-main)] break-all">
                          {rec.filename}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                          <span className="px-2 py-0.5 rounded-full bg-violet-500/15 border border-violet-400/30 text-violet-400">
                            Full (Data + Config)
                          </span>
                          {rec.encrypted && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
                              Encrypted
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400">
                            Checksummed
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-cyan-500/15 border border-cyan-400/30 text-cyan-400">
                            Encrypted Vault
                          </span>
                          {rec.driveFileId && (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400">
                              Google Drive
                            </span>
                          )}
                          {rec.kind === 'safety' && (
                            <span className="px-2 py-0.5 rounded-full bg-amber-500/15 border border-amber-400/30 text-amber-400">
                              Pre-Restore Safety
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] text-[var(--text-muted)] leading-snug">
                          {rec.summaryText}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-1 font-mono font-bold text-[var(--text-main)]">
                          <Calendar className="w-3.5 h-3.5 text-sky-400" />
                          <span>{rec.createdAt.slice(0, 10)}</span>
                        </div>
                        <p className="text-[10.5px] font-mono text-[var(--text-muted)] mt-0.5">
                          {new Date(rec.createdAt).toTimeString().slice(0, 5)}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[var(--text-main)] whitespace-nowrap align-top">
                        {formatBytes(rec.sizeBytes)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap align-top">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleDownloadSavedRecord(rec)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 hover:bg-emerald-500 hover:text-white font-bold inline-flex items-center gap-1 transition-all"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Download</span>
                          </button>
                          <button
                            type="button"
                            disabled={verifyingId === rec.id}
                            onClick={() => void handleVerifySavedRecord(rec)}
                            className={`px-3 py-1.5 rounded-xl border font-bold inline-flex items-center gap-1 transition-all ${
                              vState === 'ok'
                                ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-400'
                                : vState === 'fail'
                                ? 'bg-rose-500/15 border-rose-400/40 text-rose-400'
                                : 'bg-sky-500/15 border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white'
                            }`}
                          >
                            {verifyingId === rec.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : vState === 'ok' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : (
                              <Search className="w-3.5 h-3.5" />
                            )}
                            <span>{vState === 'ok' ? 'Verified' : 'Verify'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 9. LIVE AUDIT & ACTIVITY LOG (PRESERVED IN FULL BELOW VAULT)          */}
      {/* ===================================================================== */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-rose-500/15 border border-rose-400/30 flex items-center justify-center text-rose-400">
              <Activity className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm text-[var(--text-main)] flex items-center gap-2">
                <span>Audit &amp; Activity Log</span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/10 text-[var(--text-muted)]">
                  {filteredLogs.length} events
                </span>
              </h3>
              <p className="text-[11px] text-[var(--text-muted)]">
                Real-time trail of backup, restore, settings, permissions &amp; fee events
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

          <div className="relative sm:w-52">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter audit logs..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-[11px] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>
        </div>

        <div className="space-y-2 max-h-[360px] overflow-y-auto ios-scroll pr-1.5">
          {filteredLogs.length === 0 ? (
            <div className="py-8 text-center text-[var(--text-muted)]">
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
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">
                        {log.timestamp}
                      </span>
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
