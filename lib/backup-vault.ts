'use client';

import { fetchFullCloudSchoolBackup } from '@/lib/supabase/media-storage';
import { loadFeesState, saveFeesState, FeesModuleState } from '@/components/fees/fees-store';
import {
  loadAcademicsBundle,
  saveAcademicsBundle,
  AcademicsBundle,
} from '@/components/academics/academics-store';
import {
  loadCategoryBudgets,
  loadFinanceTransactions,
  saveCategoryBudgets,
  saveFinanceTransactions,
  CategoryBudget,
  FinanceTransaction,
} from '@/components/finance/finance-store';
import {
  loadPayrollLedger,
  loadStaffList,
  savePayrollLedger,
  saveStaffList,
  PayrollLedgerMap,
} from '@/components/staff/staff-store';
import {
  loadStudentsMeta,
  saveStudentsMeta,
  StudentsMetaBundle,
} from '@/components/students/students-store';
import { NoticeItem, StaffMember } from '@/types';

export interface BackupSettingsConfig {
  autoBackupEnabled: boolean;
  frequency: 'daily' | '12h' | 'weekly';
  retentionCount: number;
  lastAutoBackupAt: string | null;
  googleDriveConnected: boolean;
  googleDriveClientId: string;
  googleDriveAccountEmail: string;
  googleDriveAutoDaily: boolean;
  googleDriveFolderId: string;
  emailEnabled: boolean;
  emailSender: string;
  emailRecipients: string;
  emailAutoDaily: boolean;
  smtpServer: string;
  smtpPort: string;
}

export interface SavedBackupRecord {
  id: string;
  filename: string;
  createdAt: string;
  sizeBytes: number;
  kind: 'auto' | 'manual' | 'safety';
  encrypted: boolean;
  checksum: string;
  summaryText: string;
  driveFileId?: string;
  driveWebLink?: string;
  /** Lightweight fallback for environments without IndexedDB */
  envelopeJson?: string;
}

export interface EncryptedBackupEnvelope {
  format: 'AURORA_ENCRYPTED_BACKUP_V1';
  platform: 'Aurora Pathshala';
  schoolCode: string;
  schoolName: string;
  createdAt: string;
  algorithm: 'AES-256-GCM';
  keyFingerprint: string;
  ivBase64: string;
  ciphertextBase64: string;
  sha256: string;
  summaryText: string;
}

export interface DriveCloudFile {
  id: string;
  name: string;
  size: number;
  createdTime: string;
  webViewLink?: string;
}

export function getEnvGoogleDriveClientId(): string {
  const raw =
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID) || '';
  return sanitizeGoogleClientId(raw);
}

