'use client';

export interface AnnexCorrectionRequest {
  id: string;
  studentId: string;
  studentName: string;
  field: string;
  requestedValue: string;
  note: string;
  submittedAt: string;
  status: 'Submitted' | 'Reviewed';
}

export interface AnnexActivityItem {
  id: string;
  title: string;
  detail: string;
  timestamp: string;
  kind: 'auth' | 'profile' | 'school' | 'security';
}

export interface AnnexProfileMeta {
  designation: string;
  department: string;
  phone: string;
  bio: string;
  digitalSignatureUrl: string;
  assignedClasses: string[];
  assignedSubjects: string[];
  notifFeeAlerts: boolean;
  notifAttendanceAlerts: boolean;
  notifUrgentNotices: boolean;
  correctionRequests: AnnexCorrectionRequest[];
  recentActivity: AnnexActivityItem[];
}

const STORAGE_PREFIX = 'aurora-pathshala-annex-meta-v1::';

export function getDefaultAnnexMeta(): AnnexProfileMeta {
  return {
    designation: 'Head of Institution / Principal',
    department: 'Campus Administration',
    phone: '+880 1711-000123',
    bio: 'Leading digital academic excellence, transparent fee governance, and real-time parent-school communication.',
    digitalSignatureUrl: '',
    assignedClasses: ['Class 10 (A)', 'Class 9 (Science)', 'Class 8 (A)'],
    assignedSubjects: ['Higher Mathematics', 'Physics', 'ICT'],
    notifFeeAlerts: true,
    notifAttendanceAlerts: true,
    notifUrgentNotices: true,
    correctionRequests: [],
    recentActivity: [
      {
        id: 'act-1',
        title: 'Cloud Session Verified',
        detail: 'Authenticated securely via Aurora Multi-School OS',
        timestamp: 'Just now',
        kind: 'auth',
      },
      {
        id: 'act-2',
        title: 'Workspace Synced',
        detail: 'All institutional modules synced with zero latency',
        timestamp: 'Today',
        kind: 'school',
      },
    ],
  };
}

export function loadAnnexMeta(userKey: string): AnnexProfileMeta {
  const fallback = getDefaultAnnexMeta();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${userKey}`);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return fallback;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function saveAnnexMeta(userKey: string, meta: AnnexProfileMeta): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${STORAGE_PREFIX}${userKey}`, JSON.stringify(meta));
  } catch {
    // Ignore storage quota errors
  }
}

export function compressAnnexImage(file: File, maxDim = 420): Promise<string> {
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
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, 0.86));
      };
      img.onerror = () => reject(new Error('Could not process image file.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.readAsDataURL(file);
  });
}

export function formatShortTime(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}
