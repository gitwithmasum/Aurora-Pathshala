'use client';

import { getSupabaseBrowserClient } from '@/lib/supabase/client';
import { fetchFullCloudSchoolBackup } from '@/lib/supabase/media-storage';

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
  storagePath?: string; // Supabase Storage path when synced to cloud
  driveFileId?: string;
  driveWebLink?: string;
  /** Encrypted JSON envelope stored locally for instant Download/Verify */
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

export const DEFAULT_BACKUP_CONFIG: BackupSettingsConfig = {
  autoBackupEnabled: true,
  frequency: 'daily',
  retentionCount: 10,
  lastAutoBackupAt: null,
  googleDriveConnected: false,
  googleDriveClientId:
    (typeof process !== 'undefined' && process.env.NEXT_PUBLIC_GOOGLE_DRIVE_CLIENT_ID) || '',
  googleDriveAccountEmail: '',
  googleDriveAutoDaily: true,
  googleDriveFolderId: '',
  emailEnabled: false,
  emailSender: '',
  emailRecipients: '',
  emailAutoDaily: false,
  smtpServer: 'smtp.resend.com',
  smtpPort: '587',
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

/**
 * Returns or generates a 256-bit cryptographically random Recovery Key stored for this school.
 */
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
    // Allow raw base64 key string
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

    // Support plain unencrypted Aurora JSON backups too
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
  if (typeof window === 'undefined') return DEFAULT_BACKUP_CONFIG;
  try {
    const raw = window.localStorage.getItem(configStorageName(schoolKey));
    if (!raw) return DEFAULT_BACKUP_CONFIG;
    return { ...DEFAULT_BACKUP_CONFIG, ...(JSON.parse(raw) as Partial<BackupSettingsConfig>) };
  } catch {
    return DEFAULT_BACKUP_CONFIG;
  }
}

export function saveBackupSettings(schoolKey: string, cfg: BackupSettingsConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(configStorageName(schoolKey), JSON.stringify(cfg));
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

export function saveSavedBackups(
  schoolKey: string,
  records: SavedBackupRecord[],
  retentionCount = 10
): SavedBackupRecord[] {
  const trimmed = records.slice(0, Math.max(3, retentionCount));
  if (typeof window === 'undefined') return trimmed;
  try {
    window.localStorage.setItem(historyStorageName(schoolKey), JSON.stringify(trimmed));
  } catch {
    // If localStorage is near quota, drop inline envelopes on oldest records while keeping metadata
    const compact = trimmed.map((r, idx) => (idx >= 3 ? { ...r, envelopeJson: undefined } : r));
    try {
      window.localStorage.setItem(historyStorageName(schoolKey), JSON.stringify(compact));
    } catch {
      // ignore
    }
  }
  return trimmed;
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
 * Builds a complete live snapshot (Supabase Cloud PostgreSQL tables + local settings & modules)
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
}): Promise<{ payload: Record<string, unknown>; summaryText: string }> {
  let cloudBackup = null;
  if (!params.isDemoMode && params.schoolId && !params.schoolId.startsWith('demo-')) {
    try {
      cloudBackup = await fetchFullCloudSchoolBackup(params.schoolId);
    } catch {
      cloudBackup = null;
    }
  }

  const counts = cloudBackup?.counts;
  const studentCount = counts ? Math.max(counts.students, params.students.length) : params.students.length;
  const summaryText = counts
    ? `${counts.moduleSnapshots} modules • ${studentCount} students, ${counts.feeTransactions} fee receipts, ${counts.feeReversals} reversals, ${counts.attendanceRecords} attendance rows, ${counts.notices} notices`
    : `12 modules • ${studentCount} students, ${params.sessions.length} academic sessions & full institutional settings`;

  const payload: Record<string, unknown> = {
    exportedAt: new Date().toISOString(),
    platform: 'Aurora Pathshala',
    schemaVersion: '4.0',
    schoolCode: params.schoolCode,
    schoolName: params.schoolName,
    currentSession: params.currentSession,
    sessions: params.sessions,
    schoolSettings: params.schoolSettings,
    adminConfig: params.adminConfig,
    students: params.students,
    ...(cloudBackup ? { cloudDatabase: cloudBackup } : {}),
  };

  return { payload, summaryText };
}

/**
 * Optional mirror upload to Supabase Storage `aurora-media/<schoolId>/backups/<filename>`
 * so Saved Backups also survive device loss automatically.
 */
export async function uploadBackupToSupabaseVault(
  schoolId: string | null | undefined,
  filename: string,
  envelopeJson: string
): Promise<string | undefined> {
  if (!schoolId || schoolId.startsWith('demo-')) return undefined;
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return undefined;
  try {
    const path = `${schoolId}/backups/${filename}`;
    const blob = new Blob([envelopeJson], { type: 'application/json' });
    const { error } = await supabase.storage.from('aurora-media').upload(path, blob, {
      upsert: true,
      contentType: 'application/json',
    });
    if (error) return undefined;
    return path;
  } catch {
    return undefined;
  }
}

/**
 * Google Identity Services (GIS) OAuth 2.0 + Google Drive API v3 Multipart Upload
 * Uses strict `drive.file` scope (only accesses files created by Aurora Pathshala).
 */
interface GoogleTokenClient {
  requestAccessToken: (opts?: { prompt?: string }) => void;
}

interface GoogleAccountsOAuth2 {
  initTokenClient: (config: {
    client_id: string;
    scope: string;
    callback: (resp: { access_token?: string; error?: string; error_description?: string }) => void;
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
  clientId: string,
  prompt: '' | 'consent' = 'consent'
): Promise<{ accessToken?: string; error?: string }> {
  const loaded = await loadGoogleIdentityScript();
  if (!loaded || !window.google?.accounts?.oauth2) {
    return { error: 'Could not load Google Identity Services. Check your internet connection.' };
  }

  return new Promise((resolve) => {
    try {
      const client = window.google!.accounts!.oauth2!.initTokenClient({
        client_id: clientId.trim(),
        scope: 'https://www.googleapis.com/auth/drive.file',
        callback: (resp) => {
          if (resp.access_token) {
            resolve({ accessToken: resp.access_token });
          } else {
            resolve({ error: resp.error_description || resp.error || 'Google sign-in cancelled.' });
          }
        },
      });
      client.requestAccessToken({ prompt });
    } catch (err) {
      resolve({ error: err instanceof Error ? err.message : 'Google Drive auth failed.' });
    }
  });
}

async function ensureAuroraDriveFolder(accessToken: string): Promise<string | null> {
  const q = encodeURIComponent(
    "mimeType='application/vnd.google-apps.folder' and name='Aurora Pathshala Backups' and trashed=false"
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
      name: 'Aurora Pathshala Backups',
      mimeType: 'application/vnd.google-apps.folder',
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
}): Promise<{ ok: boolean; file?: DriveCloudFile; error?: string }> {
  try {
    const folderId = await ensureAuroraDriveFolder(params.accessToken);
    const metadata: Record<string, unknown> = {
      name: params.filename,
      mimeType: 'application/octet-stream',
      ...(folderId ? { parents: [folderId] } : {}),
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