export function sanitizeGoogleClientId(raw: string): string {
  return raw
    .trim()
    .replace(/^["'`]+|["'`]+$/g, '')
    .replace(/\s+/g, '')
    .replace(/^\/?clients\//i, '');
}

export function validateGoogleClientId(raw: string): { valid: boolean; cleaned: string; reason?: string } {
  const cleaned = sanitizeGoogleClientId(raw);
  if (!cleaned) {
    return { valid: false, cleaned: '', reason: 'Enter your Google OAuth 2.0 Web Client ID.' };
  }
  if (cleaned.startsWith('GOCSPX-')) {
    return {
      valid: false,
      cleaned,
      reason:
        'You pasted a Client Secret (GOCSPX-...). Please paste the OAuth Web Client ID ending in .apps.googleusercontent.com instead.',
    };
  }
  if (!/^[0-9]+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(cleaned)) {
    return {
      valid: false,
      cleaned,
      reason:
        'Invalid Google OAuth Client ID format. It must look like 1234567890-abcdefg.apps.googleusercontent.com (from Google Cloud Console → APIs & Services → Credentials).',
    };
  }
  return { valid: true, cleaned };
}

export const DEFAULT_BACKUP_CONFIG: BackupSettingsConfig = {
  autoBackupEnabled: true,
  frequency: 'daily',
  retentionCount: 10,
  lastAutoBackupAt: null,
  googleDriveConnected: false,
  googleDriveClientId: '',
  googleDriveAccountEmail: '',
  googleDriveAutoDaily: true,
  googleDriveFolderId: '',
  emailEnabled: false,
  emailSender: '',
  emailRecipients: '',
  emailAutoDaily: false,
  smtpServer: 'api.resend.com',
  smtpPort: '443 (TLS)',
};

function keyStorageName(schoolKey: string) {
  return `aurora_backup_recovery_key_${schoolKey || 'default'}`;
}

function configStorageName(schoolKey: string) {
  return `aurora_backup_settings_${schoolKey || 'default'}`;
}

function historyStorageName(schoolKey: string) {
  return `aurora_saved_backups_${schoolKey || 'default'}`;
}

function driveFilesStorageName(schoolKey: string) {
  return `aurora_drive_backups_${schoolKey || 'default'}`;
}

// ============================================================================
// ENCRYPTED INDEXEDDB VAULT (Stores large .json.enc archives with zero 5MB cap)
// ============================================================================
const IDB_NAME = 'aurora_backup_vault_db';
const IDB_STORE = 'encrypted_blobs';

function openVaultDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function putVaultBlob(id: string, envelopeJson: string): Promise<boolean> {
  const db = await openVaultDb();
  if (!db) return false;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(envelopeJson, id);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

export async function getVaultBlob(id: string): Promise<string | null> {
  const db = await openVaultDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(id);
      req.onsuccess = () => resolve(typeof req.result === 'string' ? req.result : null);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function deleteVaultBlobs(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const db = await openVaultDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      ids.forEach((id) => store.delete(id));
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

// ============================================================================
// CRYPTO HELPERS (Web Crypto AES-256-GCM + SHA-256)
// ============================================================================
function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64.trim());
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength);
  copy.set(bytes);
  return copy.buffer;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function sha256Hex(text: string): Promise<string> {
  const encoded = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', toArrayBuffer(encoded));
  return bytesToHex(new Uint8Array(digest));
}

export function getOrCreateRecoveryKeyBase64(schoolKey: string): string {
  if (typeof window === 'undefined') return '';
  const storageKey = keyStorageName(schoolKey);
  const existing = window.localStorage.getItem(storageKey);
  if (existing && existing.length >= 40) return existing;

  const raw = new Uint8Array(32);
  crypto.getRandomValues(raw);
  const b64 = bytesToBase64(raw);
  window.localStorage.setItem(storageKey, b64);
  return b64;
}

export async function getKeyFingerprint(keyBase64: string): Promise<string> {
  const full = await sha256Hex(keyBase64);
  return `${full.slice(0, 8).toUpperCase()}-${full.slice(-8).toUpperCase()}`;
}

export function buildRecoveryKeyFileContent(params: {
  schoolName: string;
  schoolCode: string;
  keyBase64: string;
  fingerprint: string;
}): string {
  return JSON.stringify(
    {
      format: 'AURORA_RECOVERY_KEY_V1',
      platform: 'Aurora Pathshala',
      schoolName: params.schoolName,
      schoolCode: params.schoolCode,
      keyFingerprint: params.fingerprint,
      keyBase64: params.keyBase64,
      createdAt: new Date().toISOString(),
      warning:
        'KEEP THIS FILE SAFE AND PRIVATE. Required to decrypt encrypted backups on a new computer.',
    },
    null,
    2
  );
}

export function parseRecoveryKeyFile(content: string): string | null {
  const trimmed = content.trim();
  if (!trimmed) return null;
  try {
    const parsed = JSON.parse(trimmed) as { keyBase64?: string };
    if (parsed.keyBase64 && parsed.keyBase64.length >= 40) {
      return parsed.keyBase64.trim();
    }
  } catch {
    if (trimmed.length >= 40 && /^[A-Za-z0-9+/=]+$/.test(trimmed)) {
      return trimmed;
    }
  }
  return null;
}

async function importAesKey(keyBase64: string): Promise<CryptoKey> {
  const rawBytes = base64ToBytes(keyBase64);
  return crypto.subtle.importKey('raw', toArrayBuffer(rawBytes), { name: 'AES-GCM' }, false, [
    'encrypt',
    'decrypt',
  ]);
}

export async function encryptBackupPayload(params: {
  payload: Record<string, unknown>;
  schoolCode: string;
  schoolName: string;
  summaryText: string;
  keyBase64: string;
}): Promise<EncryptedBackupEnvelope> {
  const plaintext = JSON.stringify(params.payload);
  const checksum = await sha256Hex(plaintext);
  const fingerprint = await getKeyFingerprint(params.keyBase64);
  const aesKey = await importAesKey(params.keyBase64);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);

  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(encoded)
  );

  return {
    format: 'AURORA_ENCRYPTED_BACKUP_V1',
    platform: 'Aurora Pathshala',
    schoolCode: params.schoolCode,
    schoolName: params.schoolName,
    createdAt: new Date().toISOString(),
    algorithm: 'AES-256-GCM',
    keyFingerprint: fingerprint,
    ivBase64: bytesToBase64(iv),
    ciphertextBase64: bytesToBase64(new Uint8Array(cipherBuffer)),
    sha256: checksum,
    summaryText: params.summaryText,
  };
}

export async function decryptAndVerifyBackupEnvelope(
  envelopeJson: string,
  keyBase64: string
): Promise<{
  ok: boolean;
  payload?: Record<string, unknown>;
  checksumValid?: boolean;
  error?: string;
}> {
  try {
    const parsed = JSON.parse(envelopeJson) as Partial<EncryptedBackupEnvelope> &
      Record<string, unknown>;

    if (parsed.format !== 'AURORA_ENCRYPTED_BACKUP_V1') {
      if (parsed.adminConfig || parsed.schoolSettings || parsed.tables) {
        return { ok: true, payload: parsed, checksumValid: true };
      }
      return { ok: false, error: 'Unrecognized backup file format.' };
    }

    if (!parsed.ivBase64 || !parsed.ciphertextBase64 || !parsed.sha256) {
      return { ok: false, error: 'Corrupted encrypted backup envelope.' };
    }

    const aesKey = await importAesKey(keyBase64);
    const iv = base64ToBytes(parsed.ivBase64);
    const cipherBytes = base64ToBytes(parsed.ciphertextBase64);

    let plainBuffer: ArrayBuffer;
    try {
      plainBuffer = await crypto.subtle.decrypt(
        { name: 'AES-GCM', iv: toArrayBuffer(iv) },
        aesKey,
        toArrayBuffer(cipherBytes)
      );
    } catch {
      return {
        ok: false,
        error:
          'Decryption failed — select the Recovery Key (.key) file from the computer where this backup was created.',
      };
    }

    const plaintext = new TextDecoder().decode(plainBuffer);
    const computedHash = await sha256Hex(plaintext);
    const checksumValid = computedHash === parsed.sha256;
    if (!checksumValid) {
      return {
        ok: false,
        checksumValid: false,
        error: 'SHA-256 integrity check failed! The backup file may have been modified.',
      };
    }

    const payload = JSON.parse(plaintext) as Record<string, unknown>;
    return { ok: true, payload, checksumValid: true };
  } catch {
    return { ok: false, error: 'Could not read or parse the backup file.' };
  }
}

export function loadBackupSettings(schoolKey: string): BackupSettingsConfig {
  const envClientId = getEnvGoogleDriveClientId();
  if (typeof window === 'undefined') {
    return { ...DEFAULT_BACKUP_CONFIG, googleDriveClientId: envClientId };
  }
  try {
    const raw = window.localStorage.getItem(configStorageName(schoolKey));
    if (!raw) {
      return { ...DEFAULT_BACKUP_CONFIG, googleDriveClientId: envClientId };
    }
    const parsed = JSON.parse(raw) as Partial<BackupSettingsConfig>;
    const savedClientId = sanitizeGoogleClientId(parsed.googleDriveClientId || '');
    return {
      ...DEFAULT_BACKUP_CONFIG,
      ...parsed,
      // Never let a stale empty saved string hide a newly added Vercel env Client ID
      googleDriveClientId: savedClientId || envClientId,
    };
  } catch {
    return { ...DEFAULT_BACKUP_CONFIG, googleDriveClientId: envClientId };
  }
}

export function saveBackupSettings(schoolKey: string, cfg: BackupSettingsConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      configStorageName(schoolKey),
      JSON.stringify({
        ...cfg,
        googleDriveClientId: sanitizeGoogleClientId(cfg.googleDriveClientId || ''),
      })
    );
  } catch {
    // ignore quota errors
  }
}

