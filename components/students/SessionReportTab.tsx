'use client';

import React, { useMemo } from 'react';
import {
  FileSpreadsheet,
  Printer,
  Download,
  Users,
  Droplets,
  GraduationCap,
} from 'lucide-react';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';

export const SessionReportTab: React.FC = () => {
  const { students, schoolSettings, currentSession } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);

  const classBreakdown = useMemo(() => {
    const map = new Map<
      string,
      {
        className: string;
        enrolled: number;
        male: number;
        female: number;
        capacity: number;
        totalFee: number;
        paidFee: number;
      }
    >();

    // Seed from Admin Settings classes
    adminConfig.classes.forEach((cls) => {
      const m = cls.name.match(/\d+/);
      const key = m ? m[0] : cls.name;
      const totalCap = cls.sections.reduce((acc, s) => acc + s.capacity, 0);
      map.set(key, {
        className: `Class ${key}`,
        enrolled: 0,
        male: 0,
        female: 0,
        capacity: totalCap || 40,
        totalFee: 0,
        paidFee: 0,
      });
    });

    students
      .filter((s) => s.status === 'Active')
      .forEach((s) => {
        const key = s.class;
        const entry = map.get(key) || {
          className: `Class ${key}`,
          enrolled: 0,
          male: 0,
          female: 0,
          capacity: 40,
          totalFee: 0,
          paidFee: 0,
        };
        entry.enrolled += 1;
        if (s.gender === 'Male') entry.male += 1;
        if (s.gender === 'Female') entry.female += 1;
        entry.totalFee += s.fees.totalFee;
        entry.paidFee += s.fees.paidAmount;
        map.set(key, entry);
      });

    return Array.from(map.values()).sort(
      (a, b) =>
        parseInt(a.className.replace(/\D/g, '') || '0', 10) -
        parseInt(b.className.replace(/\D/g, '') || '0', 10)
    );
  }, [adminConfig.classes, students]);

  const bloodDistribution = useMemo(() => {
    const counts: Record<string, number> = {};
    students.forEach((s) => {
      const bg = s.bloodGroup || 'Unknown';
      counts[bg] = (counts[bg] || 0) + 1;
    });
    return Object.entries(counts).sort((a, b) => b[1] - a[1]);
  }, [students]);

  const totals = useMemo(() => {
    const active = students.filter((s) => s.status === 'Active');
    const male = active.filter((s) => s.gender === 'Male').length;
    const female = active.filter((s) => s.gender === 'Female').length;
    const totalCapacity = classBreakdown.reduce((sum, c) => sum + c.capacity, 0);
    return {
      activeCount: active.length,
      male,
      female,
      totalCapacity,
      occupancyPct: totalCapacity > 0 ? Math.round((active.length / totalCapacity) * 100) : 0,
    };
  }, [students, classBreakdown]);

  const handleExportCsv = () => {
    const headers = ['Class', 'Enrolled', 'Boys', 'Girls', 'Seat Capacity', 'Occupancy %', 'Total Billed', 'Collected'];
    const rows = classBreakdown.map((c) => [
      c.className,
      c.enrolled,
      c.male,
      c.female,
      c.capacity,
      `${c.capacity > 0 ? Math.round((c.enrolled / c.capacity) * 100) : 0}%`,
      c.totalFee,
      c.paidFee,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `session-enrollment-report-${currentSession}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrintPdf = () => {
    const win = window.open('', '_blank', 'width=960,height=960');
    if (!win) {
      alert('Please allow pop-ups in your browser to preview and save the Session Report PDF.');
      return;
    }

    const logoHtml =
      adminConfig.printBranding.showLogoOnDocs && schoolSettings.schoolLogoUrl
        ? `<img src="${schoolSettings.schoolLogoUrl}" alt="Logo" style="width:48px;height:48px;border-radius:50%;object-fit:cover;border:2px solid rgba(255,255,255,0.45);background:#fff;" />`
        : `<div style="width:48px;height:48px;border-radius:50%;background:rgba(255,255,255,0.18);border:2px solid rgba(255,255,255,0.45);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:18px;color:#fff;">${schoolSettings.schoolName.charAt(0)}</div>`;

    const sigHtml =
      adminConfig.printBranding.autoIncludeSignature && adminConfig.printBranding.signatureUrl
        ? `<img src="${adminConfig.printBranding.signatureUrl}" alt="Signature" style="height:32px;object-fit:contain;margin:0 auto 2px;display:block;" />`
        : `<div style="height:26px;"></div>`;

    const rowsHtml = classBreakdown
      .map((c, i) => {
        const occ = c.capacity > 0 ? Math.round((c.enrolled / c.capacity) * 100) : 0;
        const feePct = c.totalFee > 0 ? Math.round((c.paidFee / c.totalFee) * 100) : 100;
        return `
          <tr style="background:${i % 2 === 0 ? '#ffffff' : '#f8fafc'};">
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-weight:800;color:#0f172a;">${c.className}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:800;color:#0284c7;">${c.enrolled} / ${c.capacity}</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;">${c.male} Boys • ${c.female} Girls</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;font-family:monospace;font-weight:700;color:#0f766e;">${occ}%</td>
            <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-family:monospace;font-weight:800;color:#047857;">৳${c.paidFee.toLocaleString()} (${feePct}%)</td>
          </tr>`;
      })
      .join('');

    win.document.write(`
      <!doctype html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Session Enrollment Report — ${currentSession}</title>
          <style>
            @page { size: A4; margin: 10mm; }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            body {
              margin: 0;
              padding: 12px;
              font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
              background: #ffffff;
              color: #0f172a;
            }
          </style>
        </head>
        <body>
          <div style="border:1.5px solid #cbd5e1;border-radius:16px;overflow:hidden;">
            <div style="background:linear-gradient(135deg,#0f172a 0%,#0f766e 55%,#0284c7 100%);color:#ffffff;padding:18px 22px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
              <div style="display:flex;align-items:center;gap:12px;">
                ${logoHtml}
                <div>
                  <div style="font-size:18px;font-weight:900;">${schoolSettings.schoolName}</div>
                  <div style="font-size:10.5px;color:#e0f2fe;">EIIN: ${schoolSettings.eiin || '134521'} • ${schoolSettings.board || 'Dhaka Board'} • Session ${currentSession}</div>
                </div>
              </div>
              <div style="text-align:right;">
                <span style="display:inline-block;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.18);border:1px solid rgba(255,255,255,0.35);font-size:9px;font-weight:800;letter-spacing:0.8px;text-transform:uppercase;">SESSION ENROLLMENT REPORT</span>
                <div style="font-size:10.5px;color:#bae6fd;margin-top:4px;">Generated: ${new Date().toLocaleDateString('en-GB')}</div>
              </div>
            </div>

            <div style="padding:18px 22px;">
              <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:16px;font-size:11px;">
                <div style="padding:10px;border-radius:12px;background:#f0fdfa;border:1px solid #99f6e4;">
                  <div style="font-size:8.5px;text-transform:uppercase;color:#0f766e;font-weight:800;">Active Enrolled</div>
                  <div style="font-size:17px;font-weight:900;color:#0f766e;">${totals.activeCount}</div>
                </div>
                <div style="padding:10px;border-radius:12px;background:#eff6ff;border:1px solid #bfdbfe;">
                  <div style="font-size:8.5px;text-transform:uppercase;color:#1d4ed8;font-weight:800;">Seat Capacity</div>
                  <div style="font-size:17px;font-weight:900;color:#1d4ed8;">${totals.totalCapacity} (${totals.occupancyPct}%)</div>
                </div>
                <div style="padding:10px;border-radius:12px;background:#ecfdf5;border:1px solid #a7f3d0;">
                  <div style="font-size:8.5px;text-transform:uppercase;color:#047857;font-weight:800;">Boys / Girls</div>
                  <div style="font-size:15px;font-weight:900;color:#047857;">${totals.male} / ${totals.female}</div>
                </div>
                <div style="padding:10px;border-radius:12px;background:#fef3c7;border:1px solid #fde68a;">
                  <div style="font-size:8.5px;text-transform:uppercase;color:#92400e;font-weight:800;">Total Records</div>
                  <div style="font-size:17px;font-weight:900;color:#b45309;">${students.length}</div>
                </div>
              </div>

              <table style="width:100%;border-collapse:collapse;font-size:11px;border:1px solid #e2e8f0;">
                <thead>
                  <tr style="background:#f0fdfa;color:#0f766e;text-transform:uppercase;font-size:9px;letter-spacing:0.5px;">
                    <th style="padding:8px 10px;text-align:left;">Class</th>
                    <th style="padding:8px 10px;text-align:left;">Enrolled / Capacity</th>
                    <th style="padding:8px 10px;text-align:left;">Gender Mix</th>
                    <th style="padding:8px 10px;text-align:left;">Occupancy</th>
                    <th style="padding:8px 10px;text-align:right;">Fee Collected</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml}</tbody>
              </table>

              <div style="margin-top:28px;display:flex;justify-content:space-between;align-items:flex-end;font-size:10px;">
                <div style="text-align:center;min-width:140px;">
                  <div style="height:28px;"></div>
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;">Academic Coordinator</div>
                </div>
                <div style="text-align:center;min-width:160px;">
                  ${sigHtml}
                  <div style="border-top:1.5px solid #475569;padding-top:4px;font-weight:800;">${adminConfig.printBranding.principalName}</div>
                  <div style="color:#64748b;font-size:8.5px;">${adminConfig.printBranding.principalTitle}</div>
                </div>
              </div>
            </div>
          </div>
          <script>
            window.onload = function() {
              setTimeout(function() { window.print(); }, 250);
            };
          </script>
        </body>
      </html>
    `);
    win.document.close();
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Bar */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-black text-sm sm:text-base text-[var(--text-main)]">
              Session {currentSession} Enrollment &amp; Demographics Report
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Synced with Admin Settings seat capacity, gender ratio &amp; class fee compliance
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white transition-all"
          >
            <Download className="w-3.5 h-3.5" />
            <span>CSV</span>
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Session Report PDF</span>
          </button>
        </div>
      </div>

      {/* Main Analytics Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Class-wise Seat Capacity */}
        <div className="lg:col-span-8 glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-black text-sm text-[var(--text-main)] flex items-center gap-2">
              <GraduationCap className="w-4 h-4 text-emerald-400" />
              <span>Class-Wise Enrollment vs Seat Capacity</span>
            </h4>
            <span className="text-[11px] font-mono font-bold text-emerald-400">
              {totals.activeCount} / {totals.totalCapacity} seats ({totals.occupancyPct}%)
            </span>
          </div>

          <div className="space-y-3.5">
            {classBreakdown.map((cls) => {
              const occ = cls.capacity > 0 ? Math.min(100, Math.round((cls.enrolled / cls.capacity) * 100)) : 0;
              const feePct = cls.totalFee > 0 ? Math.round((cls.paidFee / cls.totalFee) * 100) : 100;
              return (
                <div
                  key={cls.className}
                  className="p-3.5 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] space-y-2 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-black text-[var(--text-main)]">{cls.className}</span>
                    <div className="flex items-center gap-3 text-[11px]">
                      <span className="text-[var(--text-muted)]">
                        {cls.male} Boys • {cls.female} Girls
                      </span>
                      <span className="font-mono font-bold text-sky-400">
                        {cls.enrolled}/{cls.capacity} ({occ}%)
                      </span>
                      <span className="font-mono font-bold text-emerald-400">
                        Fee {feePct}%
                      </span>
                    </div>
                  </div>
                  <div className="h-2 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-400"
                      style={{ width: `${occ}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Demographics & Blood Group Bank */}
        <div className="lg:col-span-4 space-y-6">
          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <h4 className="font-black text-sm text-[var(--text-main)] flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-400" />
              <span>Gender Distribution</span>
            </h4>
            <div className="grid grid-cols-2 gap-3 text-center">
              <div className="p-4 rounded-2xl bg-sky-500/[0.06] border border-sky-500/25">
                <span className="text-[10px] uppercase font-bold text-sky-400 block">Boys</span>
                <span className="text-2xl font-black font-mono text-sky-400">{totals.male}</span>
              </div>
              <div className="p-4 rounded-2xl bg-rose-500/[0.06] border border-rose-500/25">
                <span className="text-[10px] uppercase font-bold text-rose-400 block">Girls</span>
                <span className="text-2xl font-black font-mono text-rose-400">{totals.female}</span>
              </div>
            </div>
          </div>

          <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
            <h4 className="font-black text-sm text-[var(--text-main)] flex items-center gap-2">
              <Droplets className="w-4 h-4 text-rose-400" />
              <span>Campus Blood Group Directory</span>
            </h4>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              {bloodDistribution.map(([bg, count]) => (
                <div
                  key={bg}
                  className="px-3.5 py-2.5 rounded-2xl bg-rose-500/[0.05] border border-rose-400/20 flex items-center justify-between"
                >
                  <span className="font-black text-rose-400">{bg}</span>
                  <span className="font-mono font-bold text-[var(--text-main)]">{count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
