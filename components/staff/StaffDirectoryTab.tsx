'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Phone,
  Mail,
  MessageSquare,
  IdCard,
  Receipt,
  Edit3,
  Trash2,
  MapPin,
  GraduationCap,
  Calendar,
  CreditCard,
  Shield,
  Droplets,
  Plus,
  Minus,
  BookOpen,
} from 'lucide-react';
import { StaffMember, StaffLeaveBalance } from '@/types';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { getRoleBadgeLabel } from '@/lib/rbac';

interface StaffDirectoryTabProps {
  staffMembers: StaffMember[];
  canManageStaffRecords?: boolean;
  onAddStaff?: () => void;
  onEditStaff: (staff: StaffMember) => void;
  onDeleteStaff: (staff: StaffMember) => void;
  onUpdateLeave: (staffId: string, nextLeaves: StaffLeaveBalance) => void;
  onOpenIdCard: (staff: StaffMember) => void;
  onOpenPayslip: (staff: StaffMember) => void;
}

function getStatusBadge(status: StaffMember['status']): string {
  switch (status) {
    case 'Active':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
    case 'On Leave':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    default:
      return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
  }
}

function getPayoutAccent(method?: string): string {
  if (method === 'bKash') return 'text-pink-400';
  if (method === 'Nagad') return 'text-orange-400';
  if (method === 'Bank') return 'text-sky-400';
  return 'text-emerald-400';
}