export function loadSavedBackups(schoolKey: string): SavedBackupRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(historyStorageName(schoolKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as SavedBackupRecord[]) : [];
  } catch {
    return [];
  }
}

export async function persistSavedBackups(
  schoolKey: string,
  records: SavedBackupRecord[],
  retentionCount = 10
): Promise<SavedBackupRecord[]> {
  const cap = Math.max(3, retentionCount);
  const kept = records.slice(0, cap);
  const pruned = records.slice(cap);

  // Clean up pruned blobs from IndexedDB
  if (pruned.length > 0) {
    await deleteVaultBlobs(pruned.map((r) => r.id));
  }

  // Save inline blobs into IndexedDB and keep lightweight metadata in localStorage (zero 5MB limit crashes!)
  const metadataOnly: SavedBackupRecord[] = [];
  for (const rec of kept) {
    if (rec.envelopeJson) {
      const savedInIdb = await putVaultBlob(rec.id, rec.envelopeJson);
      metadataOnly.push(savedInIdb ? { ...rec, envelopeJson: undefined } : rec);
    } else {
      metadataOnly.push(rec);
    }
  }

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(historyStorageName(schoolKey), JSON.stringify(metadataOnly));
    } catch {
      const stripped = metadataOnly.map((r) => ({ ...r, envelopeJson: undefined }));
      try {
        window.localStorage.setItem(historyStorageName(schoolKey), JSON.stringify(stripped));
      } catch {
        // ignore
      }
    }
  }

  return metadataOnly;
}

