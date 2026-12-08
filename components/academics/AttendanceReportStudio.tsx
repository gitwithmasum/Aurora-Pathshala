'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Briefcase,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  Grid3X3,
  Layers,
  ListChecks,
  Loader2,
  MessageSquare,
  Printer,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { SchoolSettings, StaffMember, Student } from '@/types';
import { AdminConfigBundle } from '@/components/settings/admin-store';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { AttendanceLedger, AttendanceStatus } from './academics-store';
import {
  AttendanceCellCode,
  AttendanceDateColumn,
  AttendanceExportRow,
  DailyAttendanceSummaryPoint,
  exportAttendanceExcel,
} from '@/lib/attendance-excel';

type PeriodMode = 'single' | 'week' | 'month' | 'pick-dates' | 'range';
type ViewTab = 'matrix' | 'summary' | 'groups';
type RiskFilter = 'all' | 'at-risk' | 'absentees' | 'perfect';

interface AttendanceReportStudioProps {
  students: Student[];
  staffList: StaffMember[];
  attendance: AttendanceLedger;
  adminCfg: AdminConfigBundle;
  schoolSettings: SchoolSettings;
  currentSession: string;
  canManageStaffAttendance: boolean;
}

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}

function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map((x) => parseInt(x, 10));
  return new Date(y || 2026, (m || 1) - 1, d || 1);
}

function addDays(iso: string, delta: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + delta);
  return toIsoDate(d);
}

function getBangladeshWeekDates(anchorIso: string): string[] {
  const d = parseIsoDate(anchorIso);
  // Start week on Sunday (standard Bangladesh academic week Sun–Sat)
  const dayIdx = d.getDay(); // 0=Sun..6=Sat
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dayIdx);
  return Array.from({ length: 7 }, (_, i) => {
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
    return toIsoDate(cur);
  });
}

function getMonthAllDates(year: number, monthIdx: number): string[] {
  const daysInMonth = new Date(year, monthIdx + 1, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => `${year}-${pad2(monthIdx + 1)}-${pad2(i + 1)}`);
}

