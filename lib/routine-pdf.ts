'use client';

import { SchoolSettings } from '@/types';
import {
  ROUTINE_DAYS,
  RoutineDay,
  WeeklyClassRoutineSlot,
} from '@/components/academics/academics-store';
import { loadAdminConfig } from '@/components/settings/admin-store';

export interface RoutinePdfSlot {
  day: RoutineDay;
  periodLabel: string;
  timeRange: string;
  className?: string;
  subject: string;
  teacherName?: string;
  room?: string;
}

export interface DownloadWeeklyRoutinePdfParams {
  mode: 'admin' | 'teacher' | 'student';
  title: string;
  subtitle: string;
  schoolSettings: Partial<SchoolSettings>;
  schoolNameOverride?: string;
  currentSession: string;
  slots: RoutinePdfSlot[];
  fileName: string;
  daysOrder?: RoutineDay[];
}

async function loadImageAsDataUrl(src?: string): Promise<string | null> {
  if (!src || typeof window === 'undefined') return null;
  if (src.startsWith('data:image/')) return src;
  try {
    const res = await fetch(src, { mode: 'cors' });
    if (!res.ok) return null;
    const blob = await res.blob();
    return await new Promise<string | null>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

function sanitizeFileSlug(val: string): string {
  return (val || 'routine')
    .trim()
    .replace(/[^a-zA-Z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);
}

/**
 * Helper to convert WeeklyClassRoutineSlot[] into RoutinePdfSlot[] cleanly.
 */
export function mapWeeklySlotsForPdf(slots: WeeklyClassRoutineSlot[]): RoutinePdfSlot[] {
  return slots.map((s) => ({
    day: s.day,
    periodLabel: s.periodLabel,
    timeRange: `${s.startTime} - ${s.endTime}`,
    className: s.className,
    subject: s.subject,
    teacherName: s.teacherName,
    room: s.room || '—',
  }));
}

/**
 * Generates and directly downloads an executive Royal Emerald & Gold A4 Vector PDF
 * for Admin Master Routine, Teacher Personal/Official Routine, or Student Weekly Routine.
 * Zero browser print dialog, zero URL/timestamp chrome.
 */
export async function downloadWeeklyRoutinePdf(
  params: DownloadWeeklyRoutinePdfParams
): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  const pageW = doc.internal.pageSize.getWidth(); // 210mm
  const pageH = doc.internal.pageSize.getHeight(); // 297mm
  const marginX = 13;
  const contentW = pageW - marginX * 2;

  const schoolName = (
    params.schoolNameOverride ||
    params.schoolSettings.schoolName ||
    'School Campus'
  ).trim();
  const metaParts = [
    params.schoolSettings.eiin ? `EIIN: ${params.schoolSettings.eiin}` : '',
    params.schoolSettings.board || '',
    params.schoolSettings.address || '',
  ].filter(Boolean);
  const schoolMeta = metaParts.join('  •  ') || `Academic Session ${params.currentSession}`;

  const adminCfg = loadAdminConfig();
  const [logoData, sigData] = await Promise.all([
    loadImageAsDataUrl(params.schoolSettings.schoolLogoUrl),
    adminCfg.printBranding?.autoIncludeSignature && adminCfg.printBranding?.signatureUrl
      ? loadImageAsDataUrl(adminCfg.printBranding.signatureUrl)
      : Promise.resolve(null),
  ]);

  // --- ROYAL EMERALD & GOLD HEADER BANNER ---
  const headerH = 31;
  doc.setFillColor(6, 61, 58); // #063D3A
  doc.roundedRect(marginX, 11, contentW, headerH, 3.5, 3.5, 'F');

  // Gold accent bar along bottom of header
  doc.setFillColor(245, 158, 11); // #F59E0B
  doc.rect(marginX, 11 + headerH - 1.6, contentW, 1.6, 'F');

  // Optional School Logo or Monogram Badge
  const logoX = marginX + 5;
  const logoY = 15.5;
  const logoSize = 18;
  if (logoData) {
    try {
      const fmt = logoData.includes('image/jpeg') || logoData.includes('image/jpg') ? 'JPEG' : 'PNG';
      doc.setFillColor(255, 255, 255);
      doc.roundedRect(logoX - 0.6, logoY - 0.6, logoSize + 1.2, logoSize + 1.2, 2.5, 2.5, 'F');
      doc.addImage(logoData, fmt, logoX, logoY, logoSize, logoSize);
    } catch {
      // Fallback monogram if logo image format fails
      doc.setFillColor(245, 158, 11);
      doc.roundedRect(logoX, logoY, logoSize, logoSize, 3, 3, 'F');
    }
  } else {
    doc.setFillColor(245, 158, 11);
    doc.roundedRect(logoX, logoY, logoSize, logoSize, 3, 3, 'F');
    doc.setTextColor(6, 61, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text(schoolName.slice(0, 2).toUpperCase(), logoX + logoSize / 2, logoY + 11.5, {
      align: 'center',
    });
  }

  const textStartX = logoX + logoSize + 6;
  const maxTextW = contentW - (textStartX - marginX) - 5;

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14.5);
  doc.text(schoolName.toUpperCase(), textStartX, 19.5, { maxWidth: maxTextW });

  doc.setTextColor(209, 250, 229);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.text(schoolMeta, textStartX, 24.5, { maxWidth: maxTextW });

  doc.setTextColor(252, 211, 77); // amber-300
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.2);
  doc.text(`${params.title}  •  ${params.subtitle}`, textStartX, 31.2, { maxWidth: maxTextW });

  doc.setTextColor(226, 232, 240);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.6);
  doc.text(
    `Session ${params.currentSession}  |  Generated ${new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    textStartX,
    36.8,
    { maxWidth: maxTextW }
  );

  // --- TABLE COLUMNS BY ROLE MODE ---
  type ColDef = { key: keyof RoutinePdfSlot; label: string; width: number };
  const cols: ColDef[] =
    params.mode === 'admin'
      ? [
          { key: 'periodLabel', label: 'Period', width: 24 },
          { key: 'timeRange', label: 'Time', width: 38 },
          { key: 'className', label: 'Class', width: 28 },
          { key: 'subject', label: 'Subject', width: 38 },
          { key: 'teacherName', label: 'Teacher', width: 34 },
          { key: 'room', label: 'Room', width: 22 },
        ]
      : params.mode === 'teacher'
      ? [
          { key: 'periodLabel', label: 'Period', width: 28 },
          { key: 'timeRange', label: 'Time', width: 42 },
          { key: 'className', label: 'Class & Section', width: 36 },
          { key: 'subject', label: 'Subject', width: 52 },
          { key: 'room', label: 'Room', width: 26 },
        ]
      : [
          { key: 'periodLabel', label: 'Period', width: 28 },
          { key: 'timeRange', label: 'Time', width: 44 },
          { key: 'subject', label: 'Subject', width: 52 },
          { key: 'teacherName', label: 'Instructor', width: 38 },
          { key: 'room', label: 'Room', width: 22 },
        ];

  let y = 11 + headerH + 7;
  const daysToRender = params.daysOrder || ROUTINE_DAYS;
  let renderedAnyDay = false;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageH - 22) {
      doc.addPage();
      y = 16;
    }
  };

  for (const day of daysToRender) {
    const daySlots = params.slots
      .filter((s) => s.day === day)
      .sort((a, b) => a.periodLabel.localeCompare(b.periodLabel, undefined, { numeric: true }));
    if (daySlots.length === 0) continue;
    renderedAnyDay = true;

    // Need space for day header + table header + at least 1 row
    ensureSpace(24);

    // Day Section Banner
    doc.setFillColor(236, 253, 245); // emerald-50
    doc.setDrawColor(167, 243, 208); // emerald-200
    doc.roundedRect(marginX, y, contentW, 7.2, 1.5, 1.5, 'FD');
    doc.setTextColor(6, 61, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.text(`${day.toUpperCase()}  (${daySlots.length} ${daySlots.length === 1 ? 'Period' : 'Periods'})`, marginX + 3.5, y + 4.9);
    y += 8.6;

    // Table Header Row
    doc.setFillColor(6, 61, 58);
    doc.rect(marginX, y, contentW, 7, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.2);
    let colX = marginX;
    for (const c of cols) {
      doc.text(c.label, colX + 2.5, y + 4.7);
      colX += c.width;
    }
    y += 7;

    // Rows
    daySlots.forEach((slot, idx) => {
      ensureSpace(8.5);
      const rowH = 7.4;
      if (idx % 2 === 1) {
        doc.setFillColor(248, 250, 252);
        doc.rect(marginX, y, contentW, rowH, 'F');
      } else {
        doc.setFillColor(255, 255, 255);
        doc.rect(marginX, y, contentW, rowH, 'F');
      }
      doc.setDrawColor(226, 232, 240);
      doc.rect(marginX, y, contentW, rowH, 'S');

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(8.2);
      let rx = marginX;
      cols.forEach((c, ci) => {
        const rawVal = String(slot[c.key] ?? '—');
        const safeText = rawVal.length > 26 ? `${rawVal.slice(0, 24)}..` : rawVal;
        doc.setFont('helvetica', ci === 0 || c.key === 'subject' ? 'bold' : 'normal');
        doc.text(safeText, rx + 2.5, y + 4.9);
        rx += c.width;
      });
      y += rowH;
    });

    y += 5;
  }

  if (!renderedAnyDay) {
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(203, 213, 225);
    doc.roundedRect(marginX, y, contentW, 22, 3, 3, 'FD');
    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('No weekly class periods scheduled yet.', pageW / 2, y + 12.5, { align: 'center' });
    y += 28;
  }

  // --- OFFICIAL SIGNATURE FOOTER ---
  ensureSpace(26);
  const sigBaseY = Math.max(y + 8, pageH - 28);
  if (sigData) {
    try {
      const fmt = sigData.includes('image/jpeg') || sigData.includes('image/jpg') ? 'JPEG' : 'PNG';
      doc.addImage(sigData, fmt, pageW - marginX - 46, sigBaseY - 12, 38, 11);
    } catch {
      // ignore signature image error
    }
  }
  doc.setDrawColor(148, 163, 184);
  doc.line(pageW - marginX - 52, sigBaseY, pageW - marginX, sigBaseY);
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.2);
  doc.text(
    adminCfg.printBranding?.principalName || 'Head of Institution',
    pageW - marginX - 26,
    sigBaseY + 4.2,
    { align: 'center' }
  );
  doc.setTextColor(100, 116, 139);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.4);
  doc.text(
    adminCfg.printBranding?.principalTitle || 'Principal / Academic Coordinator',
    pageW - marginX - 26,
    sigBaseY + 8,
    { align: 'center' }
  );

  doc.setTextColor(100, 116, 139);
  doc.setFontSize(7.5);
  doc.text(`${schoolName} • Official Academic Schedule`, marginX, sigBaseY + 4.2);

  const safeName = `${sanitizeFileSlug(params.fileName)}.pdf`;
  doc.save(safeName);
}