export async function loadSavedBackupEnvelope(rec: SavedBackupRecord): Promise<string | null> {
  if (rec.envelopeJson) return rec.envelopeJson;
  return getVaultBlob(rec.id);
}

export function loadDriveFilesCache(schoolKey: string): DriveCloudFile[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(driveFilesStorageName(schoolKey));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as DriveCloudFile[]) : [];
  } catch {
    return [];
  }
}

export function saveDriveFilesCache(schoolKey: string, files: DriveCloudFile[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(driveFilesStorageName(schoolKey), JSON.stringify(files.slice(0, 15)));
  } catch {
    // ignore
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildBackupFilename(schoolCode: string, kind: 'auto' | 'manual' | 'safety'): string {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
  const time = [
    String(now.getHours()).padStart(2, '0'),
    String(now.getMinutes()).padStart(2, '0'),
    String(now.getSeconds()).padStart(2, '0'),
  ].join('-');
  const safeCode = (schoolCode || 'school').toLowerCase().replace(/[^a-z0-9]/g, '');
  return `aurora_full_${safeCode}_${stamp}_${time}_${kind}.json.enc`;
}

/**
 * Builds a complete live snapshot of ALL 12 Sidebar Modules
 * (Supabase Cloud PostgreSQL tables + every local module store:
 * Students, Enquiries/Conduct/Docs, Fees/Structures/Reversals, Academics/Attendance/Exams/Marks/Subjects,
 * Finance Vouchers, Category Budgets, Staff Directory, Payroll Ledger, Notices, Settings & Audit Logs).
 */
export async function assembleLiveFullBackupPayload(params: {
  schoolId?: string | null;
  isDemoMode: boolean;
  schoolCode: string;
  schoolName: string;
  currentSession: string;
  sessions: string[];
  schoolSettings: unknown;
  adminConfig: unknown;
  students: unknown[];
  notices?: NoticeItem[];
}): Promise<{ payload: Record<string, unknown>; summaryText: string }> {
  let cloudBackup = null;
  if (!params.isDemoMode && params.schoolId && !params.schoolId.startsWith('demo-')) {
    try {
      cloudBackup = await fetchFullCloudSchoolBackup(params.schoolId);
    } catch {
      cloudBackup = null;
    }
  }

  // Capture ALL local sidebar module stores so offline, demo & live cloud snapshots are 100% complete
  const studentsMeta = loadStudentsMeta();
  const fees = loadFeesState();
  const academics = loadAcademicsBundle();
  const finance = loadFinanceTransactions();
  const budgets = loadCategoryBudgets();
  const staff = loadStaffList();
  const payroll = loadPayrollLedger();
  const notices = params.notices || [];

  const counts = cloudBackup?.counts;
  const studentCount = counts ? Math.max(counts.students, params.students.length) : params.students.length;
  const feeTxCount = counts
    ? counts.feeTransactions
    : (params.students as { feeTransactions?: unknown[] }[]).reduce(
        (sum, st) => sum + (Array.isArray(st.feeTransactions) ? st.feeTransactions.length : 0),
        0
      );
  const attendanceCount = Math.max(
    counts?.attendanceRecords || 0,
    Object.keys(academics.attendance || {}).length
  );
  const noticeCount = Math.max(counts?.notices || 0, notices.length);

  const summaryText = `All 12 modules • ${studentCount} students, ${feeTxCount} receipts, ${attendanceCount} attendance, ${academics.exams.length} exams, ${staff.length} staff, ${finance.length} vouchers, ${noticeCount} notices`;

  const payload: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    platform: 'Aurora Pathshala',
    schemaVersion: '4.2',
    schoolCode: params.schoolCode,
    schoolName: params.schoolName,
    currentSession: params.currentSession,
    sessions: params.sessions,
    schoolSettings: params.schoolSettings,
    adminConfig: params.adminConfig,
    students: params.students,
    notices,
    modules: {
      studentsMeta,
      fees,
      academics,
      finance,
      budgets,
      staff,
      payroll,
      notices,
    },
    ...(cloudBackup ? { cloudDatabase: cloudBackup } : {}),
  };

  return { payload, summaryText };
}

/**
 * Restores all bundled Sidebar module stores from a verified backup payload
 * and automatically syncs each restored store back to Supabase Cloud.
 */
export function restoreSecondaryModulesFromBackup(payload: Record<string, unknown>): number {
  const mods = (payload.modules || {}) as {
    studentsMeta?: StudentsMetaBundle;
    fees?: FeesModuleState;
    academics?: AcademicsBundle;
    finance?: FinanceTransaction[];
    budgets?: CategoryBudget[];
    staff?: StaffMember[];
    payroll?: PayrollLedgerMap;
  };

  let restoredCount = 0;
  if (mods.studentsMeta) {
    saveStudentsMeta(mods.studentsMeta);
    restoredCount += 1;
  }
  if (mods.fees) {
    saveFeesState(mods.fees);
    restoredCount += 1;
  }
  if (mods.academics) {
    saveAcademicsBundle(mods.academics);
    restoredCount += 1;
  }
  if (Array.isArray(mods.finance)) {
    saveFinanceTransactions(mods.finance);
    restoredCount += 1;
  }
  if (Array.isArray(mods.budgets)) {
    saveCategoryBudgets(mods.budgets);
    restoredCount += 1;
  }
  if (Array.isArray(mods.staff)) {
    saveStaffList(mods.staff);
    restoredCount += 1;
  }
  if (mods.payroll && typeof mods.payroll === 'object') {
    savePayrollLedger(mods.payroll);
    restoredCount += 1;
  }

  // Notify any mounted module views to refresh immediately
  if (typeof window !== 'undefined' && restoredCount > 0) {
    window.dispatchEvent(new CustomEvent('aurora-cloud-module-updated', { detail: { moduleKey: 'ALL' } }));
  }

  return restoredCount;
}

// ============================================================================
// GOOGLE IDENTITY SERVICES (GIS) OAUTH 2.0 + GOOGLE DRIVE API V3
// Includes error_callback + timeout so closing popup NEVER hangs the button!
// ============================================================================
interface GoogleTokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    hint?: string;
    callback: (resp: { access_token?: string; error?: string; error_description?: string }) => void;
    error_callback?: (err: { type?: string; message?: string }) => void;
  }) => GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleAccountsOAuth2;
      };
    };
  }
}

