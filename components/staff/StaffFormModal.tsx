'use client';

import React, { useEffect, useRef, useState } from 'react';
import { X, Upload, UserPlus, Sparkles } from 'lucide-react';
import { StaffMember } from '@/types';
import { compressImageFile, loadAdminConfig } from '@/components/settings/admin-store';
import { STAFF_DEPARTMENTS, PayrollMode } from './staff-store';

interface StaffFormModalProps {
  isOpen: boolean;
  editingStaff: StaffMember | null;
  suggestedEmpId: string;
  onClose: () => void;
  onSave: (staff: StaffMember) => void;
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=256&q=80';

export const StaffFormModal: React.FC<StaffFormModalProps> = ({
  isOpen,
  editingStaff,
  suggestedEmpId,
  onClose,
  onSave,
}) => {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [mediumOptions, setMediumOptions] = useState<string[]>([
    'Bangla Medium',
    'English Version',
    'English Medium',
  ]);

  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState(suggestedEmpId);
  const [designation, setDesignation] = useState('');
  const [department, setDepartment] = useState('Science & Math');
  const [medium, setMedium] = useState('Bangla Medium');
  const [shift, setShift] = useState<'Morning' | 'Day'>('Morning');
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<'Active' | 'On Leave' | 'Resigned'>('Active');

  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [qualification, setQualification] = useState('');
  const [nidNo, setNidNo] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');
  const [address, setAddress] = useState('');

  const [paymentMethod, setPaymentMethod] = useState<PayrollMode>('Bank');
  const [accountNumber, setAccountNumber] = useState('');
  const [basicSalary, setBasicSalary] = useState('35000');
  const [allowances, setAllowances] = useState('5000');
  const [deductions, setDeductions] = useState('1500');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const cfg = loadAdminConfig();
    if (cfg.mediums.length > 0) {
      setMediumOptions(cfg.mediums);
    }

    if (editingStaff) {
      setName(editingStaff.name);
      setEmployeeId(editingStaff.employeeId);
      setDesignation(editingStaff.designation);
      setDepartment(editingStaff.department);
      setMedium(editingStaff.medium || cfg.mediums[0] || 'Bangla Medium');
      setShift(editingStaff.shift || 'Morning');
      setJoiningDate(editingStaff.joiningDate);
      setStatus(editingStaff.status);
      setPhone(editingStaff.phone);
      setEmail(editingStaff.email);
      setQualification(editingStaff.qualification || '');
      setNidNo(editingStaff.nidNo || '');
      setBloodGroup(editingStaff.bloodGroup || 'O+');
      setAddress(editingStaff.address || '');
      setPaymentMethod(editingStaff.paymentMethod || 'Bank');
      setAccountNumber(editingStaff.accountNumber || '');
      setBasicSalary(String(editingStaff.basicSalary));
      setAllowances(String(editingStaff.allowances));
      setDeductions(String(editingStaff.deductions));
      setAvatarUrl(editingStaff.avatarUrl || '');
    } else {
      setName('');
      setEmployeeId(suggestedEmpId);
      setDesignation('');
      setDepartment('Science & Math');
      setMedium(cfg.mediums[0] || 'Bangla Medium');
      setShift('Morning');
      setJoiningDate(new Date().toISOString().slice(0, 10));
      setStatus('Active');
      setPhone('');
      setEmail('');
      setQualification('');
      setNidNo('');
      setBloodGroup('O+');
      setAddress('');
      setPaymentMethod('Bank');
      setAccountNumber('');
      setBasicSalary('35000');
      setAllowances('5000');
      setDeductions('1500');
      setAvatarUrl('');
    }
    setError(null);
  }, [isOpen, editingStaff, suggestedEmpId]);

  if (!isOpen) return null;

  const basicNum = Math.max(0, parseInt(basicSalary, 10) || 0);
  const allowNum = Math.max(0, parseInt(allowances, 10) || 0);
  const deductNum = Math.max(0, parseInt(deductions, 10) || 0);
  const netNum = Math.max(0, basicNum + allowNum - deductNum);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    try {
      const compressed = await compressImageFile(file, 320, 320, 0.88, false);
      setAvatarUrl(compressed);
    } catch {
      setError('Could not process profile photo.');
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !designation.trim()) {
      setError('Please enter staff full name and designation.');
      return;
    }

    const payload: StaffMember = {
      id: editingStaff?.id || `stf-${Date.now()}`,
      employeeId: employeeId.trim() || suggestedEmpId,
      name: name.trim(),
      designation: designation.trim(),
      department,
      medium,
      shift,
      joiningDate,
      status,
      phone: phone.trim() || '01700000000',
      email: email.trim() || 'staff@aurorapathshala.edu.bd',
      qualification: qualification.trim() || undefined,
      nidNo: nidNo.trim() || undefined,
      bloodGroup: bloodGroup || undefined,
      address: address.trim() || undefined,
      paymentMethod,
      accountNumber: accountNumber.trim() || undefined,
      basicSalary: basicNum,
      allowances: allowNum,
      deductions: deductNum,
      netSalary: netNum,
      avatarUrl: avatarUrl || editingStaff?.avatarUrl || DEFAULT_AVATAR,
      leaves: editingStaff?.leaves || {
        casualTotal: 10,
        casualUsed: 0,
        sickTotal: 14,
        sickUsed: 0,
        annualTotal: 15,
        annualUsed: 0,
      },
    };
    onSave(payload);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto ios-scroll glass-floating rounded-[32px] p-6 sm:p-8 space-y-6 border border-[var(--border-strong)] shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-400">
              {editingStaff ? <Sparkles className="w-5 h-5" /> : <UserPlus className="w-5 h-5" />}
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-black text-[var(--text-main)]">
                {editingStaff ? 'Edit Staff Profile & Payroll' : 'Add New Faculty / Staff Member'}
              </h3>
              <p className="text-xs text-[var(--text-muted)]">
                Complete institutional record, payout details & salary structure
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full glass-pill flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text-main)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-xs">
          {/* Photo + Core Identity */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 p-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)]">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-full overflow-hidden ring-2 ring-emerald-400/40 bg-black/10 flex-shrink-0 flex items-center justify-center">
                {avatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={avatarUrl} alt="Staff Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-base font-black text-emerald-400">
                    {name.trim().slice(0, 2).toUpperCase() || 'ST'}
                  </span>
                )}
              </div>
              <div>
                <p className="font-bold text-[var(--text-main)]">Profile Photo</p>
                <p className="text-[10.5px] text-[var(--text-muted)]">Used on Directory & Staff ID Card</p>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => photoInputRef.current?.click()}
                  className="mt-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500 hover:text-white font-bold text-[10.5px] inline-flex items-center gap-1 transition-all"
                >
                  <Upload className="w-3 h-3" />
                  <span>{avatarUrl ? 'Change Photo' : 'Upload Photo'}</span>
                </button>
              </div>
            </div>

            <div className="flex-1 w-full sm:w-auto sm:text-right">
              <span className="text-[10px] uppercase tracking-wider text-[var(--text-muted)] font-bold">
                Monthly Net Salary Preview
              </span>
              <p className="text-2xl font-black text-emerald-400 font-mono mt-0.5">
                ৳{netNum.toLocaleString()}
              </p>
            </div>
          </div>

          {/* Section 1: Institutional Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Md. Rafiqul Islam"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Employee ID</label>
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-cyan-400 font-mono font-bold focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Senior Physics Lecturer"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none focus:ring-1 focus:ring-emerald-400"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Department</label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                {STAFF_DEPARTMENTS.map((dept) => (
                  <option key={dept} value={dept}>
                    {dept}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Curriculum Medium</label>
              <select
                value={medium}
                onChange={(e) => setMedium(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                {mediumOptions.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Shift</label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as 'Morning' | 'Day')}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                <option value="Morning">Morning Shift</option>
                <option value="Day">Day Shift</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'Active' | 'On Leave' | 'Resigned')}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Resigned">Resigned</option>
              </select>
            </div>
          </div>

          {/* Section 2: Personal & Contact Details */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Phone / WhatsApp</label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Email Address</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@school.edu.bd"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Joining Date</label>
              <input
                type="date"
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Academic Qualification</label>
              <input
                type="text"
                value={qualification}
                onChange={(e) => setQualification(e.target.value)}
                placeholder="e.g. M.Sc. in Physics (Dhaka University)"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Blood Group</label>
              <select
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-rose-400 font-bold focus:outline-none"
              >
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                  <option key={bg} value={bg}>
                    {bg}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">NID Number</label>
              <input
                type="text"
                value={nidNo}
                onChange={(e) => setNidNo(e.target.value)}
                placeholder="National ID No."
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Residential Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House, Road, Area, City"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] focus:outline-none"
              />
            </div>
          </div>

          {/* Section 3: Salary & Payout Account */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[var(--border-subtle)]">
            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Payout Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PayrollMode)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold focus:outline-none"
              >
                <option value="Bank">Bank Transfer</option>
                <option value="bKash">bKash</option>
                <option value="Nagad">Nagad</option>
                <option value="Cash">Cash Counter</option>
              </select>
            </div>

            <div className="sm:col-span-2 space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Bank Account / MFS Wallet No.</label>
              <input
                type="text"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                placeholder="e.g. DBBL 110.151.0048219 or 017XX-XXXXXX"
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-[var(--text-main)]">Basic Salary (৳)</label>
              <input
                type="number"
                min={0}
                value={basicSalary}
                onChange={(e) => setBasicSalary(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-emerald-400">Allowances (৳)</label>
              <input
                type="number"
                min={0}
                value={allowances}
                onChange={(e) => setAllowances(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-emerald-500/30 bg-[var(--bg-card)] text-emerald-400 font-mono font-bold focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block font-bold text-rose-400">PF / Deductions (৳)</label>
              <input
                type="number"
                min={0}
                value={deductions}
                onChange={(e) => setDeductions(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-2xl border border-rose-500/30 bg-[var(--bg-card)] text-rose-400 font-mono font-bold focus:outline-none"
              />
            </div>
          </div>

          {error && <p className="text-xs font-bold text-rose-400">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] font-bold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-full bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white font-bold shadow-lg transition-all"
            >
              {editingStaff ? 'Update Staff Profile' : 'Save Staff Member'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