export const StaffDirectoryTab: React.FC<StaffDirectoryTabProps> = ({
  staffMembers,
  canManageStaffRecords = true,
  onAddStaff,
  onEditStaff,
  onDeleteStaff,
  onUpdateLeave,
  onOpenIdCard,
  onOpenPayslip,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'All' | StaffMember['status']>('All');
  const [selectedId, setSelectedId] = useState<string | null>(staffMembers[0]?.id || null);

  const departments = useMemo(
    () => ['All', ...Array.from(new Set(staffMembers.map((s) => s.department)))],
    [staffMembers]
  );

  const filteredStaff = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return staffMembers.filter((st) => {
      const deptMatch = departmentFilter === 'All' || st.department === departmentFilter;
      const statusMatch = statusFilter === 'All' || st.status === statusFilter;
      const textMatch =
        !q ||
        st.name.toLowerCase().includes(q) ||
        st.employeeId.toLowerCase().includes(q) ||
        st.designation.toLowerCase().includes(q) ||
        st.department.toLowerCase().includes(q) ||
        st.phone.includes(q);
      return deptMatch && statusMatch && textMatch;
    });
  }, [staffMembers, departmentFilter, statusFilter, searchQuery]);

  useEffect(() => {
    if (filteredStaff.length === 0) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !filteredStaff.some((s) => s.id === selectedId)) {
      setSelectedId(filteredStaff[0].id);
    }
  }, [filteredStaff, selectedId]);

  const selectedStaff = useMemo(
    () => filteredStaff.find((s) => s.id === selectedId) || filteredStaff[0] || null,
    [filteredStaff, selectedId]
  );

  const adjustLeave = (
    staff: StaffMember,
    field: 'casualUsed' | 'sickUsed' | 'annualUsed',
    maxField: 'casualTotal' | 'sickTotal' | 'annualTotal',
    delta: number
  ) => {
    const current: StaffLeaveBalance = staff.leaves || {
      casualTotal: 10,
      casualUsed: 0,
      sickTotal: 14,
      sickUsed: 0,
      annualTotal: 15,
      annualUsed: 0,
    };
    const nextVal = Math.max(0, Math.min(current[maxField], current[field] + delta));
    if (nextVal === current[field]) return;
    onUpdateLeave(staff.id, { ...current, [field]: nextVal });
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* AIRY FILTER & SEARCH STRIP */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-2 overflow-x-auto ios-scroll pb-1">
          {departments.map((dept) => {
            const active = departmentFilter === dept;
            return (
              <button
                key={dept}
                type="button"
                onClick={() => setDepartmentFilter(dept)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap border transition-all ${
                  active
                    ? 'bg-[var(--primary)] text-white border-[var(--primary)] shadow-sm'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]'
                }`}
              >
                {dept}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, ID, phone..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
            />
          </div>

          <GlassSelect
            value={statusFilter}
            onChange={(val) => setStatusFilter(val as 'All' | StaffMember['status'])}
            options={[
              { value: 'All', label: 'All Status' },
              { value: 'Active', label: 'Active' },
              { value: 'On Leave', label: 'On Leave' },
              { value: 'Resigned', label: 'Resigned' },
            ]}
            className="px-3.5 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold min-w-[125px]"
            ariaLabel="Filter by staff status"
          />
        </div>
      </div>

      {/* SPACIOUS MASTER-DETAIL STAFF WORKSPACE */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT (5 cols): STAFF ROSTER LIST */}
        <div className="xl:col-span-5 space-y-3.5 max-h-[680px] overflow-y-auto ios-scroll pr-1.5">
          {filteredStaff.length === 0 ? (
            <div className="glass-panel rounded-3xl p-10 text-center space-y-3">
              <p className="text-xs font-bold text-[var(--text-muted)]">
                {staffMembers.length === 0
                  ? 'No staff or teachers in directory yet.'
                  : 'No staff members match your filter.'}
              </p>
              {staffMembers.length === 0 && canManageStaffRecords && onAddStaff && (
                <button
                  type="button"
                  onClick={onAddStaff}
                  className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Teacher / Staff</span>
                </button>
              )}
            </div>
          ) : (
            filteredStaff.map((st) => {
              const isSelected = selectedStaff?.id === st.id;
              return (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setSelectedId(st.id)}
                  className={`w-full text-left glass-panel rounded-3xl p-4 sm:p-5 transition-all flex items-center justify-between gap-4 ${
                    isSelected
                      ? 'ring-2 ring-[var(--primary)] border-[var(--primary)] shadow-lg'
                      : 'hover:border-[var(--primary)]/50'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={st.avatarUrl}
                      alt={st.name}
                      className="w-12 h-12 rounded-full object-cover ring-2 ring-emerald-400/35 flex-shrink-0 shadow-sm"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <h4 className="text-sm font-black text-[var(--text-main)] truncate">
                          {st.name}
                        </h4>
                        <span className="text-[10px] font-mono font-bold text-cyan-400 flex-shrink-0">
                          {st.employeeId}
                        </span>
                      </div>
                      <p className="text-[11px] text-[var(--text-muted)] truncate mt-0.5">
                        {st.designation}
                      </p>
                      <div className="flex items-center gap-1.5 flex-wrap mt-1.5">
                        <span
                          className={`text-[9.5px] font-bold px-2 py-0.5 rounded-full border ${getStatusBadge(
                            st.status
                          )}`}
                        >
                          {st.status}
                        </span>
                        {st.staffRole && (
                          <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-400 border border-violet-400/30 truncate max-w-[130px]">
                            {st.staffRole}
                          </span>
                        )}
                        <span className="text-[10px] text-[var(--text-muted)] truncate">
                          {st.department}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right flex-shrink-0">
                    <span className="text-[9.5px] text-[var(--text-muted)] block">Net / mo</span>
                    <span className="text-xs font-black font-mono text-emerald-400">
                      ৳{st.netSalary.toLocaleString()}
                    </span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* RIGHT (7 cols): FULL STAFF DETAILS PROFILE PANE */}
        <div className="xl:col-span-7">
          {selectedStaff ? (
            <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-6">
              {/* Top Profile Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-4 min-w-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedStaff.avatarUrl}
                    alt={selectedStaff.name}
                    className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-emerald-400/40 shadow-lg flex-shrink-0"
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-lg sm:text-xl font-black text-[var(--text-main)] truncate">
                        {selectedStaff.name}
                      </h3>
                      <span
                        className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${getStatusBadge(
                          selectedStaff.status
                        )}`}
                      >
                        {selectedStaff.status}
                      </span>
                      {selectedStaff.staffRole && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violet-500/15 text-violet-400 border border-violet-400/35">
                          {selectedStaff.staffRole}
                        </span>
                      )}
                      {selectedStaff.portalRole && (
                        <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-400/35">
                          Portal: {getRoleBadgeLabel(selectedStaff.portalRole)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-semibold text-cyan-400">{selectedStaff.designation}</p>
                    <div className="flex items-center gap-2 flex-wrap pt-0.5 text-[10.5px] text-[var(--text-muted)]">
                      <span className="font-mono font-bold text-[var(--text-main)]">
                        {selectedStaff.employeeId}
                      </span>
                      <span>•</span>
                      <span>{selectedStaff.department}</span>
                      {selectedStaff.medium && (
                        <>
                          <span>•</span>
                          <span className="text-emerald-400 font-semibold">{selectedStaff.medium}</span>
                        </>
                      )}
                      {selectedStaff.shift && (
                        <>
                          <span>•</span>
                          <span className="text-amber-400 font-semibold">{selectedStaff.shift} Shift</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                {/* Edit & Delete Circular Buttons (Strictly Admin/Principal only) */}
                {canManageStaffRecords && (
                  <div className="flex items-center gap-2 self-start sm:self-center flex-shrink-0">
                    <button
                      type="button"
                      onClick={() => onEditStaff(selectedStaff)}
                      className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-sky-400 hover:border-sky-400/50 flex items-center justify-center transition-all"
                      title="Edit staff details"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteStaff(selectedStaff)}
                      className="w-9 h-9 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-rose-400 hover:border-rose-400/50 flex items-center justify-center transition-all"
                      title="Delete staff & revoke portal access"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Quick Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <a
                  href={`tel:${selectedStaff.phone}`}
                  className="px-3.5 py-2 rounded-full bg-sky-500/15 border border-sky-500/30 text-sky-400 hover:bg-sky-500 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
                <a
                  href={`https://wa.me/88${selectedStaff.phone.replace(/\D/g, '')}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp</span>
                </a>
                <button
                  type="button"
                  onClick={() => onOpenIdCard(selectedStaff)}
                  className="px-4 py-2 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-400 hover:bg-violet-500 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-all"
                >
                  <IdCard className="w-3.5 h-3.5" />
                  <span>Staff ID Card</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenPayslip(selectedStaff)}
                  className="px-4 py-2 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md transition-all"
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span>Official Payslip</span>
                </button>
              </div>

              {/* PERSONAL & INSTITUTIONAL DETAILS GRID */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <Phone className="w-4 h-4 text-sky-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Phone / Contact</span>
                    <strong className="font-mono text-[var(--text-main)]">{selectedStaff.phone}</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <Mail className="w-4 h-4 text-cyan-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Official Email</span>
                    <strong className="text-[var(--text-main)] truncate block">{selectedStaff.email}</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <GraduationCap className="w-4 h-4 text-violet-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Qualification</span>
                    <strong className="text-[var(--text-main)]">
                      {selectedStaff.qualification || 'Graduate / B.Ed'}
                    </strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <Calendar className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Joining Date</span>
                    <strong className="font-mono text-[var(--text-main)]">{selectedStaff.joiningDate}</strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <Shield className="w-4 h-4 text-amber-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">National ID (NID)</span>
                    <strong className="font-mono text-[var(--text-main)]">
                      {selectedStaff.nidNo || 'Not provided'}
                    </strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <Droplets className="w-4 h-4 text-rose-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Blood Group</span>
                    <strong className="text-rose-400 font-black">
                      {selectedStaff.bloodGroup || 'O+'}
                    </strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <CreditCard className={`w-4 h-4 mt-0.5 flex-shrink-0 ${getPayoutAccent(selectedStaff.paymentMethod)}`} />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">
                      Salary Payout ({selectedStaff.paymentMethod || 'Bank'})
                    </span>
                    <strong className="font-mono text-[var(--text-main)] truncate block">
                      {selectedStaff.accountNumber || 'School Counter'}
                    </strong>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-teal-400 mt-0.5 flex-shrink-0" />
                  <div className="min-w-0">
                    <span className="text-[10px] text-[var(--text-muted)] block">Address</span>
                    <strong className="text-[var(--text-main)]">
                      {selectedStaff.address || 'Dhaka, Bangladesh'}
                    </strong>
                  </div>
                </div>
              </div>

              {/* INTERACTIVE LEAVE BALANCE TRACKER */}
              <div className="space-y-3 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-extrabold text-[var(--text-main)] flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-amber-400" />
                    <span>Annual Leave Balance Tracker</span>
                  </h4>
                  <span className="text-[10.5px] text-[var(--text-muted)]">Click − / + to log leave days</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {[
                    {
                      label: 'Casual Leave',
                      usedKey: 'casualUsed' as const,
                      totalKey: 'casualTotal' as const,
                      barColor: 'bg-sky-400',
                      textColor: 'text-sky-400',
                    },
                    {
                      label: 'Sick Leave',
                      usedKey: 'sickUsed' as const,
                      totalKey: 'sickTotal' as const,
                      barColor: 'bg-amber-400',
                      textColor: 'text-amber-400',
                    },
                    {
                      label: 'Annual Leave',
                      usedKey: 'annualUsed' as const,
                      totalKey: 'annualTotal' as const,
                      barColor: 'bg-emerald-400',
                      textColor: 'text-emerald-400',
                    },
                  ].map((lv) => {
                    const leaves = selectedStaff.leaves || {
                      casualTotal: 10,
                      casualUsed: 0,
                      sickTotal: 14,
                      sickUsed: 0,
                      annualTotal: 15,
                      annualUsed: 0,
                    };
                    const used = leaves[lv.usedKey];
                    const total = leaves[lv.totalKey];
                    const pct = Math.min(100, Math.round((used / Math.max(1, total)) * 100));
                    return (
                      <div
                        key={lv.label}
                        className="p-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-[var(--text-main)]">{lv.label}</span>
                          <span className={`font-mono font-bold ${lv.textColor}`}>
                            {used}/{total}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-black/10 dark:bg-white/10 overflow-hidden">
                          <div className={`h-full rounded-full ${lv.barColor} transition-all`} style={{ width: `${pct}%` }} />
                        </div>
                        <div className="flex items-center justify-between pt-0.5">
                          <span className="text-[10px] text-[var(--text-muted)]">
                            {total - used} left
                          </span>
                          {canManageStaffRecords && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => adjustLeave(selectedStaff, lv.usedKey, lv.totalKey, -1)}
                                className="w-5 h-5 rounded-full bg-rose-500/15 text-rose-400 hover:bg-rose-500 hover:text-white flex items-center justify-center transition-colors"
                                title="Decrease used days"
                              >
                                <Minus className="w-2.5 h-2.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => adjustLeave(selectedStaff, lv.usedKey, lv.totalKey, 1)}
                                className="w-5 h-5 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white flex items-center justify-center transition-colors"
                                title="Log 1 leave day"
                              >
                                <Plus className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* SALARY STRUCTURE MINI CARDS */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[var(--border-subtle)]">
                <div className="p-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                  <span className="text-[10px] text-[var(--text-muted)] block">Basic Salary</span>
                  <strong className="text-sm font-mono font-black text-[var(--text-main)]">
                    ৳{selectedStaff.basicSalary.toLocaleString()}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/5">
                  <span className="text-[10px] text-emerald-400 block">Allowances</span>
                  <strong className="text-sm font-mono font-black text-emerald-400">
                    +৳{selectedStaff.allowances.toLocaleString()}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl border border-rose-500/25 bg-rose-500/5">
                  <span className="text-[10px] text-rose-400 block">PF / Deductions</span>
                  <strong className="text-sm font-mono font-black text-rose-400">
                    -৳{selectedStaff.deductions.toLocaleString()}
                  </strong>
                </div>
                <div className="p-3 rounded-2xl border border-cyan-500/30 bg-cyan-500/10">
                  <span className="text-[10px] text-cyan-400 block">Net Monthly</span>
                  <strong className="text-sm font-mono font-black text-cyan-400">
                    ৳{selectedStaff.netSalary.toLocaleString()}
                  </strong>
                </div>
              </div>
            </div>
          ) : (
            <div className="glass-panel rounded-3xl p-14 text-center text-xs text-[var(--text-muted)]">
              Select a staff member from the left to view full details.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