export async function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (window.google?.accounts?.oauth2) return true;

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      if (window.google?.accounts?.oauth2) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => resolve(Boolean(window.google?.accounts?.oauth2)));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(Boolean(window.google?.accounts?.oauth2));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

export async function requestGoogleDriveAccessToken(
  rawClientId: string,
  prompt: '' | 'consent' | 'select_account' = 'consent',
  loginHint?: string
): Promise<{ accessToken?: string; error?: string }> {
  const validation = validateGoogleClientId(rawClientId);
  if (!validation.valid) {
    return { error: validation.reason || 'Invalid Google OAuth Client ID.' };
  }

  const loaded = await loadGoogleIdentityScript();
  if (!loaded || !window.google?.accounts?.oauth2) {
    return { error: 'Could not load Google Identity Services. Check your internet connection.' };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: { accessToken?: string; error?: string }) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      resolve(result);
    };

    const timer = window.setTimeout(() => {
      finish({
        error:
          'Google sign-in timed out. If Google showed "Error 401: invalid_client", verify your OAuth Web Client ID in Google Cloud Console → Credentials.',
      });
    }, 90000);

    try {
      const cleanHint = (loginHint || '').trim();
      const client = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: validation.cleaned,
        scope: 'https://www.googleapis.com/auth/drive.file',
        ...(cleanHint ? { hint: cleanHint } : {}),
        callback: (resp) => {
          if (resp.access_token) {
            finish({ accessToken: resp.access_token });
          } else {
            finish({
              error: resp.error_description || resp.error || 'Google Drive sign-in was cancelled.',
            });
          }
        },
        error_callback: (err) => {
          if (err?.type === 'popup_closed') {
            finish({
              error:
                'Google popup closed before completing sign-in. If you saw "Error 401: invalid_client", click the ⚙ icon to check your exact Web Client ID.',
            });
          } else if (err?.type === 'popup_failed_to_open') {
            finish({ error: 'Browser blocked the Google sign-in popup. Please allow popups and retry.' });
          } else {
            finish({ error: err?.message || 'Google Drive authorization failed.' });
          }
        },
      });
      client.requestAccessToken({ prompt });
    } catch (err) {
      finish({ error: err instanceof Error ? err.message : 'Google Drive auth failed.' });
    }
  });
}

