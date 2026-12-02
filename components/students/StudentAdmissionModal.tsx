'use client';

import React, { useState } from 'react';
import { X, CheckCircle2, UserPlus, GraduationCap, Phone, DollarSign, FileText } from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  studentToEdit?: Student | null;
}

export const StudentAdmissionModal: React.FC<Props> = ({ isOpen, onClose, studentToEdit }) => {
  const { addNewStudent, updateStudent, currentSession } = useAcademic();
  const [activeStep, setActiveStep] = useState<number>(1);

  // Form State
  const [formData, setFormData] = useState({
    name: studentToEdit?.name || '',
    admissionNo: studentToEdit?.admissionNo || `ADM${Math.floor(100 + Math.random() * 900)}`,
    formNo: studentToEdit?.formNo || `AF-2027-${Math.floor(100 + Math.random() * 900)}`,
    fatherName: studentToEdit?.fatherName || '',
    motherName: studentToEdit?.motherName || '',
    guardianName: studentToEdit?.guardianName || '',
    contact: studentToEdit?.contact || '',
    email: studentToEdit?.email || '',
    dateOfBirth: studentToEdit?.dateOfBirth || '2010-05-15',
    gender: studentToEdit?.gender || 'Male',
    bloodGroup: studentToEdit?.bloodGroup || 'B+',
    address: studentToEdit?.address || '123, Dhaka, Bangladesh',
    district: studentToEdit?.district || 'Dhaka',
    division: studentToEdit?.division || 'Dhaka',
    class: studentToEdit?.class || '10',
    section: studentToEdit?.section || 'A',
    roll: studentToEdit?.roll || '025',
    admissionDate: studentToEdit?.admissionDate || new Date().toISOString().split('T')[0],
    admissionFee: studentToEdit?.fees.admissionFee || 500,
    tuitionFee: studentToEdit?.fees.tuitionFee || 5000,
    othersFee: studentToEdit?.fees.others || 1000,
    initialPaid: studentToEdit?.fees.paidAmount || 100,
    remarks: studentToEdit?.remarks || '',
    photoUrl: studentToEdit?.photoUrl || 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80',
  });

  if (!isOpen) return null;

  const handleFieldChange = (key: string, val: any) => {
    setFormData((prev) => ({ ...prev, [key]: val }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.fatherName || !formData.contact) {
      alert('Please fill out the required fields (Full Name, Father Name, Contact).');
      return;
    }

    const totalFee = Number(formData.admissionFee) + Number(formData.tuitionFee) + Number(formData.othersFee);
    const paidAmount = Number(formData.initialPaid);
    const balance = Math.max(0, totalFee - paidAmount);

    const studentRecord: Student = {
      id: studentToEdit?.id || `std-${Date.now()}`,
      admissionNo: formData.admissionNo,
      formNo: formData.formNo,
      name: formData.name.toUpperCase(),
      fatherName: formData.fatherName.toUpperCase(),
      motherName: formData.motherName.toUpperCase(),
      guardianName: (formData.guardianName || formData.fatherName).toUpperCase(),
      contact: formData.contact,
      email: formData.email,
      dateOfBirth: formData.dateOfBirth,
      gender: formData.gender as any,
      bloodGroup: formData.bloodGroup,
      address: formData.address,
      district: formData.district,
      division: formData.division,
      status: 'Active',
      academicSession: currentSession,
      class: formData.class,
      section: formData.section,
      roll: formData.roll,
      admissionDate: formData.admissionDate,
      photoUrl: formData.photoUrl,
      fees: {
        totalFee,
        paidAmount,
        balance,
        admissionFee: Number(formData.admissionFee),
        tuitionFee: Number(formData.tuitionFee),
        others: Number(formData.othersFee),
        currency: '৳',
      },
      assignedSubjects: studentToEdit?.assignedSubjects || [
        { id: 'sub-1', code: 'BNG-101', name: 'Bengali', teacher: 'Md. Karim', maxMarks: 100, obtainedMarks: 90, percentage: 90, grade: 'A+', status: 'Excellent' },
        { id: 'sub-2', code: 'ENG-102', name: 'English', teacher: 'Mrs. Farhana', maxMarks: 100, obtainedMarks: 85, percentage: 85, grade: 'A', status: 'Good' },
        { id: 'sub-3', code: 'MTH-103', name: 'Mathematics', teacher: 'Mr. Hasan', maxMarks: 100, obtainedMarks: 88, percentage: 88, grade: 'A', status: 'Good' },
      ],
      feeTransactions: studentToEdit?.feeTransactions || [
        { id: `tx-${Date.now()}`, receiptNo: `RCP-2027-${Math.floor(100 + Math.random() * 900)}`, feeType: 'Admission Fee', month: '-', amount: Number(formData.admissionFee), paid: paidAmount, balance, date: formData.admissionDate, mode: 'Cash', status: 'Paid' }
      ],
      attendanceMonthly: studentToEdit?.attendanceMonthly || [
        { month: 'Jan', percentage: 95 },
        { month: 'Feb', percentage: 94 },
        { month: 'Mar', percentage: 96 },
        { month: 'Apr', percentage: 95 },
        { month: 'May', percentage: 98 },
        { month: 'Jun', percentage: 95 },
      ],
      remarks: formData.remarks,
    };

    if (studentToEdit) {
      updateStudent(studentRecord);
    } else {
      addNewStudent(studentRecord);
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-2xl rounded-3xl p-6 sm:p-8 shadow-2xl border border-[var(--border-subtle)] relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-[var(--primary)]/10 text-[var(--primary)] flex items-center justify-center">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-[var(--text-main)]">
              {studentToEdit ? 'Edit Student Profile' : 'New Student Admission Form'}
            </h2>
            <p className="text-xs text-[var(--text-muted)]">Dream Valley Public School • Session {currentSession}</p>
          </div>
        </div>

        {/* Step Indicator */}
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-4 mb-6 text-xs">
          {[
            { step: 1, label: 'Basic Info', icon: UserPlus },
            { step: 2, label: 'Academic', icon: GraduationCap },
            { step: 3, label: 'Contact', icon: Phone },
            { step: 4, label: 'Financial', icon: DollarSign },
          ].map((item) => (
            <button
              key={item.step}
              type="button"
              onClick={() => setActiveStep(item.step)}
              className={`flex items-center space-x-1.5 pb-1 font-semibold transition-all ${
                activeStep === item.step
                  ? 'text-[var(--primary)] border-b-2 border-[var(--primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              <item.icon className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* STEP 1: Basic Information */}
          {activeStep === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Admission No *</label>
                <input
                  type="text"
                  value={formData.admissionNo}
                  onChange={(e) => handleFieldChange('admissionNo', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-mono font-bold"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Full Student Name *</label>
                <input
                  type="text"
                  placeholder="e.g. RAJ KUMAR"
                  value={formData.name}
                  onChange={(e) => handleFieldChange('name', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold uppercase"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Father's Name *</label>
                <input
                  type="text"
                  value={formData.fatherName}
                  onChange={(e) => handleFieldChange('fatherName', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Mother's Name</label>
                <input
                  type="text"
                  value={formData.motherName}
                  onChange={(e) => handleFieldChange('motherName', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Date of Birth</label>
                <GlassDatePicker
                  value={formData.dateOfBirth}
                  onChange={(val) => handleFieldChange('dateOfBirth', val)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold"
                  ariaLabel="Date of birth"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Gender & Blood Group</label>
                <div className="grid grid-cols-2 gap-2">
                  <GlassSelect
                    value={formData.gender}
                    onChange={(val) => handleFieldChange('gender', val)}
                    options={['Male', 'Female', 'Other']}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                    ariaLabel="Gender"
                  />
                  <input
                    type="text"
                    value={formData.bloodGroup}
                    onChange={(e) => handleFieldChange('bloodGroup', e.target.value)}
                    placeholder="B+"
                    className="px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] uppercase"
                  />
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Academic Information */}
          {activeStep === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Class</label>
                <GlassSelect
                  value={formData.class}
                  onChange={(val) => handleFieldChange('class', val)}
                  options={['6', '7', '8', '9', '10', '11', '12'].map((c) => ({
                    value: c,
                    label: `Class ${c}`,
                  }))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Class"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Section</label>
                <GlassSelect
                  value={formData.section}
                  onChange={(val) => handleFieldChange('section', val)}
                  options={['A', 'B', 'C', 'D'].map((s) => ({
                    value: s,
                    label: `Section ${s}`,
                  }))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-semibold"
                  ariaLabel="Section"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Roll Number</label>
                <input
                  type="text"
                  value={formData.roll}
                  onChange={(e) => handleFieldChange('roll', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Admission Date</label>
                <GlassDatePicker
                  value={formData.admissionDate}
                  onChange={(val) => handleFieldChange('admissionDate', val)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold"
                  ariaLabel="Admission date"
                />
              </div>
            </div>
          )}

          {/* STEP 3: Contact Details */}
          {activeStep === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Contact Phone *</label>
                <input
                  type="text"
                  value={formData.contact}
                  onChange={(e) => handleFieldChange('contact', e.target.value)}
                  placeholder="01712345678"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                  required
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Email Address</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleFieldChange('email', e.target.value)}
                  placeholder="student@dreamvalley.edu.bd"
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Full Address</label>
                <textarea
                  rows={2}
                  value={formData.address}
                  onChange={(e) => handleFieldChange('address', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
            </div>
          )}

          {/* STEP 4: Financial Info */}
          {activeStep === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Admission Fee (BDT ৳)</label>
                <input
                  type="number"
                  value={formData.admissionFee}
                  onChange={(e) => handleFieldChange('admissionFee', Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Monthly Tuition Fee (BDT ৳)</label>
                <input
                  type="number"
                  value={formData.tuitionFee}
                  onChange={(e) => handleFieldChange('tuitionFee', Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Other Fees (BDT ৳)</label>
                <input
                  type="number"
                  value={formData.othersFee}
                  onChange={(e) => handleFieldChange('othersFee', Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1 text-[var(--text-main)]">Initial Paid Amount (BDT ৳)</label>
                <input
                  type="number"
                  value={formData.initialPaid}
                  onChange={(e) => handleFieldChange('initialPaid', Number(e.target.value))}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] font-bold text-emerald-600"
                />
              </div>
            </div>
          )}

          {/* Modal Actions */}
          <div className="mt-6 flex items-center justify-between pt-4 border-t border-[var(--border-subtle)]">
            <div>
              {activeStep > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => prev - 1)}
                  className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
                >
                  Previous
                </button>
              )}
            </div>
            <div className="flex items-center space-x-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-[var(--text-muted)] hover:bg-black/5 dark:hover:bg-white/10"
              >
                Cancel
              </button>
              {activeStep < 4 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep((prev) => prev + 1)}
                  className="px-5 py-2 rounded-xl font-bold bg-[var(--primary)] text-white hover:bg-[var(--primary-hover)] shadow-md"
                >
                  Next Step
                </button>
              ) : (
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 flex items-center space-x-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{studentToEdit ? 'Save Changes' : 'Register Student'}</span>
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
