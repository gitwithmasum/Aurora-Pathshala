'use client';

import React, { useState } from 'react';
import { Briefcase, CreditCard, Plus, Printer, CheckCircle2, Phone, Mail } from 'lucide-react';
import { sampleStaffList } from '@/lib/data/initial-data';
import { StaffMember } from '@/types';
import { useAcademic } from '@/lib/academic-context';

export const StaffManagementView: React.FC = () => {
  const { schoolSettings } = useAcademic();
  const [staffMembers, setStaffMembers] = useState<StaffMember[]>(sampleStaffList);
  const [selectedStaff, setSelectedStaff] = useState<StaffMember | null>(null);
  const [activeTab, setActiveTab] = useState<'directory' | 'payroll'>('directory');

  const handleGeneratePayroll = () => {
    alert('Monthly payroll generated for 86 active staff members. Bank direct credit file exported.');
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-[var(--text-main)] flex items-center gap-2">
            <Briefcase className="w-5 h-5 text-[var(--primary)]" />
            <span>Staff & Payroll Management</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Employee Directory, Configurable Salary Structures & Monthly Payroll Disbursement
          </p>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setActiveTab('directory')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'directory'
                ? 'bg-[var(--primary)] text-white shadow'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Staff Directory
          </button>
          <button
            onClick={() => setActiveTab('payroll')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'payroll'
                ? 'bg-[var(--primary)] text-white shadow'
                : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
            }`}
          >
            Monthly Payroll
          </button>
        </div>
      </div>

      {/* Directory Tab */}
      {activeTab === 'directory' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {staffMembers.map((st) => (
              <div
                key={st.id}
                className="p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-[var(--border-subtle)] space-y-3 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center space-x-3 mb-2">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={st.avatarUrl} alt={st.name} className="w-12 h-12 rounded-xl object-cover ring-2 ring-emerald-500/20" />
                    <div>
                      <h4 className="font-bold text-sm text-[var(--text-main)]">{st.name}</h4>
                      <p className="text-[10px] text-[var(--primary)] font-mono font-bold">{st.employeeId}</p>
                      <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600">
                        {st.status}
                      </span>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] font-medium">{st.designation}</p>
                  <p className="text-[10px] text-[var(--text-muted)]">{st.department} • Joined: {st.joiningDate}</p>
                </div>

                <div className="pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs">
                  <div className="font-mono text-[11px]">
                    <span className="text-[var(--text-muted)] block text-[9px]">Net Salary</span>
                    <strong className="text-emerald-600 dark:text-emerald-400">৳{st.netSalary.toLocaleString()}</strong>
                  </div>
                  <button
                    onClick={() => setSelectedStaff(st)}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-black/5 dark:bg-white/5 hover:bg-black/10 text-[var(--text-main)]"
                  >
                    View Payslip
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payroll Tab */}
      {activeTab === 'payroll' && (
        <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4 text-xs">
          <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
            <div>
              <h3 className="font-bold text-sm text-[var(--text-main)]">Monthly Institutional Payroll Processing</h3>
              <p className="text-[10px] text-[var(--text-muted)]">Configurable Base Salary + House Rent + Medical Allowance - Provident Fund</p>
            </div>
            <button
              onClick={handleGeneratePayroll}
              className="px-4 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-md"
            >
              Run Monthly Payroll Disbursement
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-bold uppercase text-[10px]">
                  <th className="py-2.5 px-3">Emp ID</th>
                  <th className="py-2.5 px-3">Staff Name</th>
                  <th className="py-2.5 px-3">Basic (৳)</th>
                  <th className="py-2.5 px-3">Allowances (৳)</th>
                  <th className="py-2.5 px-3">Deductions (৳)</th>
                  <th className="py-2.5 px-3 font-bold text-emerald-600">Net Salary (৳)</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)]">
                {staffMembers.map((st) => (
                  <tr key={st.id} className="hover:bg-black/5 dark:hover:bg-white/5">
                    <td className="py-2.5 px-3 font-mono font-bold text-[var(--primary)]">{st.employeeId}</td>
                    <td className="py-2.5 px-3 font-bold text-[var(--text-main)]">{st.name}</td>
                    <td className="py-2.5 px-3">৳{st.basicSalary.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-emerald-600">+৳{st.allowances.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-rose-500">-৳{st.deductions.toLocaleString()}</td>
                    <td className="py-2.5 px-3 font-black text-emerald-600 dark:text-emerald-400">৳{st.netSalary.toLocaleString()}</td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => setSelectedStaff(st)}
                        className="text-[var(--primary)] font-bold hover:underline"
                      >
                        Payslip
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Payslip Modal */}
      {selectedStaff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="glass-panel w-full max-w-md rounded-3xl p-6 shadow-2xl border border-[var(--border-subtle)] text-xs">
            <div className="text-center pb-3 border-b border-[var(--border-subtle)] mb-4">
              <h3 className="font-extrabold text-sm uppercase text-teal-800">{schoolSettings.schoolName}</h3>
              <p className="text-[10px] text-slate-500">STAFF SALARY PAYSLIP • MAY 2027</p>
            </div>

            <div className="space-y-2 mb-4 bg-black/5 dark:bg-white/5 p-3 rounded-2xl">
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">Employee:</span> <strong className="text-[var(--text-main)]">{selectedStaff.name}</strong></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">ID:</span> <strong className="font-mono text-[var(--primary)]">{selectedStaff.employeeId}</strong></div>
              <div className="flex justify-between"><span className="text-[var(--text-muted)]">Designation:</span> <span>{selectedStaff.designation}</span></div>
            </div>

            <table className="w-full text-left mb-4 border">
              <thead className="bg-black/5 dark:bg-white/5 font-bold">
                <tr><th className="p-2 border">Earnings & Deductions</th><th className="p-2 border text-right">Amount (৳)</th></tr>
              </thead>
              <tbody>
                <tr><td className="p-2 border">Basic Salary</td><td className="p-2 border text-right">৳{selectedStaff.basicSalary.toLocaleString()}</td></tr>
                <tr><td className="p-2 border text-emerald-600">House Rent & Medical Allowances</td><td className="p-2 border text-right text-emerald-600">+৳{selectedStaff.allowances.toLocaleString()}</td></tr>
                <tr><td className="p-2 border text-rose-500">Provident Fund & Tax Deductions</td><td className="p-2 border text-right text-rose-500">-৳{selectedStaff.deductions.toLocaleString()}</td></tr>
                <tr className="bg-emerald-500/10 font-black"><td className="p-2 border text-emerald-600">Net Payable</td><td className="p-2 border text-right text-emerald-600">৳{selectedStaff.netSalary.toLocaleString()}</td></tr>
              </tbody>
            </table>

            <div className="flex justify-end space-x-2 pt-2">
              <button onClick={() => setSelectedStaff(null)} className="px-3 py-1.5 rounded-xl border border-[var(--border-subtle)]">Close</button>
              <button onClick={() => window.print()} className="px-4 py-1.5 rounded-xl bg-[var(--primary)] text-white font-bold flex items-center space-x-1">
                <Printer className="w-3.5 h-3.5" /><span>Print Payslip</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