async function findOrCreateDriveFolder(
  accessToken: string,
  folderName: string,
  parentId?: string | null
): Promise<string | null> {
  const safeName = folderName.replace(/'/g, "\\'");
  const parentClause = parentId ? ` and '${parentId}' in parents` : '';
  const q = encodeURIComponent(
    `mimeType='application/vnd.google-apps.folder' and name='${safeName}' and trashed=false${parentClause}`
  );
  const searchRes = await fetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (searchRes.ok) {
    const data = (await searchRes.json()) as { files?: { id: string }[] };
    if (data.files && data.files.length > 0) {
      return data.files[0].id;
    }
  }

  const createRes = await fetch('https://www.googleapis.com/drive/v3/files?fields=id', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: folderName,
      mimeType: 'application/vnd.google-apps.folder',
      ...(parentId ? { parents: [parentId] } : {}),
    }),
  });
  if (!createRes.ok) return null;
  const created = (await createRes.json()) as { id?: string };
  return created.id || null;
}

export async function uploadEncryptedBackupToGoogleDrive(params: {
  accessToken: string;
  filename: string;
  envelopeJson: string;
  schoolFolderName?: string;
}): Promise<{ ok: boolean; file?: DriveCloudFile; error?: string }> {
  try {
    const rootFolderId = await findOrCreateDriveFolder(
      params.accessToken,
      'Aurora Pathshala Backups'
    );
    const targetFolderId =
      rootFolderId && params.schoolFolderName
        ? (await findOrCreateDriveFolder(
            params.accessToken,
            params.schoolFolderName.slice(0, 60),
            rootFolderId
          )) || rootFolderId
        : rootFolderId;

    const metadata: Record<string, unknown> = {
      name: params.filename,
      mimeType: 'application/octet-stream',
      ...(targetFolderId ? { parents: [targetFolderId] } : {}),
    };

    const boundary = `aurora_boundary_${Date.now()}`;
    const body =
      `--${boundary}\r\n` +
      `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
      `${JSON.stringify(metadata)}\r\n` +
      `--${boundary}\r\n` +
      `Content-Type: application/octet-stream\r\n\r\n` +
      `${params.envelopeJson}\r\n` +
      `--${boundary}--`;

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
          'Content-Type': `multipart/related; boundary=${boundary}`,
        },
        body,
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Google Drive upload failed (${res.status}): ${text.slice(0, 120)}` };
    }

    const uploaded = (await res.json()) as {
      id: string;
      name: string;
      size?: string;
      createdTime?: string;
      webViewLink?: string;
    };

    return {
      ok: true,
      file: {
        id: uploaded.id,
        name: uploaded.name,
        size: Number(uploaded.size || params.envelopeJson.length),
        createdTime: uploaded.createdTime || new Date().toISOString(),
        webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Google Drive upload failed.',
    };
  }
}