function getRangeDates(startIso: string, endIso: string): string[] {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (s > e) return [startIso];
  const out: string[] = [];
  const cur = new Date(s.getTime());
  let guard = 0;
  while (cur <= e && guard < 62) {
    out.push(toIsoDate(cur));
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return out;
}

function statusToCode(st?: AttendanceStatus): AttendanceCellCode {
  if (st === 'Present') return 'P';
  if (st === 'Absent') return 'A';
  if (st === 'Late') return 'L';
  if (st === 'Excused') return 'E';
  return '—';
}

function formatShortDate(iso: string, compactDayOnly: boolean): string {
  const d = parseIsoDate(iso);
  if (compactDayOnly) return pad2(d.getDate());
  return `${pad2(d.getDate())} ${MONTH_NAMES[d.getMonth()]?.slice(0, 3) || ''}`;
}

export const AttendanceReportStudio: React.FC<AttendanceReportStudioProps> = ({
  students,
  staffList,
  attendance,
  adminCfg,
  schoolSettings,
  currentSession,
  canManageStaffAttendance,
}) => {
  const todayIso = useMemo(() => toIsoDate(new Date()), []);
  const nowDate = useMemo(() => new Date(), []);

  // Core Filters
  const [scope, setScope] = useState<'student' | 'staff'>('student');
  const effectiveScope: 'student' | 'staff' = canManageStaffAttendance ? scope : 'student';
  const [periodMode, setPeriodMode] = useState<PeriodMode>('week');
  const [viewTab, setViewTab] = useState<ViewTab>('matrix');

  // Period Pickers
  const [singleDate, setSingleDate] = useState<string>(todayIso);
  const [weekAnchor, setWeekAnchor] = useState<string>(todayIso);
  const [selectedYear, setSelectedYear] = useState<number>(nowDate.getFullYear());
  const [selectedMonthIdx, setSelectedMonthIdx] = useState<number>(nowDate.getMonth());
  const [pickedDates, setPickedDates] = useState<string[]>([todayIso]);
  const [rangeStart, setRangeStart] = useState<string>(() => addDays(todayIso, -6));
  const [rangeEnd, setRangeEnd] = useState<string>(todayIso);

  // Entity Filters
  const [selectedMedium, setSelectedMedium] = useState<string>('All Mediums');
  const [selectedClass, setSelectedClass] = useState<string>('All Classes');
  const [selectedSection, setSelectedSection] = useState<string>('All');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All Departments');
  const [riskFilter, setRiskFilter] = useState<RiskFilter>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [exportingExcel, setExportingExcel] = useState(false);

  const mediumOptions = useMemo(() => {
    const fromCfg = (adminCfg.mediums || []).filter(Boolean);
    const fromStudents = students.map((s) => s.medium || 'Bangla Medium').filter(Boolean);
    return ['All Mediums', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.mediums, students]);

  const classOptions = useMemo(() => {
    const fromCfg = adminCfg.classes.map((c) => c.name);
    const fromStudents = students.map((s) => `Class ${s.class}`);
    return ['All Classes', ...Array.from(new Set([...fromCfg, ...fromStudents]))];
  }, [adminCfg.classes, students]);

  const sectionOptions = useMemo(() => {
    const secs = Array.from(new Set(students.map((s) => s.section).filter(Boolean))).sort();
    return ['All', ...(secs.length > 0 ? secs : ['A', 'B'])];
  }, [students]);

  const departmentOptions = useMemo(() => {
    const depts = Array.from(new Set(staffList.map((s) => s.department).filter(Boolean))).sort();
    return ['All Departments', ...depts];
  }, [staffList]);

  const yearOptions = useMemo(() => {
    const y = nowDate.getFullYear();
    return [y - 1, y, y + 1].map((yr) => ({ value: String(yr), label: String(yr) }));
  }, [nowDate]);

  // All dates in the currently active ledger for quick "marked dot" indicator on mini-calendar
  const markedDatesSet = useMemo(() => {
    const set = new Set<string>();
    const scopeToken = `::${effectiveScope}::`;
    Object.keys(attendance).forEach((key) => {
      const idx = key.indexOf(scopeToken);
      if (idx > 0) {
        set.add(key.slice(0, idx));
      }
    });
    return set;
  }, [attendance, effectiveScope]);

  // Holiday lookup map
  const holidayMap = useMemo(() => {
    const map = new Map<string, string>();
    adminCfg.holidays.forEach((h) => map.set(h.date, h.title));
    return map;
  }, [adminCfg.holidays]);

  // Month dates for Month Mode & Pick-Dates Mini-Calendar
  const currentMonthDates = useMemo(
    () => getMonthAllDates(selectedYear, selectedMonthIdx),
    [selectedYear, selectedMonthIdx]
  );

  // Resolve Active Date List based on Period Mode
  const activeDates: string[] = useMemo(() => {
    if (periodMode === 'single') return [singleDate];
    if (periodMode === 'week') return getBangladeshWeekDates(weekAnchor);
    if (periodMode === 'month') return currentMonthDates;
    if (periodMode === 'pick-dates') {
      const inMonth = pickedDates
        .filter((d) => d.startsWith(`${selectedYear}-${pad2(selectedMonthIdx + 1)}-`))
        .sort();
      return inMonth.length > 0 ? inMonth : [currentMonthDates[0] || todayIso];
    }
    return getRangeDates(rangeStart, rangeEnd);
  }, [
    periodMode,
    singleDate,
    weekAnchor,
    currentMonthDates,
    pickedDates,
    selectedYear,
    selectedMonthIdx,
    rangeStart,
    rangeEnd,
    todayIso,
  ]);

  const periodLabel = useMemo(() => {
    if (periodMode === 'single') return `Date: ${singleDate}`;
    if (periodMode === 'week') {
      const first = activeDates[0] || weekAnchor;
      const last = activeDates[activeDates.length - 1] || weekAnchor;
      return `Week: ${first} to ${last}`;
    }
    if (periodMode === 'month') {
      return `${MONTH_NAMES[selectedMonthIdx]} ${selectedYear}`;
    }
    if (periodMode === 'pick-dates') {
      return `${MONTH_NAMES[selectedMonthIdx]} ${selectedYear} (${activeDates.length} Selected Day${
        activeDates.length === 1 ? '' : 's'
      })`;
    }
    return `Range: ${rangeStart} to ${rangeEnd}`;
  }, [periodMode, singleDate, activeDates, weekAnchor, selectedMonthIdx, selectedYear, rangeStart, rangeEnd]);

  // Build Date Column Metadata
  const dateColumns: AttendanceDateColumn[] = useMemo(() => {
    const compactDayOnly = periodMode === 'month' && activeDates.length > 14;
    return activeDates.map((iso) => {
      const d = parseIsoDate(iso);
      const dayShort = WEEKDAY_SHORT[d.getDay()] || 'Sun';
      const holidayTitle = holidayMap.get(iso);
      const kind: AttendanceDateColumn['kind'] = holidayTitle
        ? 'holiday'
        : adminCfg.weekendDays.includes(dayShort)
          ? 'weekend'
          : 'working';
      return {
        date: iso,
        shortLabel: formatShortDate(iso, compactDayOnly),
        dayShort,
        kind,
        holidayTitle,
      };
    });
  }, [activeDates, periodMode, holidayMap, adminCfg.weekendDays]);

  // Filtered Entities (Students or Staff)
  const filteredEntities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (effectiveScope === 'student') {
      return students
        .filter((s) => {
          const stMedium = s.medium || 'Bangla Medium';
          const medMatch =
            selectedMedium === 'All Mediums' ||
            stMedium.toLowerCase() === selectedMedium.toLowerCase();
          const clsMatch =
            selectedClass === 'All Classes' ||
            selectedClass.toLowerCase() === `class ${s.class}`.toLowerCase() ||
            selectedClass === s.class;
          const secMatch = selectedSection === 'All' || s.section === selectedSection;
          const qMatch =
            !q ||
            s.name.toLowerCase().includes(q) ||
            s.roll.toLowerCase().includes(q) ||
            s.admissionNo.toLowerCase().includes(q) ||
            stMedium.toLowerCase().includes(q);
          return medMatch && clsMatch && secMatch && qMatch;
        })
        .map((s) => {
          const stMedium = s.medium || 'Bangla Medium';
          return {
            id: s.id,
            code: `#${s.roll}`,
            secondaryId: s.admissionNo,
            name: s.name,
            avatar: s.photoUrl,
            groupLabel: `Class ${s.class} (${s.section}) • ${stMedium}`,
            groupKey: `Class ${s.class} (${s.section}) • ${stMedium}`,
            phone: s.contact,
            rawStudent: s,
          };
        });
    }

    return staffList
      .filter((st) => {
        const deptMatch = selectedDepartment === 'All Departments' || st.department === selectedDepartment;
        const qMatch =
          !q ||
          st.name.toLowerCase().includes(q) ||
          st.employeeId.toLowerCase().includes(q) ||
          st.designation.toLowerCase().includes(q);
        return deptMatch && qMatch;
      })
      .map((st) => ({
        id: st.id,
        code: st.employeeId,
        secondaryId: st.designation,
        name: st.name,
        avatar: st.avatarUrl,
        groupLabel: st.department,
        groupKey: st.department,
        phone: st.phone,
        rawStudent: undefined as Student | undefined,
      }));
  }, [
    effectiveScope,
    students,
    staffList,
    selectedMedium,
    selectedClass,
    selectedSection,
    selectedDepartment,
    searchQuery,
  ]);

  // Compute Matrix & Analytics Rows from REAL attendance ledger
  const computedRows = useMemo(() => {
    const rows: (AttendanceExportRow & {
      avatar: string;
      groupKey: string;
      rawStudent?: Student;
    })[] = filteredEntities.map((ent) => {
      const cells: Record<string, AttendanceCellCode> = {};
      let present = 0;
      let absent = 0;
      let late = 0;
      let excused = 0;

      dateColumns.forEach((col) => {
        const recorded = attendance[`${col.date}::${effectiveScope}::${ent.id}`];
        if (recorded) {
          const code = statusToCode(recorded);
          cells[col.date] = code;
          if (code === 'P') present += 1;
          else if (code === 'A') absent += 1;
          else if (code === 'L') late += 1;
          else if (code === 'E') excused += 1;
        } else if (col.kind === 'holiday') {
          cells[col.date] = 'HOL';
        } else if (col.kind === 'weekend') {
          cells[col.date] = 'OFF';
        } else {
          cells[col.date] = '—';
        }
      });

      const markedDays = present + absent + late + excused;
      const rate = markedDays > 0 ? Math.round(((present + late) / markedDays) * 100) : null;

      return {
        id: ent.id,
        code: ent.code,
        secondaryId: ent.secondaryId,
        name: ent.name,
        avatar: ent.avatar,
        groupLabel: ent.groupLabel,
        groupKey: ent.groupKey,
        phone: ent.phone,
        cells,
        present,
        absent,
        late,
        excused,
        markedDays,
        rate,
        rawStudent: ent.rawStudent,
      };
    });

    if (riskFilter === 'at-risk') {
      return rows.filter((r) => r.rate !== null && r.rate < 80);
    }
    if (riskFilter === 'absentees') {
      return rows.filter((r) => r.absent > 0);
    }
    if (riskFilter === 'perfect') {
      return rows.filter((r) => r.rate === 100 && r.markedDays > 0);
    }
    return rows;
  }, [filteredEntities, dateColumns, attendance, effectiveScope, riskFilter]);

  // Daily Breakdown Points (for Recharts Trend Chart + Excel Sheet 2)
  const dailyPoints: DailyAttendanceSummaryPoint[] = useMemo(() => {
    return dateColumns.map((col) => {
      let present = 0;
      let absent = 0;
      let late = 0;
      let excused = 0;
      computedRows.forEach((row) => {
        const c = row.cells[col.date];
        if (c === 'P') present += 1;
        else if (c === 'A') absent += 1;
        else if (c === 'L') late += 1;
        else if (c === 'E') excused += 1;
      });
      const markedCount = present + absent + late + excused;
      const rate = markedCount > 0 ? Math.round(((present + late) / markedCount) * 100) : 0;
      return {
        date: col.date,
        dayShort: col.dayShort,
        kind: col.kind,
        holidayTitle: col.holidayTitle,
        present,
        absent,
        late,
        excused,
        markedCount,
        rate,
      };
    });
  }, [dateColumns, computedRows]);

  // Overall KPIs
  const kpis = useMemo(() => {
    let totalPresent = 0;
    let totalAbsent = 0;
    let totalLate = 0;
    let totalExcused = 0;
    let totalMarked = 0;
    let atRiskCount = 0;

    computedRows.forEach((r) => {
      totalPresent += r.present;
      totalAbsent += r.absent;
      totalLate += r.late;
      totalExcused += r.excused;
      totalMarked += r.markedDays;
      if (r.rate !== null && r.rate < 80) atRiskCount += 1;
    });

    const overallRate =
      totalMarked > 0 ? Math.round(((totalPresent + totalLate) / totalMarked) * 100) : 0;
    const markedDatesCount = dailyPoints.filter((d) => d.markedCount > 0).length;

    return {
      overallRate,
      totalPresent,
      totalAbsent,
      totalLate,
      totalExcused,
      totalMarked,
      atRiskCount,
      markedDatesCount,
    };
  }, [computedRows, dailyPoints]);

  // Group / Class-Wise Breakdown
  const groupStats = useMemo(() => {
    const map = new Map<
      string,
      { label: string; headcount: number; present: number; absent: number; late: number; marked: number; atRisk: number }
    >();
    computedRows.forEach((r) => {
      const cur = map.get(r.groupKey) || {
        label: r.groupKey,
        headcount: 0,
        present: 0,
        absent: 0,
        late: 0,
        marked: 0,
        atRisk: 0,
      };
      cur.headcount += 1;
      cur.present += r.present;
      cur.absent += r.absent;
      cur.late += r.late;
      cur.marked += r.markedDays;
      if (r.rate !== null && r.rate < 80) cur.atRisk += 1;
      map.set(r.groupKey, cur);
    });
    return Array.from(map.values()).map((g) => ({
      ...g,
      rate: g.marked > 0 ? Math.round(((g.present + g.late) / g.marked) * 100) : 0,
    }));
  }, [computedRows]);

  const filterSummary = useMemo(() => {
    const parts: string[] = [];
    if (effectiveScope === 'student') {
      parts.push(selectedMedium);
      parts.push(selectedClass);
      if (selectedSection !== 'All') parts.push(`Section ${selectedSection}`);
    } else {
      parts.push(selectedDepartment);
    }
    if (riskFilter !== 'all') parts.push(`Filter: ${riskFilter}`);
    return parts.join(' • ');
  }, [effectiveScope, selectedMedium, selectedClass, selectedSection, selectedDepartment, riskFilter]);

  // Pick-Dates Mini Calendar helpers
  const togglePickedDate = (iso: string) => {
    setPickedDates((prev) =>
      prev.includes(iso) ? prev.filter((d) => d !== iso) : [...prev, iso].sort()
    );
  };

  const selectMarkedInMonth = () => {
    const marked = currentMonthDates.filter((d) => markedDatesSet.has(d));
    setPickedDates(marked.length > 0 ? marked : [todayIso]);
  };

  const selectWorkingInMonth = () => {
    const working = currentMonthDates.filter((iso) => {
      const d = parseIsoDate(iso);
      const dayShort = WEEKDAY_SHORT[d.getDay()];
      return !holidayMap.has(iso) && !adminCfg.weekendDays.includes(dayShort);
    });
    setPickedDates(working);
  };

  const stepMonth = (delta: number) => {
    const d = new Date(selectedYear, selectedMonthIdx + delta, 1);
    setSelectedYear(d.getFullYear());
    setSelectedMonthIdx(d.getMonth());
  };

  const handleDownloadExcel = async () => {
    setExportingExcel(true);
    try {
      await exportAttendanceExcel({
        schoolSettings,
        currentSession,
        scope: effectiveScope,
        periodLabel,
        filterSummary,
        dateColumns,
        rows: computedRows,
        dailyPoints,
        overallRate: kpis.overallRate,
        totalPresent: kpis.totalPresent,
        totalAbsent: kpis.totalAbsent,
        totalLate: kpis.totalLate,
        atRiskCount: kpis.atRiskCount,
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const handleWhatsAppAlert = (row: (typeof computedRows)[number]) => {
    const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
    const msg =
      effectiveScope === 'student'
        ? `📢 *${schoolName}* — Attendance Report Alert\n\nDear Guardian, *${row.name}* (${row.groupLabel}, Roll ${row.code}) has *${row.absent} absence(s)* during *${periodLabel}* (Attendance Rate: ${row.rate !== null ? `${row.rate}%` : 'N/A'}). Please ensure regular attendance.`
        : `📢 *${schoolName}* — Staff Attendance Notice\n\nDear ${row.name}, your attendance summary for *${periodLabel}*: Present ${row.present}, Absent ${row.absent}, Late ${row.late}.`;
    const digits = (row.phone || '').replace(/\D/g, '');
    const waUrl = digits
      ? `https://wa.me/${digits.startsWith('88') ? digits : `88${digits}`}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePrintPdfRegister = () => {
    const printBranding = adminCfg.printBranding;
    const win = window.open('', '_blank', 'width=1100,height=860');
    if (!win) {
      window.print();
      return;
    }

    const esc = (v: unknown) =>
      String(v ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const schoolName = schoolSettings.schoolName || 'Aurora Pathshala';
    const schoolAddress = schoolSettings.address || 'Dhaka, Bangladesh';
    const schoolEiin = schoolSettings.eiin || '134521';
    const isLandscape = dateColumns.length > 5;
    const issuedOn = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    const logoHtml =
      printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${esc(schoolSettings.schoolLogoUrl)}" class="logo" alt="${esc(schoolName)}" />`
        : `<div class="monogram">${esc(schoolName.slice(0, 2).toUpperCase())}</div>`;

    const sigHtml =
      printBranding.autoIncludeSignature && printBranding.signatureUrl
        ? `<img src="${esc(printBranding.signatureUrl)}" class="sig-img" alt="Signature" />`
        : `<div class="sig-script">${esc(printBranding.principalName || 'Principal')}</div>`;

    const dateHeaderHtml = dateColumns
      .map(
        (c) =>
          `<th class="d-th ${c.kind !== 'working' ? 'd-off' : ''}">${esc(c.shortLabel)}<br/><span>${esc(c.dayShort)}</span></th>`
      )
      .join('');

    const bodyRowsHtml = computedRows
      .map((row, idx) => {
        const cellsHtml = dateColumns
          .map((c) => {
            const code = row.cells[c.date] || '—';
            const cls =
              code === 'P'
                ? 'c-p'
                : code === 'A'
                  ? 'c-a'
                  : code === 'L'
                    ? 'c-l'
                    : code === 'E'
                      ? 'c-e'
                      : code === 'OFF' || code === 'HOL'
                        ? 'c-off'
                        : 'c-none';
            return `<td class="d-td ${cls}">${code}</td>`;
          })
          .join('');
        const rateCls =
          row.rate === null ? 'r-none' : row.rate >= 85 ? 'r-ok' : row.rate >= 75 ? 'r-warn' : 'r-bad';
        return `<tr class="${idx % 2 === 1 ? 'alt' : ''}">
          <td class="mono fw-b">${esc(row.code)}</td>
          <td><strong>${esc(row.name)}</strong><div class="sub">${esc(row.groupLabel)}</div></td>
          ${cellsHtml}
          <td class="mono c-p">${row.present}</td>
          <td class="mono c-a">${row.absent}</td>
          <td class="mono c-l">${row.late}</td>
          <td class="mono ${rateCls}">${row.rate !== null ? `${row.rate}%` : '—'}</td>
        </tr>`;
      })
      .join('');

    win.document.write(`<!DOCTYPE html>
<html><head><meta charset="utf-8" /><title>Attendance Report — ${esc(schoolName)}</title>
<style>
  @page { size: A4 ${isLandscape ? 'landscape' : 'portrait'}; margin: 0; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  html, body { margin: 0; padding: 0; background: #ffffff; color: #0f172a; font-family: 'Segoe UI', system-ui, sans-serif; }
  .sheet { width: ${isLandscape ? '297mm' : '210mm'}; min-height: ${isLandscape ? '210mm' : '297mm'}; margin: 0 auto; padding: 10mm 11mm; display: flex; flex-direction: column; justify-content: space-between; }
  .hero { position: relative; border-radius: 14px; overflow: hidden; background: linear-gradient(135deg, #031f1e 0%, #073b3a 55%, #0a4f55 100%); color: #fff; padding: 13px 18px; margin-bottom: 11px; }
  .accent { position: absolute; top: 0; left: 0; right: 0; height: 4px; background: linear-gradient(90deg, #34d399, #2dd4bf, #fbbf24); }
  .hero-row { display: flex; justify-content: space-between; align-items: center; gap: 12px; }
  .brand { display: flex; align-items: center; gap: 11px; }
  .logo { width: 42px; height: 42px; border-radius: 11px; object-fit: cover; border: 2px solid rgba(52,211,153,0.55); background: #fff; }
  .monogram { width: 42px; height: 42px; border-radius: 11px; background: linear-gradient(135deg, #10b981, #06b6d4); display: flex; align-items: center; justify-content: center; font-weight: 900; font-size: 15px; color: #022c22; }
  h1 { margin: 0; font-size: 16px; font-weight: 900; }
  .meta { margin: 2px 0 0; font-size: 9.5px; color: #a7f3d0; }
  .tag { display: inline-block; padding: 2px 9px; border-radius: 999px; background: rgba(251,191,36,0.2); border: 1px solid rgba(251,191,36,0.5); color: #fde68a; font-size: 8.5px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.08em; }
  .doc-title { font-size: 12.5px; font-weight: 900; margin-top: 4px; }
  .doc-sub { font-size: 9px; color: #cbd5e1; font-family: monospace; }
  .kpis { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; margin-bottom: 10px; }
  .kpi { border-radius: 10px; padding: 8px 10px; border: 1px solid #cbd5e1; background: #f8fafc; }
  .kpi-l { font-size: 8px; font-weight: 800; text-transform: uppercase; color: #475569; }
  .kpi-v { font-size: 14px; font-weight: 900; font-family: monospace; margin-top: 2px; }
  .tbl-wrap { border: 1px solid #cbd5e1; border-radius: 11px; overflow: hidden; }
  table { width: 100%; border-collapse: collapse; font-size: ${dateColumns.length > 18 ? '7.5px' : '9px'}; }
  thead tr { background: linear-gradient(90deg, #063837, #0a4e53); color: #fff; }
  th { padding: 6px 4px; font-weight: 800; text-transform: uppercase; border-bottom: 2px solid #14b8a6; }
  th span { font-size: 7px; color: #a7f3d0; font-weight: 600; }
  .d-th { text-align: center; min-width: ${dateColumns.length > 18 ? '18px' : '28px'}; }
  .d-off { background: #334155 !important; }
  td { padding: 5px 4px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
  tr.alt td { background: #f8fafc; }
  .sub { font-size: 7.5px; color: #64748b; }
  .mono { font-family: monospace; text-align: center; }
  .fw-b { font-weight: 800; color: #0f766e; }
  .d-td { text-align: center; font-weight: 900; font-family: monospace; }
  .c-p { background: #dcfce7 !important; color: #166534; }
  .c-a { background: #ffe4e6 !important; color: #be123c; }
  .c-l { background: #fef3c7 !important; color: #b45309; }
  .c-e { background: #e0f2fe !important; color: #0369a1; }
  .c-off { background: #f1f5f9 !important; color: #64748b; font-size: 7px; }
  .c-none { color: #94a3b8; }
  .r-ok { font-weight: 900; color: #166534; background: #dcfce7 !important; }
  .r-warn { font-weight: 900; color: #b45309; background: #fef3c7 !important; }
  .r-bad { font-weight: 900; color: #be123c; background: #ffe4e6 !important; }
  .r-none { color: #64748b; }
  .foot { margin-top: 16px; display: flex; justify-content: space-between; align-items: flex-end; padding: 0 12px; }
  .sig { text-align: center; min-width: 170px; }
  .sig-img { max-height: 34px; max-width: 130px; object-fit: contain; margin: 0 auto 3px; display: block; }
  .sig-script { font-family: Georgia, serif; font-style: italic; font-size: 13px; color: #0f766e; margin-bottom: 3px; }
  .sig-line { border-top: 1.5px solid #334155; padding-top: 4px; font-size: 10px; font-weight: 800; }
  .bar { margin-top: 10px; padding-top: 6px; border-top: 1px dashed #cbd5e1; display: flex; justify-content: space-between; font-size: 8px; color: #64748b; font-weight: 600; }
</style></head><body>
  <div class="sheet">
    <div>
      <div class="hero">
        <div class="accent"></div>
        <div class="hero-row">
          <div class="brand">
            ${logoHtml}
            <div>
              <h1>${esc(schoolName)}</h1>
              <p class="meta">${esc(schoolAddress)} • EIIN: ${esc(schoolEiin)}</p>
            </div>
          </div>
          <div style="text-align:right;">
            <span class="tag">${effectiveScope === 'student' ? 'Student' : 'Staff'} Attendance Register</span>
            <div class="doc-title">${esc(periodLabel)}</div>
            <div class="doc-sub">Session ${esc(currentSession)} • ${esc(filterSummary)} • Printed ${issuedOn}</div>
          </div>
        </div>
      </div>

      <div class="kpis">
        <div class="kpi" style="background:#ecfdf5;border-color:#6ee7b7;"><div class="kpi-l">Attendance Rate</div><div class="kpi-v" style="color:#047857;">${kpis.overallRate}%</div></div>
        <div class="kpi"><div class="kpi-l">Present Marks</div><div class="kpi-v" style="color:#166534;">${kpis.totalPresent}</div></div>
        <div class="kpi"><div class="kpi-l">Absent Marks</div><div class="kpi-v" style="color:#be123c;">${kpis.totalAbsent}</div></div>
        <div class="kpi"><div class="kpi-l">Late / Excused</div><div class="kpi-v" style="color:#b45309;">${kpis.totalLate + kpis.totalExcused}</div></div>
        <div class="kpi" style="background:#fff1f2;border-color:#fda4af;"><div class="kpi-l">Below 80% Alert</div><div class="kpi-v" style="color:#be123c;">${kpis.atRiskCount}</div></div>
      </div>

      <div class="tbl-wrap">
        <table>
          <thead>
            <tr>
              <th>${effectiveScope === 'student' ? 'Roll' : 'ID'}</th>
              <th style="text-align:left;">Name &amp; ${effectiveScope === 'student' ? 'Class' : 'Dept'}</th>
              ${dateHeaderHtml}
              <th class="d-th">P</th>
              <th class="d-th">A</th>
              <th class="d-th">L</th>
              <th class="d-th">%</th>
            </tr>
          </thead>
          <tbody>
            ${bodyRowsHtml || `<tr><td colspan="${dateColumns.length + 6}" style="text-align:center;padding:16px;color:#64748b;">No records match current filter.</td></tr>`}
          </tbody>
        </table>
      </div>
    </div>

    <div>
      <div class="foot">
        <div class="sig">
          <div class="sig-script" style="color:#475569;">Verified</div>
          <div class="sig-line">Class Teacher / Coordinator</div>
        </div>
        <div class="sig">
          ${sigHtml}
          <div class="sig-line">${esc(printBranding.principalName || 'Principal & Head of Institution')}</div>
        </div>
      </div>
      <div class="bar">
        <span>AURORA PATHSHALA OS • CODES: P=Present, A=Absent, L=Late, E=Excused, OFF=Weekend, HOL=Holiday</span>
        <span>${computedRows.length} RECORDS • ${dateColumns.length} DAY(S) • ${issuedOn}</span>
      </div>
    </div>
  </div>
  <script>window.onload = () => { setTimeout(() => window.print(), 180); };</script>
</body></html>`);
    win.document.close();
  };

  // Mini Calendar Leading Empty Cells for Pick-Dates Mode
  const firstDayOffset = useMemo(() => {
    const first = new Date(selectedYear, selectedMonthIdx, 1);
    return first.getDay(); // 0=Sun..6=Sat
  }, [selectedYear, selectedMonthIdx]);

  const cellStyle = (code: AttendanceCellCode) => {
    if (code === 'P')
      return 'bg-emerald-500/20 text-emerald-500 border-emerald-400/35';
    if (code === 'A')
      return 'bg-rose-500/20 text-rose-500 border-rose-400/35';
    if (code === 'L')
      return 'bg-amber-500/20 text-amber-500 border-amber-400/35';
    if (code === 'E')
      return 'bg-sky-500/20 text-sky-500 border-sky-400/35';
    if (code === 'OFF' || code === 'HOL')
      return 'bg-slate-500/15 text-[var(--text-muted)] border-[var(--border-subtle)] text-[9px]';
    return 'bg-transparent text-[var(--text-muted)]/50 border-transparent';
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* 1. FUTURISTIC COMMAND HEADER & PERIOD MODE SELECTOR */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/15 text-emerald-500 border border-emerald-400/30">
                <Sparkles className="w-3 h-3" />
                Attendance Analytics Studio
              </span>
              <span className="text-[10.5px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400">
                {periodLabel}
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
              Flexible Attendance Reports &amp; Multi-Sheet Excel Export
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Select a specific date, full 1 week, entire month, individual dates inside a month, or custom range — Session {currentSession}
            </p>
          </div>

          {/* Primary Export Actions */}
          <div className="flex flex-wrap items-center gap-2.5">
            {canManageStaffAttendance && (
              <div className="inline-flex p-1 rounded-full bg-black/10 dark:bg-white/[0.05] border border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => setScope('student')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all ${
                    effectiveScope === 'student'
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Users className="w-3 h-3" />
                  <span>Students</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScope('staff')}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-bold flex items-center gap-1 transition-all ${
                    effectiveScope === 'staff'
                      ? 'bg-violet-500 text-white shadow-sm'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  <Briefcase className="w-3 h-3" />
                  <span>Staff</span>
                </button>
              </div>
            )}

            <button
              type="button"
              disabled={exportingExcel}
              onClick={() => void handleDownloadExcel()}
              className="px-4 py-2 rounded-full bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-emerald-600/25 transition-all disabled:opacity-60"
            >
              {exportingExcel ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FileSpreadsheet className="w-3.5 h-3.5" />
              )}
              <span>{exportingExcel ? 'Generating Excel...' : 'Download Excel (.xlsx)'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrintPdfRegister}
              className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-all"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / PDF Register</span>
            </button>
          </div>
        </div>

        {/* 5 Period Mode Pills */}
        <div className="flex items-center gap-1.5 p-1.5 rounded-2xl bg-black/[0.05] dark:bg-white/[0.04] border border-[var(--border-subtle)] overflow-x-auto ios-scroll">
          {(
            [
              { id: 'single' as const, label: 'Single Date', icon: Calendar },
              { id: 'week' as const, label: '1 Week (7 Days)', icon: CalendarDays },
              { id: 'month' as const, label: 'Full Month', icon: Grid3X3 },
              { id: 'pick-dates' as const, label: 'Pick Dates in Month', icon: ListChecks },
              { id: 'range' as const, label: 'Custom Range', icon: CalendarRange },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            const active = periodMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setPeriodMode(m.id)}
                className={`flex-1 min-w-max px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  active
                    ? 'bg-[var(--primary)] text-white shadow-md'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-black/5 dark:hover:bg-white/5'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        {/* Dynamic Date Controls for the Chosen Mode */}
        <div className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-black/[0.02] dark:bg-white/[0.025] space-y-3.5">
          {periodMode === 'single' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="w-52">
                <GlassDatePicker
                  value={singleDate}
                  onChange={setSingleDate}
                  className="w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                  ariaLabel="Select report date"
                />
              </div>
              <button
                type="button"
                onClick={() => setSingleDate(todayIso)}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]"
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => setSingleDate(addDays(todayIso, -1))}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]"
              >
                Yesterday
              </button>
            </div>
          )}

          {periodMode === 'week' && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setWeekAnchor((prev) => addDays(prev, -7))}
                  className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center hover:border-[var(--primary)]"
                  title="Previous Week"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <div className="w-48">
                  <GlassDatePicker
                    value={weekAnchor}
                    onChange={setWeekAnchor}
                    className="w-full px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Pick any date inside week"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setWeekAnchor((prev) => addDays(prev, 7))}
                  className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center hover:border-[var(--primary)]"
                  title="Next Week"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setWeekAnchor(todayIso)}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-400/30"
                >
                  This Week
                </button>
                <button
                  type="button"
                  onClick={() => setWeekAnchor(addDays(todayIso, -7))}
                  className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                >
                  Last Week
                </button>
              </div>
              <span className="text-[11px] font-mono font-bold text-[var(--text-muted)]">
                {activeDates[0]} → {activeDates[activeDates.length - 1]} (7 days)
              </span>
            </div>
          )}

          {(periodMode === 'month' || periodMode === 'pick-dates') && (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => stepMonth(-1)}
                    className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center hover:border-[var(--primary)]"
                    title="Previous Month"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className="w-40">
                    <GlassSelect
                      value={String(selectedMonthIdx)}
                      onChange={(v) => setSelectedMonthIdx(Number(v))}
                      options={MONTH_NAMES.map((m, idx) => ({ value: String(idx), label: m }))}
                      className="w-full px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                      ariaLabel="Select month"
                    />
                  </div>
                  <div className="w-28">
                    <GlassSelect
                      value={String(selectedYear)}
                      onChange={(v) => setSelectedYear(Number(v))}
                      options={yearOptions}
                      className="w-full px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                      ariaLabel="Select year"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => stepMonth(1)}
                    className="w-8 h-8 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-center justify-center hover:border-[var(--primary)]"
                    title="Next Month"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {periodMode === 'pick-dates' && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectMarkedInMonth}
                      className="px-3 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-500 border border-emerald-400/30 hover:bg-emerald-500 hover:text-white transition-colors"
                    >
                      Marked Days Only
                    </button>
                    <button
                      type="button"
                      onClick={selectWorkingInMonth}
                      className="px-3 py-1 rounded-full text-[11px] font-bold bg-sky-500/15 text-sky-500 border border-sky-400/30 hover:bg-sky-500 hover:text-white transition-colors"
                    >
                      All Working Days
                    </button>
                    <button
                      type="button"
                      onClick={() => setPickedDates([todayIso])}
                      className="px-3 py-1 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                    >
                      Reset
                    </button>
                  </div>
                )}
              </div>

              {/* Interactive Multi-Date Calendar Grid inside Month */}
              {periodMode === 'pick-dates' && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10.5px] text-[var(--text-muted)]">
                    <span>
                      Click dates below to include/exclude them in your report &amp; Excel sheet:
                    </span>
                    <span className="inline-flex items-center gap-2 font-bold">
                      <span className="inline-flex items-center gap-1">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        Has Attendance
                      </span>
                      <span className="text-[var(--primary)]">
                        {activeDates.length} selected
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5">
                    {WEEKDAY_SHORT.map((wd) => (
                      <div
                        key={wd}
                        className="text-center text-[10px] font-black uppercase text-[var(--text-muted)] py-1"
                      >
                        {wd}
                      </div>
                    ))}
                    {Array.from({ length: firstDayOffset }).map((_, idx) => (
                      <div key={`pad-${idx}`} />
                    ))}
                    {currentMonthDates.map((iso) => {
                      const d = parseIsoDate(iso);
                      const dayShort = WEEKDAY_SHORT[d.getDay()];
                      const isPicked = pickedDates.includes(iso);
                      const hasData = markedDatesSet.has(iso);
                      const isHoliday = holidayMap.has(iso);
                      const isWeekend = adminCfg.weekendDays.includes(dayShort);
                      return (
                        <button
                          key={iso}
                          type="button"
                          onClick={() => togglePickedDate(iso)}
                          title={
                            isHoliday
                              ? `${iso} • Holiday: ${holidayMap.get(iso)}`
                              : isWeekend
                                ? `${iso} • Weekly Off (${dayShort})`
                                : hasData
                                  ? `${iso} • Attendance Recorded`
                                  : iso
                          }
                          className={`relative py-2 rounded-xl text-xs font-mono font-bold border transition-all flex flex-col items-center justify-center ${
                            isPicked
                              ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-md scale-[1.02]'
                              : isHoliday || isWeekend
                                ? 'bg-slate-500/10 text-[var(--text-muted)] border-[var(--border-subtle)] opacity-75 hover:opacity-100'
                                : 'bg-[var(--bg-card)] text-[var(--text-main)] border-[var(--border-subtle)] hover:border-[var(--primary)]'
                          }`}
                        >
                          <span>{d.getDate()}</span>
                          {hasData && (
                            <span
                              className={`w-1.5 h-1.5 rounded-full mt-0.5 ${
                                isPicked ? 'bg-amber-300' : 'bg-emerald-400'
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {periodMode === 'range' && (
            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[var(--text-muted)]">From:</span>
                <div className="w-44">
                  <GlassDatePicker
                    value={rangeStart}
                    onChange={setRangeStart}
                    className="w-full px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Range start date"
                  />
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[var(--text-muted)]">To:</span>
                <div className="w-44">
                  <GlassDatePicker
                    value={rangeEnd}
                    onChange={setRangeEnd}
                    className="w-full px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Range end date"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setRangeStart(addDays(todayIso, -13));
                  setRangeEnd(todayIso);
                }}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]"
              >
                Last 14 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  setRangeStart(addDays(todayIso, -29));
                  setRangeEnd(todayIso);
                }}
                className="px-3 py-1.5 rounded-full text-[11px] font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-emerald-400 text-[var(--text-main)]"
              >
                Last 30 Days
              </button>
            </div>
          )}

          {/* Entity Filter Strip */}
          <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--border-subtle)]">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={effectiveScope === 'student' ? 'Search name, roll, ID...' : 'Search staff name or ID...'}
                className="w-full pl-9 pr-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
              />
            </div>

            {effectiveScope === 'student' ? (
              <>
                <div className="w-40">
                  <GlassSelect
                    value={selectedMedium}
                    onChange={setSelectedMedium}
                    options={mediumOptions}
                    className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Filter medium"
                  />
                </div>
                <div className="w-36">
                  <GlassSelect
                    value={selectedClass}
                    onChange={setSelectedClass}
                    options={classOptions}
                    className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Filter class"
                  />
                </div>
                <div className="w-28">
                  <GlassSelect
                    value={selectedSection}
                    onChange={setSelectedSection}
                    options={sectionOptions.map((s) => ({
                      value: s,
                      label: s === 'All' ? 'All Sec' : `Sec ${s}`,
                    }))}
                    className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                    ariaLabel="Filter section"
                  />
                </div>
              </>
            ) : (
              <div className="w-44">
                <GlassSelect
                  value={selectedDepartment}
                  onChange={setSelectedDepartment}
                  options={departmentOptions}
                  className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                  ariaLabel="Filter department"
                />
              </div>
            )}

            <div className="w-40">
              <GlassSelect
                value={riskFilter}
                onChange={(v) => setRiskFilter(v as RiskFilter)}
                options={[
                  { value: 'all', label: 'All Records' },
                  { value: 'at-risk', label: 'At-Risk (<80%)' },
                  { value: 'absentees', label: 'Has Absences' },
                  { value: 'perfect', label: '100% Perfect' },
                ]}
                className="w-full px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold"
                ariaLabel="Filter attendance risk"
              />
            </div>
          </div>
        </div>

        {/* 2. FIVE EXECUTIVE KPI CARDS */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
          <div className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/[0.06]">
            <span className="text-[10.5px] font-bold text-emerald-500 block">Overall Rate</span>
            <p className="text-2xl font-black font-mono text-emerald-500 mt-1">{kpis.overallRate}%</p>
            <span className="text-[10px] text-[var(--text-muted)]">
              {kpis.markedDatesCount} of {dateColumns.length} day(s) marked
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-teal-500/25 bg-teal-500/[0.05]">
            <span className="text-[10.5px] font-bold text-teal-500 block">Present Marks</span>
            <p className="text-2xl font-black font-mono text-teal-500 mt-1">{kpis.totalPresent}</p>
            <span className="text-[10px] text-[var(--text-muted)]">
              {computedRows.length} {effectiveScope === 'student' ? 'students' : 'staff'} shown
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-rose-500/25 bg-rose-500/[0.05]">
            <span className="text-[10.5px] font-bold text-rose-500 block">Absent Marks</span>
            <p className="text-2xl font-black font-mono text-rose-500 mt-1">{kpis.totalAbsent}</p>
            <span className="text-[10px] text-[var(--text-muted)]">Across selected period</span>
          </div>
          <div className="p-4 rounded-2xl border border-amber-500/25 bg-amber-500/[0.05]">
            <span className="text-[10.5px] font-bold text-amber-500 block">Late &amp; Excused</span>
            <p className="text-2xl font-black font-mono text-amber-500 mt-1">
              {kpis.totalLate + kpis.totalExcused}
            </p>
            <span className="text-[10px] text-[var(--text-muted)]">
              {kpis.totalLate} Late • {kpis.totalExcused} Excused
            </span>
          </div>
          <div className="p-4 rounded-2xl border border-fuchsia-500/25 bg-fuchsia-500/[0.05] col-span-2 md:col-span-1">
            <span className="text-[10.5px] font-bold text-fuchsia-500 block">Below 80% Alert</span>
            <p className="text-2xl font-black font-mono text-fuchsia-500 mt-1">{kpis.atRiskCount}</p>
            <span className="text-[10px] text-[var(--text-muted)]">Needs guardian follow-up</span>
          </div>
        </div>
      </div>

      {/* 3. INTERACTIVE DAILY ATTENDANCE TREND CHART (MULTI-DAY MODES) */}
      {dateColumns.length >= 2 && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-500">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h4 className="text-sm font-black text-[var(--text-main)]">
                  Day-by-Day Attendance Trend
                </h4>
                <p className="text-[11px] text-[var(--text-muted)]">
                  Visual comparison of Present, Late &amp; Absent counts across {dateColumns.length} selected dates
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3 text-[10.5px] font-bold">
              <span className="inline-flex items-center gap-1 text-emerald-500">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> Present
              </span>
              <span className="inline-flex items-center gap-1 text-amber-500">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Late
              </span>
              <span className="inline-flex items-center gap-1 text-rose-500">
                <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> Absent
              </span>
            </div>
          </div>

          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={dailyPoints.map((p) => ({
                  name: dateColumns.length > 14 ? p.date.slice(8) : `${p.date.slice(5)} (${p.dayShort})`,
                  Present: p.present,
                  Late: p.late,
                  Absent: p.absent,
                }))}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 14,
                    border: '1px solid rgba(148,163,184,0.3)',
                    background: 'rgba(15,23,42,0.92)',
                    color: '#fff',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="Present" stackId="a" fill="#10b981" radius={[0, 0, 0, 0]} />
                <Bar dataKey="Late" stackId="a" fill="#f59e0b" />
                <Bar dataKey="Absent" stackId="a" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* 4. THREE SWITCHABLE REPRESENTATION VIEWS */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
          <div className="inline-flex p-1 rounded-full bg-black/[0.06] dark:bg-white/[0.05] border border-[var(--border-subtle)] self-start">
            {(
              [
                { id: 'matrix' as const, label: 'Day-by-Day Matrix', icon: Grid3X3 },
                { id: 'summary' as const, label: 'Analytics Summary', icon: ListChecks },
                {
                  id: 'groups' as const,
                  label: effectiveScope === 'student' ? 'Class Breakdown' : 'Dept Breakdown',
                  icon: Layers,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = viewTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setViewTab(t.id)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                    active
                      ? 'bg-[var(--primary)] text-white shadow-sm'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold">
            <span className="px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-500">P = Present</span>
            <span className="px-2 py-0.5 rounded-md bg-rose-500/20 text-rose-500">A = Absent</span>
            <span className="px-2 py-0.5 rounded-md bg-amber-500/20 text-amber-500">L = Late</span>
            <span className="px-2 py-0.5 rounded-md bg-sky-500/20 text-sky-500">E = Excused</span>
            <span className="px-2 py-0.5 rounded-md bg-slate-500/15 text-[var(--text-muted)]">OFF/HOL</span>
          </div>
        </div>

        {/* Notice if 0 dates have been saved yet for this period */}
        {kpis.totalMarked === 0 && (
          <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-600 dark:text-amber-300 flex items-center gap-2.5">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
            <span>
              No roll-call records saved yet for <strong>{periodLabel}</strong>. Go to{' '}
              <strong>Daily Attendance</strong>, mark attendance for a date, and click{' '}
              <strong>Save Attendance</strong> to populate live analytics &amp; Excel reports.
            </span>
          </div>
        )}

        {/* VIEW A: COLOR-CODED DAY-BY-DAY MATRIX */}
        {viewTab === 'matrix' && (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto ios-scroll">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 z-20 bg-[var(--bg-card-solid)]">
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] font-bold">
                  <th className="py-3 px-3 sticky left-0 z-30 bg-[var(--bg-card-solid)] min-w-[200px]">
                    {effectiveScope === 'student' ? 'Student & Roll' : 'Staff Member'}
                  </th>
                  {dateColumns.map((col) => (
                    <th
                      key={col.date}
                      title={col.holidayTitle ? `${col.date} • ${col.holidayTitle}` : `${col.date} (${col.dayShort})`}
                      className={`py-2.5 px-1.5 text-center font-mono min-w-[38px] ${
                        col.kind !== 'working' ? 'opacity-65' : ''
                      }`}
                    >
                      <span className="block text-[10px] font-black text-[var(--text-main)]">
                        {col.shortLabel}
                      </span>
                      <span className="block text-[9px] text-[var(--text-muted)]">{col.dayShort}</span>
                    </th>
                  ))}
                  <th className="py-3 px-2 text-center text-emerald-500">P</th>
                  <th className="py-3 px-2 text-center text-rose-500">A</th>
                  <th className="py-3 px-2 text-center text-amber-500">L</th>
                  <th className="py-3 px-3 text-center">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {computedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={dateColumns.length + 5}
                      className="py-10 text-center text-[var(--text-muted)]"
                    >
                      No records match the selected filters.
                    </td>
                  </tr>
                ) : (
                  computedRows.map((row) => {
                    const rateBadge =
                      row.rate === null
                        ? 'bg-slate-500/15 text-[var(--text-muted)]'
                        : row.rate >= 85
                          ? 'bg-emerald-500/15 text-emerald-500'
                          : row.rate >= 75
                            ? 'bg-amber-500/15 text-amber-500'
                            : 'bg-rose-500/15 text-rose-500';
                    return (
                      <tr key={row.id} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                        <td className="py-2.5 px-3 sticky left-0 z-10 bg-[var(--bg-card-solid)] border-r border-[var(--border-subtle)]/50">
                          <div className="flex items-center gap-2.5">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={row.avatar}
                              alt={row.name}
                              className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="font-bold text-[var(--text-main)] truncate max-w-[140px]">
                                {row.name}
                              </p>
                              <p className="text-[10px] font-mono text-[var(--text-muted)] truncate">
                                {row.code} • {row.groupLabel}
                              </p>
                            </div>
                          </div>
                        </td>
                        {dateColumns.map((col) => {
                          const code = row.cells[col.date] || '—';
                          return (
                            <td key={col.date} className="py-2 px-1 text-center">
                              <span
                                className={`inline-flex items-center justify-center w-7 h-6 rounded-lg border font-mono text-[10px] font-black ${cellStyle(code)}`}
                              >
                                {code}
                              </span>
                            </td>
                          );
                        })}
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-emerald-500">
                          {row.present}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-rose-500">
                          {row.absent}
                        </td>
                        <td className="py-2.5 px-2 text-center font-mono font-bold text-amber-500">
                          {row.late}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`px-2.5 py-0.5 rounded-full font-mono text-[10.5px] font-black ${rateBadge}`}>
                            {row.rate !== null ? `${row.rate}%` : '—'}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW B: ANALYTICS SUMMARY TABLE WITH WHATSAPP FOLLOW-UP */}
        {viewTab === 'summary' && (
          <div className="overflow-x-auto max-h-[520px] overflow-y-auto ios-scroll">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead className="sticky top-0 z-10 bg-[var(--bg-card-solid)]">
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] uppercase text-[10px] font-bold">
                  <th className="py-3 px-3">{effectiveScope === 'student' ? 'Student' : 'Staff Member'}</th>
                  <th className="py-3 px-3">{effectiveScope === 'student' ? 'Class & Roll' : 'Department'}</th>
                  <th className="py-3 px-3 text-center">P / A / L / E</th>
                  <th className="py-3 px-3">Attendance Progress</th>
                  <th className="py-3 px-3 text-center">Status</th>
                  <th className="py-3 px-3 text-right">Follow-Up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {computedRows.map((row) => {
                  const pct = row.rate ?? 0;
                  const barColor =
                    row.rate === null
                      ? 'bg-slate-400'
                      : pct >= 85
                        ? 'bg-emerald-400'
                        : pct >= 75
                          ? 'bg-amber-400'
                          : 'bg-rose-500';
                  const statusPill =
                    row.rate === null
                      ? { label: 'Unmarked', cls: 'bg-slate-500/15 text-[var(--text-muted)]' }
                      : pct >= 90
                        ? { label: 'Excellent', cls: 'bg-emerald-500/15 text-emerald-500' }
                        : pct >= 80
                          ? { label: 'Regular', cls: 'bg-sky-500/15 text-sky-500' }
                          : { label: 'At-Risk (<80%)', cls: 'bg-rose-500/15 text-rose-500' };
                  return (
                    <tr key={row.id} className="hover:bg-black/[0.03] dark:hover:bg-white/[0.03]">
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-3">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={row.avatar} alt={row.name} className="w-8 h-8 rounded-full object-cover" />
                          <div>
                            <p className="font-bold text-[var(--text-main)]">{row.name}</p>
                            <p className="text-[10px] font-mono text-cyan-500">{row.secondaryId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 font-semibold text-[var(--text-main)]">
                        {row.groupLabel} • <span className="font-mono text-[var(--text-muted)]">{row.code}</span>
                      </td>
                      <td className="py-3 px-3 text-center font-mono text-[11px] font-bold">
                        <span className="text-emerald-500">{row.present}</span> /{' '}
                        <span className="text-rose-500">{row.absent}</span> /{' '}
                        <span className="text-amber-500">{row.late}</span> /{' '}
                        <span className="text-sky-500">{row.excused}</span>
                      </td>
                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="flex items-center gap-2.5">
                          <div className="flex-1 h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                            <div className={`h-full rounded-full ${barColor}`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className="font-mono font-black text-[var(--text-main)] w-10 text-right">
                            {row.rate !== null ? `${row.rate}%` : '—'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${statusPill.cls}`}>
                          {statusPill.label}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => handleWhatsAppAlert(row)}
                          className="px-3 py-1.5 rounded-full bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500 hover:text-white text-[10.5px] font-bold inline-flex items-center gap-1 transition-all"
                        >
                          <MessageSquare className="w-3 h-3" />
                          <span>WhatsApp</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* VIEW C: CLASS / DEPARTMENT BREAKDOWN CARDS */}
        {viewTab === 'groups' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {groupStats.map((g) => {
              const barColor =
                g.rate >= 85 ? 'bg-emerald-400' : g.rate >= 75 ? 'bg-amber-400' : 'bg-rose-500';
              return (
                <div
                  key={g.label}
                  className="p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h5 className="text-sm font-black text-[var(--text-main)]">{g.label}</h5>
                      <p className="text-[10.5px] text-[var(--text-muted)]">
                        {g.headcount} {effectiveScope === 'student' ? 'Students' : 'Staff'}
                      </p>
                    </div>
                    <span className="text-lg font-black font-mono text-[var(--primary)]">{g.rate}%</span>
                  </div>

                  <div className="w-full h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div className={`h-full rounded-full ${barColor}`} style={{ width: `${g.rate}%` }} />
                  </div>

                  <div className="flex items-center justify-between text-[10.5px] font-mono font-bold pt-1">
                    <span className="text-emerald-500">P: {g.present}</span>
                    <span className="text-rose-500">A: {g.absent}</span>
                    <span className="text-amber-500">L: {g.late}</span>
                    {g.atRisk > 0 ? (
                      <span className="text-rose-500">{g.atRisk} At-Risk</span>
                    ) : (
                      <span className="text-emerald-500 inline-flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" /> Healthy
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
