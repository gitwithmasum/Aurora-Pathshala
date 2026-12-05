'use client';

import { getSupabaseBrowserClient, isSupabaseConfigured } from './client';

export type MediaFolder = 'students' | 'avatars' | 'branding' | 'signatures';

export interface MediaUploadOptions {
  schoolId?: string | null;
  folder: MediaFolder;
  maxDim?: number;
  preservePng?: boolean;
}

export interface MediaUploadResult {
  url: string;
  storedInCloud: boolean;
}

const BUCKET_NAME = 'aurora-media';

function dataUrlToBlob(dataUrl: string): { blob: Blob; mime: string; ext: string } {
  const [header, base64] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);base64/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const binary = atob(base64 || '');
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const ext = mime.includes('png') ? 'png' : mime.includes('webp') ? 'webp' : 'jpg';
  return { blob: new Blob([bytes], { type: mime }), mime, ext };
}

function compressFileToDataUrl(
  file: File,
  maxDim: number,
  preservePng: boolean
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        const keepPng = preservePng && file.type === 'image/png';
        const outMime = keepPng ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outMime, keepPng ? 0.92 : 0.84));
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses any uploaded photo, logo, banner, or drawn digital signature and
 * uploads it to Supabase Storage (`aurora-media/schools/<schoolId>/<folder>/...`).
 * Automatically falls back to the compressed Data URL in Demo Mode or if the
 * Storage bucket hasn't been created yet.
 */
export async function uploadSchoolMedia(
  source: File | string,
  options: MediaUploadOptions
): Promise<MediaUploadResult> {
  const maxDim = options.maxDim ?? (options.folder === 'branding' ? 1100 : 480);
  const preservePng = options.preservePng ?? (options.folder === 'signatures' || options.folder === 'branding');

  const dataUrl =
    typeof source === 'string'
      ? source
      : await compressFileToDataUrl(source, maxDim, preservePng);

  const schoolId = options.schoolId?.trim() || '';
  if (!isSupabaseConfigured || !schoolId || schoolId.startsWith('demo-')) {
    return { url: dataUrl, storedInCloud: false };
  }

  const supabase = getSupabaseBrowserClient();
  if (!supabase) {
    return { url: dataUrl, storedInCloud: false };
  }

  try {
    const { blob, mime, ext } = dataUrlToBlob(dataUrl);
    const uniqueName = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const objectPath = `schools/${schoolId}/${options.folder}/${uniqueName}`;

    const { error } = await supabase.storage.from(BUCKET_NAME).upload(objectPath, blob, {
      contentType: mime,
      cacheControl: '31536000',
      upsert: true,
    });

    if (error) {
      return { url: dataUrl, storedInCloud: false };
    }

    const { data: publicData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(objectPath);
    if (publicData?.publicUrl) {
      return { url: publicData.publicUrl, storedInCloud: true };
    }
    return { url: dataUrl, storedInCloud: false };
  } catch {
    return { url: dataUrl, storedInCloud: false };
  }
}

export interface FullCloudBackupBundle {
  exportedAt: string;
  platform: 'Aurora Pathshala OS';
  schemaVersion: '3.0-enterprise';
  schoolId: string;
  counts: {
    students: number;
    feeTransactions: number;
    feeReversals: number;
    notices: number;
    attendanceRecords: number;
    moduleSnapshots: number;
  };
  tables: {
    school: Record<string, unknown> | null;
    students: Record<string, unknown>[];
    fee_transactions: Record<string, unknown>[];
    fee_reversals: Record<string, unknown>[];
    notices: Record<string, unknown>[];
    attendance_records: Record<string, unknown>[];
    school_module_snapshots: Record<string, unknown>[];
  };
}

/**
 * Fetches an authoritative live snapshot of EVERY PostgreSQL table belonging to
 * `schoolId` for 1-click disaster-recovery export.
 */
export async function fetchFullCloudSchoolBackup(
  schoolId: string
): Promise<FullCloudBackupBundle | null> {
  if (!isSupabaseConfigured || !schoolId || schoolId.startsWith('demo-')) {
    return null;
  }
  const supabase = getSupabaseBrowserClient();
  if (!supabase) return null;

  const [
    schoolRes,
    studentsRes,
    feeTxRes,
    feeRevRes,
    noticesRes,
    attendanceRes,
    snapshotsRes,
  ] = await Promise.all([
    supabase.from('schools').select('*').eq('id', schoolId).maybeSingle(),
    supabase.from('students').select('*').eq('school_id', schoolId),
    supabase.from('fee_transactions').select('*').eq('school_id', schoolId),
    supabase.from('fee_reversals').select('*').eq('school_id', schoolId),
    supabase.from('notices').select('*').eq('school_id', schoolId),
    supabase.from('attendance_records').select('*').eq('school_id', schoolId),
    supabase.from('school_module_snapshots').select('*').eq('school_id', schoolId),
  ]);

  const students = Array.isArray(studentsRes.data) ? studentsRes.data : [];
  const feeTransactions = Array.isArray(feeTxRes.data) ? feeTxRes.data : [];
  const feeReversals = Array.isArray(feeRevRes.data) ? feeRevRes.data : [];
  const notices = Array.isArray(noticesRes.data) ? noticesRes.data : [];
  const attendanceRecords = Array.isArray(attendanceRes.data) ? attendanceRes.data : [];
  const moduleSnapshots = Array.isArray(snapshotsRes.data) ? snapshotsRes.data : [];

  return {
    exportedAt: new Date().toISOString(),
    platform: 'Aurora Pathshala OS',
    schemaVersion: '3.0-enterprise',
    schoolId,
    counts: {
      students: students.length,
      feeTransactions: feeTransactions.length,
      feeReversals: feeReversals.length,
      notices: notices.length,
      attendanceRecords: attendanceRecords.length,
      moduleSnapshots: moduleSnapshots.length,
    },
    tables: {
      school: (schoolRes.data as Record<string, unknown> | null) || null,
      students: students as Record<string, unknown>[],
      fee_transactions: feeTransactions as Record<string, unknown>[],
      fee_reversals: feeReversals as Record<string, unknown>[],
      notices: notices as Record<string, unknown>[],
      attendance_records: attendanceRecords as Record<string, unknown>[],
      school_module_snapshots: moduleSnapshots as Record<string, unknown>[],
    },
  };
}