/**
 * Uploads any binary file (such as the 16-sheet Master Excel .xlsx workbook) directly to
 * the user's Google Drive inside `Aurora Pathshala Backups/<SchoolName>` using clean
 * binary multipart FormData so it opens natively in Google Sheets / Drive Viewer.
 */
export async function uploadBinaryFileToGoogleDrive(params: {
  accessToken: string;
  filename: string;
  blob: Blob;
  mimeType: string;
  schoolFolderName?: string;
}): Promise<{ ok: boolean; file?: DriveCloudFile; error?: string }> {
  try {
    const rootFolderId = await findOrCreateDriveFolder(
      params.accessToken,
      'Aurora Pathshala Backups'
    );
    const targetFolderId =
      rootFolderId && params.schoolFolderName
        ? (await findOrCreateDriveFolder(
            params.accessToken,
            params.schoolFolderName.slice(0, 60),
            rootFolderId
          )) || rootFolderId
        : rootFolderId;

    const metadata: Record<string, unknown> = {
      name: params.filename,
      mimeType: params.mimeType,
      ...(targetFolderId ? { parents: [targetFolderId] } : {}),
    };

    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
    form.append('file', params.blob, params.filename);

    const res = await fetch(
      'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,size,createdTime,webViewLink',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${params.accessToken}`,
        },
        body: form,
      }
    );

    if (!res.ok) {
      const text = await res.text();
      return {
        ok: false,
        error: `Google Drive Excel upload failed (${res.status}): ${text.slice(0, 120)}`,
      };
    }

    const uploaded = (await res.json()) as {
      id: string;
      name: string;
      size?: string;
      createdTime?: string;
      webViewLink?: string;
    };

    return {
      ok: true,
      file: {
        id: uploaded.id,
        name: uploaded.name,
        size: Number(uploaded.size || params.blob.size),
        createdTime: uploaded.createdTime || new Date().toISOString(),
        webViewLink: uploaded.webViewLink || `https://drive.google.com/file/d/${uploaded.id}/view`,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Google Drive Excel upload failed.',
    };
  }
}
