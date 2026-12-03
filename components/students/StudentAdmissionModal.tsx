'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  UserPlus,
  Upload,
  CheckCircle2,
  User,
  Users,
  HeartPulse,
  GraduationCap,
} from 'lucide-react';
import { Student } from '@/types';
import { useAcademic } from '@/lib/academic-context';
import { loadAdminConfig } from '@/components/settings/admin-store';
import { GlassSelect } from '@/components/ui/GlassSelect';
import { GlassDatePicker } from '@/components/ui/GlassDatePicker';
import {
  AdmissionEnquiry,
  compressImageFileToDataUrl,
} from '@/components/students/students-store';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  studentToEdit?: Student;
  prefillEnquiry?: AdmissionEnquiry | null;
  onSaved?: (student: Student) => void;
}

const PILL_TRIGGER_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs font-semibold';

const PILL_INPUT_CLASS =
  'w-full px-3.5 py-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]';

type FormStep = 'identity' | 'family' | 'campus';

export const StudentAdmissionModal: React.FC<Props> = ({
  isOpen,
  onClose,
  studentToEdit,
  prefillEnquiry,
  onSaved,
}) => {
  const { addNewStudent, updateStudent, currentSession, students } = useAcademic();
  const adminConfig = useMemo(() => loadAdminConfig(), []);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<FormStep>('identity');
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Core Identity & Academic
  const [name, setName] = useState('');
  const [photoUrl, setPhotoUrl] = useState(
    'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80'
  );
  const [admissionNo, setAdmissionNo] = useState('');
  const [roll, setRoll] = useState('');
  const [studentClass, setStudentClass] = useState('10');
  const [section, setSection] = useState('A');
  const [medium, setMedium] = useState('Bangla Medium');
  const [shift, setShift] = useState<'Morning' | 'Day'>('Morning');
  const [status, setStatus] = useState<Student['status']>('Active');
  const [gender, setGender] = useState<Student['gender']>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('2011-05-15');
  const [admissionDate, setAdmissionDate] = useState(new Date().toISOString().split('T')[0]);
  const [bloodGroup, setBloodGroup] = useState('B+');
  const [religion, setReligion] = useState('Islam');
  const [nationality, setNationality] = useState('Bangladeshi');
  const [birthCertificateNo, setBirthCertificateNo] = useState('');
  const [previousSchool, setPreviousSchool] = useState('');

  // Parents & Guardian
  const [fatherName, setFatherName] = useState('');
  const [fatherOccupation, setFatherOccupation] = useState('');
  const [fatherPhone, setFatherPhone] = useState('');
  const [motherName, setMotherName] = useState('');
  const [motherOccupation, setMotherOccupation] = useState('');
  const [motherPhone, setMotherPhone] = useState('');
  const [guardianName, setGuardianName] = useState('');
  const [guardianRelation, setGuardianRelation] = useState('Father');
  const [contact, setContact] = useState('');
  const [emergencyContact, setEmergencyContact] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [permanentAddress, setPermanentAddress] = useState('');

  // Medical, Transport & Fees
  const [medicalNotes, setMedicalNotes] = useState('No known allergies');
  const [transportRoute, setTransportRoute] = useState('Self / Guardian Drop');
  const [houseOrClub, setHouseOrClub] = useState('Science Club • Padma House');
  const [scholarshipTag, setScholarshipTag] = useState('Standard Tuition');
  const [remarks, setRemarks] = useState('');
  const [admissionFee, setAdmissionFee] = useState(500);
  const [tuitionFee, setTuitionFee] = useState(5000);
  const [othersFee, setOthersFee] = useState(1000);

  const classOptions = useMemo(() => {
    const nums = new Set<string>(['6', '7', '8', '9', '10', '11', '12']);
    adminConfig.classes.forEach((c) => {
      const m = c.name.match(/\d+/);
      if (m) nums.add(m[0]);
    });
    return Array.from(nums)
      .sort((a, b) => Number(a) - Number(b))
      .map((n) => ({ value: n, label: `Class ${n}` }));
  }, [adminConfig.classes]);

  const sectionOptions = useMemo(() => {
    const matched = adminConfig.classes.find((c) =>
      c.name.toLowerCase().includes(`class ${studentClass.toLowerCase()}`)
    );
    if (matched && matched.sections.length > 0) {
      return matched.sections.map((s) => s.name);
    }
    return ['A', 'B', 'C', 'D'];
  }, [adminConfig.classes, studentClass]);

  useEffect(() => {
    if (!isOpen) {
      setSavedSuccess(false);
      setStep('identity');
      return;
    }

    if (studentToEdit) {
      setName(studentToEdit.name);
      setPhotoUrl(studentToEdit.photoUrl);
      setAdmissionNo(studentToEdit.admissionNo);
      setRoll(studentToEdit.roll);
      setStudentClass(studentToEdit.class);
      setSection(studentToEdit.section);
      setMedium(studentToEdit.medium || adminConfig.mediums[0] || 'Bangla Medium');
      setShift(studentToEdit.shift || 'Morning');
      setStatus(studentToEdit.status);
      setGender(studentToEdit.gender);
      setDateOfBirth(studentToEdit.dateOfBirth);
      setAdmissionDate(studentToEdit.admissionDate);
      setBloodGroup(studentToEdit.bloodGroup || 'B+');
      setReligion(studentToEdit.religion || 'Islam');
      setNationality(studentToEdit.nationality || 'Bangladeshi');
      setBirthCertificateNo(studentToEdit.birthCertificateNo || '');
      setPreviousSchool(studentToEdit.previousSchool || '');
      setFatherName(studentToEdit.fatherName);
      setFatherOccupation(studentToEdit.fatherOccupation || '');
      setFatherPhone(studentToEdit.fatherPhone || studentToEdit.contact);
      setMotherName(studentToEdit.motherName);
      setMotherOccupation(studentToEdit.motherOccupation || '');
      setMotherPhone(studentToEdit.motherPhone || studentToEdit.altContact || '');
      setGuardianName(studentToEdit.guardianName);
      setGuardianRelation(studentToEdit.guardianRelation || 'Father');
      setContact(studentToEdit.contact);
      setEmergencyContact(studentToEdit.emergencyContact || studentToEdit.altContact || studentToEdit.contact);
      setEmail(studentToEdit.email || '');
      setAddress(studentToEdit.address);
      setPermanentAddress(studentToEdit.permanentAddress || studentToEdit.address);
      setMedicalNotes(studentToEdit.medicalNotes || 'No known allergies');
      setTransportRoute(studentToEdit.transportRoute || 'Self / Guardian Drop');
      setHouseOrClub(studentToEdit.houseOrClub || 'Science Club • Padma House');
      setScholarshipTag(studentToEdit.scholarshipTag || 'Standard Tuition');
      setRemarks(studentToEdit.remarks || '');
      setAdmissionFee(studentToEdit.fees.admissionFee);
      setTuitionFee(studentToEdit.fees.tuitionFee);
      setOthersFee(studentToEdit.fees.others);
    } else {
      const nextNum = String(students.length + 1).padStart(3, '0');
      const classFromEnquiry = prefillEnquiry?.targetClass?.replace(/\D/g, '') || '10';
      setName(prefillEnquiry?.studentName || '');
      setPhotoUrl(
        'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=400&q=80'
      );
      setAdmissionNo(`ADM${nextNum}`);
      setRoll(String(students.length + 10).padStart(3, '0'));
      setStudentClass(classFromEnquiry);
      setSection('A');
      setMedium(prefillEnquiry?.medium || adminConfig.mediums[0] || 'Bangla Medium');
      setShift('Morning');
      setStatus('Active');
      setGender('Male');
      setDateOfBirth('2011-05-15');
      setAdmissionDate(new Date().toISOString().split('T')[0]);
      setBloodGroup('O+');
      setReligion('Islam');
      setNationality('Bangladeshi');
      setBirthCertificateNo('');
      setPreviousSchool(prefillEnquiry?.previousSchool || '');
      setFatherName(prefillEnquiry?.parentName || '');
      setFatherOccupation('');
      setFatherPhone(prefillEnquiry?.phone || '');
      setMotherName('');
      setMotherOccupation('');
      setMotherPhone('');
      setGuardianName(prefillEnquiry?.parentName || '');
      setGuardianRelation('Father');
      setContact(prefillEnquiry?.phone || '');
      setEmergencyContact(prefillEnquiry?.phone || '');
      setEmail('');
      setAddress('Dhanmondi, Dhaka, Bangladesh');
      setPermanentAddress('Dhanmondi, Dhaka, Bangladesh');
      setMedicalNotes('No known allergies');
      setTransportRoute('Self / Guardian Drop');
      setHouseOrClub('Science Club • Padma House');
      setScholarshipTag('Standard Tuition');
      setRemarks(prefillEnquiry?.notes || '');
      setAdmissionFee(500);
      setTuitionFee(5000);
      setOthersFee(1000);
    }
  }, [isOpen, studentToEdit, prefillEnquiry, students.length, adminConfig.mediums]);

  if (!isOpen) return null;

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFileToDataUrl(file, 420);
      setPhotoUrl(compressed);
    } catch {
      alert('Could not process image file. Please select a valid PNG or JPG.');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setStep('identity');
      alert('Please enter the student full name.');
      return;
    }

    const totalFee = Math.max(0, admissionFee + tuitionFee + othersFee);

    if (studentToEdit) {
      const updatedTotalFee = Math.max(totalFee, studentToEdit.fees.paidAmount);
      const updatedStudent: Student = {
        ...studentToEdit,
        name: name.trim(),
        photoUrl,
        admissionNo: admissionNo.trim() || studentToEdit.admissionNo,
        roll: roll.trim() || studentToEdit.roll,
        class: studentClass,
        section,
        medium,
        shift,
        status,
        gender,
        dateOfBirth,
        admissionDate,
        bloodGroup,
        religion,
        nationality,
        birthCertificateNo: birthCertificateNo.trim() || undefined,
        previousSchool: previousSchool.trim() || undefined,
        fatherName: fatherName.trim() || studentToEdit.fatherName,
        fatherOccupation: fatherOccupation.trim() || undefined,
        fatherPhone: fatherPhone.trim() || undefined,
        motherName: motherName.trim() || studentToEdit.motherName,
        motherOccupation: motherOccupation.trim() || undefined,
        motherPhone: motherPhone.trim() || undefined,
        guardianName: guardianName.trim() || fatherName.trim() || studentToEdit.guardianName,
        guardianRelation: guardianRelation.trim() || 'Father',
        contact: contact.trim() || fatherPhone.trim() || studentToEdit.contact,
        emergencyContact: emergencyContact.trim() || contact.trim() || studentToEdit.contact,
        email: email.trim() || undefined,
        address: address.trim() || studentToEdit.address,
        permanentAddress: permanentAddress.trim() || address.trim(),
        medicalNotes: medicalNotes.trim() || undefined,
        transportRoute: transportRoute.trim() || undefined,
        houseOrClub: houseOrClub.trim() || undefined,
        scholarshipTag: scholarshipTag.trim() || undefined,
        remarks: remarks.trim() || undefined,
        fees: {
          ...studentToEdit.fees,
          admissionFee,
          tuitionFee,
          others: othersFee,
          totalFee: updatedTotalFee,
          balance: Math.max(0, updatedTotalFee - studentToEdit.fees.paidAmount),
        },
      };
      updateStudent(updatedStudent);
      onSaved?.(updatedStudent);
    } else {
      const newStudent: Student = {
        id: `std-${Date.now()}`,
        admissionNo: admissionNo.trim() || `ADM${Math.floor(100 + Math.random() * 900)}`,
        formNo: `AF-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
        name: name.trim(),
        photoUrl,
        fatherName: fatherName.trim() || 'Guardian',
        fatherOccupation: fatherOccupation.trim() || undefined,
        fatherPhone: fatherPhone.trim() || undefined,
        motherName: motherName.trim() || 'Mother',
        motherOccupation: motherOccupation.trim() || undefined,
        motherPhone: motherPhone.trim() || undefined,
        guardianName: guardianName.trim() || fatherName.trim() || 'Guardian',
        guardianRelation: guardianRelation.trim() || 'Father',
        contact: contact.trim() || fatherPhone.trim() || '01700000000',
        emergencyContact: emergencyContact.trim() || contact.trim() || '01700000000',
        email: email.trim() || undefined,
        dateOfBirth,
        gender,
        bloodGroup,
        religion,
        nationality,
        birthCertificateNo: birthCertificateNo.trim() || undefined,
        address: address.trim() || 'Dhaka, Bangladesh',
        permanentAddress: permanentAddress.trim() || address.trim() || 'Dhaka, Bangladesh',
        status,
        academicSession: currentSession,
        medium,
        shift,
        class: studentClass,
        section,
        roll: roll.trim() || '001',
        admissionDate,
        previousSchool: previousSchool.trim() || undefined,
        medicalNotes: medicalNotes.trim() || undefined,
        transportRoute: transportRoute.trim() || undefined,
        houseOrClub: houseOrClub.trim() || undefined,
        scholarshipTag: scholarshipTag.trim() || undefined,
        remarks: remarks.trim() || undefined,
        fees: {
          totalFee,
          paidAmount: 0,
          balance: totalFee,
          admissionFee,
          tuitionFee,
          others: othersFee,
          currency: '৳',
        },
        assignedSubjects: [
          { id: 'sub-1', code: 'BNG-101', name: 'Bengali', teacher: 'Md. Karim', maxMarks: 100, obtainedMarks: 84, percentage: 84, grade: 'A+', status: 'Excellent' },
          { id: 'sub-2', code: 'ENG-102', name: 'English', teacher: 'Mrs. Farhana', maxMarks: 100, obtainedMarks: 80, percentage: 80, grade: 'A+', status: 'Excellent' },
          { id: 'sub-3', code: 'MTH-103', name: 'Mathematics', teacher: 'Mr. Hasan', maxMarks: 100, obtainedMarks: 86, percentage: 86, grade: 'A+', status: 'Excellent' },
          { id: 'sub-4', code: 'ICT-106', name: 'ICT & Computing', teacher: 'Ms. Tania', maxMarks: 100, obtainedMarks: 90, percentage: 90, grade: 'A+', status: 'Excellent' },
        ],
        feeTransactions: [],
        attendanceMonthly: [
          { month: 'Jan', percentage: 94 },
          { month: 'Feb', percentage: 96 },
          { month: 'Mar', percentage: 92 },
          { month: 'Apr', percentage: 95 },
        ],
      };
      addNewStudent(newStudent);
      onSaved?.(newStudent);
    }

    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 850);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/65 backdrop-blur-md animate-fade-in">
      <div className="glass-panel w-full max-w-3xl max-h-[92vh] rounded-3xl border border-[var(--border-subtle)] shadow-2xl flex flex-col overflow-hidden relative">
        <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/25 to-transparent pointer-events-none" />

        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-subtle)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center">
              {studentToEdit ? <GraduationCap className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-base font-black text-[var(--text-main)]">
                {studentToEdit
                  ? `Edit Student Profile — ${studentToEdit.name}`
                  : prefillEnquiry
                  ? `Convert Enquiry to Admission — ${prefillEnquiry.studentName}`
                  : 'New Student Admission'}
              </h2>
              <p className="text-xs text-[var(--text-muted)]">
                Session {currentSession} • Complete 360° Academic, Family &amp; Medical Enrollment
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 text-[var(--text-muted)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3-Tab iOS Step Segmented Bar */}
        {!savedSuccess && (
          <div className="px-6 pt-4">
            <div className="flex items-center gap-1.5 p-1.5 rounded-full bg-black/10 dark:bg-white/[0.04] border border-[var(--border-subtle)]">
              {(
                [
                  { id: 'identity' as const, label: '1. Identity & Academic', icon: User, active: 'bg-emerald-500/15 text-emerald-400 border-emerald-400/40' },
                  { id: 'family' as const, label: '2. Parents & Guardian', icon: Users, active: 'bg-sky-500/15 text-sky-400 border-sky-400/40' },
                  { id: 'campus' as const, label: '3. Medical, Campus & Fees', icon: HeartPulse, active: 'bg-violet-500/15 text-violet-400 border-violet-400/40' },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const isActive = step === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStep(tab.id)}
                    className={`flex-1 py-2 px-3 rounded-full text-xs font-bold flex items-center justify-center gap-1.5 border transition-all ${
                      isActive
                        ? `${tab.active} shadow-sm`
                        : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text-main)]'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span className="truncate">{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {savedSuccess ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-emerald-400 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-black text-[var(--text-main)]">
              {studentToEdit ? 'Student Profile Updated!' : 'Student Admitted Successfully!'}
            </h3>
            <p className="text-xs text-[var(--text-muted)]">
              Full 360° profile has been synced across Directory, Academics &amp; Fee Ledger.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0">
            <div className="p-6 overflow-y-auto ios-scroll flex-1 space-y-5 text-xs">
              {/* STEP 1: IDENTITY & ACADEMIC */}
              {step === 'identity' && (
                <div className="space-y-4">
                  {/* Photo Upload Strip */}
                  <div className="p-4 rounded-2xl bg-[var(--bg-card)]/60 border border-[var(--border-subtle)] flex flex-wrap items-center gap-4">
                    <img
                      src={photoUrl}
                      alt="Student preview"
                      className="w-16 h-16 rounded-2xl object-cover ring-2 ring-emerald-400/40 bg-slate-800"
                    />
                    <div className="flex-1 min-w-[200px]">
                      <p className="font-bold text-[var(--text-main)]">Student Portrait Photo</p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Appears on 360° Profile, Smart ID Card, Admit Card &amp; Transcript PDF
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-bold bg-sky-500/15 text-sky-400 border border-sky-400/35 hover:bg-sky-500 hover:text-white transition-all"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload Photo</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="sm:col-span-2">
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Full Name *</label>
                      <input
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g. Afiya Jahan"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Admission ID</label>
                      <input
                        type="text"
                        value={admissionNo}
                        onChange={(e) => setAdmissionNo(e.target.value)}
                        className={`${PILL_INPUT_CLASS} font-mono font-bold`}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Class</label>
                      <GlassSelect
                        value={studentClass}
                        onChange={setStudentClass}
                        options={classOptions}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select class"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Section</label>
                      <GlassSelect
                        value={section}
                        onChange={setSection}
                        options={sectionOptions}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select section"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Class Roll</label>
                      <input
                        type="text"
                        value={roll}
                        onChange={(e) => setRoll(e.target.value)}
                        className={`${PILL_INPUT_CLASS} font-mono`}
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Medium</label>
                      <GlassSelect
                        value={medium}
                        onChange={setMedium}
                        options={adminConfig.mediums}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select medium"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Shift</label>
                      <GlassSelect
                        value={shift}
                        onChange={(v) => setShift(v as 'Morning' | 'Day')}
                        options={['Morning', 'Day']}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select shift"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Status</label>
                      <GlassSelect
                        value={status}
                        onChange={(v) => setStatus(v as Student['status'])}
                        options={['Active', 'Passed Out', 'Archived', 'Suspended']}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select status"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Date of Birth</label>
                      <GlassDatePicker
                        value={dateOfBirth}
                        onChange={setDateOfBirth}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Date of birth"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Gender</label>
                      <GlassSelect
                        value={gender}
                        onChange={(v) => setGender(v as Student['gender'])}
                        options={['Male', 'Female', 'Other']}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select gender"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Blood Group</label>
                      <GlassSelect
                        value={bloodGroup}
                        onChange={setBloodGroup}
                        options={['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-']}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select blood group"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Religion</label>
                      <GlassSelect
                        value={religion}
                        onChange={setReligion}
                        options={['Islam', 'Hinduism', 'Christianity', 'Buddhism', 'Other']}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Select religion"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Birth Reg / NID No</label>
                      <input
                        type="text"
                        value={birthCertificateNo}
                        onChange={(e) => setBirthCertificateNo(e.target.value)}
                        placeholder="17-digit BRN"
                        className={`${PILL_INPUT_CLASS} font-mono`}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Admission Date</label>
                      <GlassDatePicker
                        value={admissionDate}
                        onChange={setAdmissionDate}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Admission date"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Previous School</label>
                      <input
                        type="text"
                        value={previousSchool}
                        onChange={(e) => setPreviousSchool(e.target.value)}
                        placeholder="e.g. Greenwood Junior High"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Nationality</label>
                      <input
                        type="text"
                        value={nationality}
                        onChange={(e) => setNationality(e.target.value)}
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: PARENTS & GUARDIAN */}
              {step === 'family' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Father&apos;s Name *</label>
                    <input
                      type="text"
                      value={fatherName}
                      onChange={(e) => setFatherName(e.target.value)}
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Father&apos;s Occupation</label>
                    <input
                      type="text"
                      value={fatherOccupation}
                      onChange={(e) => setFatherOccupation(e.target.value)}
                      placeholder="e.g. Engineer / Businessman"
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Father&apos;s Phone</label>
                    <input
                      type="text"
                      value={fatherPhone}
                      onChange={(e) => setFatherPhone(e.target.value)}
                      placeholder="017XX-XXXXXX"
                      className={`${PILL_INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Mother&apos;s Name</label>
                    <input
                      type="text"
                      value={motherName}
                      onChange={(e) => setMotherName(e.target.value)}
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Mother&apos;s Occupation</label>
                    <input
                      type="text"
                      value={motherOccupation}
                      onChange={(e) => setMotherOccupation(e.target.value)}
                      placeholder="e.g. Teacher / Homemaker"
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Mother&apos;s Phone</label>
                    <input
                      type="text"
                      value={motherPhone}
                      onChange={(e) => setMotherPhone(e.target.value)}
                      placeholder="018XX-XXXXXX"
                      className={`${PILL_INPUT_CLASS} font-mono`}
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Primary Guardian Name</label>
                    <input
                      type="text"
                      value={guardianName}
                      onChange={(e) => setGuardianName(e.target.value)}
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Guardian Relation</label>
                    <GlassSelect
                      value={guardianRelation}
                      onChange={setGuardianRelation}
                      options={['Father', 'Mother', 'Elder Sibling', 'Uncle / Aunt', 'Grandparent']}
                      className={PILL_TRIGGER_CLASS}
                      ariaLabel="Guardian relation"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Primary WhatsApp / SMS Phone *</label>
                    <input
                      type="text"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                      placeholder="01712-345678"
                      className={`${PILL_INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Emergency Contact Phone</label>
                    <input
                      type="text"
                      value={emergencyContact}
                      onChange={(e) => setEmergencyContact(e.target.value)}
                      placeholder="01812-345679"
                      className={`${PILL_INPUT_CLASS} font-mono`}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Email Address (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@dreamvalley.edu.bd"
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Present Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">Permanent Address</label>
                    <input
                      type="text"
                      value={permanentAddress}
                      onChange={(e) => setPermanentAddress(e.target.value)}
                      className={PILL_INPUT_CLASS}
                    />
                  </div>
                </div>
              )}

              {/* STEP 3: MEDICAL, CAMPUS & FEES */}
              {step === 'campus' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Medical Notes / Allergies</label>
                      <input
                        type="text"
                        value={medicalNotes}
                        onChange={(e) => setMedicalNotes(e.target.value)}
                        placeholder="e.g. Asthma inhaler / Dust allergy / None"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">School Transport / Bus Route</label>
                      <input
                        type="text"
                        value={transportRoute}
                        onChange={(e) => setTransportRoute(e.target.value)}
                        placeholder="e.g. Route A — Dhanmondi 27"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">House &amp; Co-Curricular Club</label>
                      <input
                        type="text"
                        value={houseOrClub}
                        onChange={(e) => setHouseOrClub(e.target.value)}
                        placeholder="e.g. Science Club • Padma House"
                        className={PILL_INPUT_CLASS}
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-[var(--text-muted)] mb-1.5">Scholarship / Waiver Tag</label>
                      <GlassSelect
                        value={scholarshipTag}
                        onChange={setScholarshipTag}
                        options={[
                          'Standard Tuition',
                          'Merit Scholarship 25%',
                          'Merit Scholarship 50%',
                          'Full Free Studentship',
                          'Sibling Waiver 10%',
                          'Staff Child Concession',
                        ]}
                        className={PILL_TRIGGER_CLASS}
                        ariaLabel="Scholarship tag"
                      />
                    </div>
                  </div>

                  {/* Session Fee Setup */}
                  <div className="p-4 rounded-2xl bg-emerald-500/[0.05] border border-emerald-500/25 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-400">Session Fee Assignment (BDT ৳)</span>
                      <span className="font-mono font-black text-emerald-400">
                        Total: ৳{(admissionFee + tuitionFee + othersFee).toLocaleString()}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Admission</label>
                        <input
                          type="number"
                          min={0}
                          value={admissionFee}
                          onChange={(e) => setAdmissionFee(Math.max(0, Number(e.target.value)))}
                          className={`${PILL_INPUT_CLASS} font-mono font-bold`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Tuition</label>
                        <input
                          type="number"
                          min={0}
                          value={tuitionFee}
                          onChange={(e) => setTuitionFee(Math.max(0, Number(e.target.value)))}
                          className={`${PILL_INPUT_CLASS} font-mono font-bold`}
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[var(--text-muted)] mb-1">Exam / Lab / Others</label>
                        <input
                          type="number"
                          min={0}
                          value={othersFee}
                          onChange={(e) => setOthersFee(Math.max(0, Number(e.target.value)))}
                          className={`${PILL_INPUT_CLASS} font-mono font-bold`}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-[var(--text-muted)] mb-1.5">General Remarks / Notes</label>
                    <textarea
                      rows={2}
                      value={remarks}
                      onChange={(e) => setRemarks(e.target.value)}
                      placeholder="Optional teacher/counselor note..."
                      className="w-full px-4 py-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-main)] text-xs focus:outline-none focus:ring-1 focus:ring-[var(--primary)]"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {step !== 'identity' && (
                  <button
                    type="button"
                    onClick={() => setStep(step === 'campus' ? 'family' : 'identity')}
                    className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                  >
                    Previous
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-full text-xs font-bold border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)]"
                >
                  Cancel
                </button>
                {step !== 'campus' ? (
                  <button
                    type="button"
                    onClick={() => setStep(step === 'identity' ? 'family' : 'campus')}
                    className="px-5 py-2 rounded-full text-xs font-bold bg-sky-500/15 border border-sky-400/35 text-sky-400 hover:bg-sky-500 hover:text-white transition-all"
                  >
                    Next Step →
                  </button>
                ) : (
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-full text-xs font-bold bg-[var(--primary)] hover:bg-[var(--primary-hover)] text-white shadow-lg transition-all"
                  >
                    {studentToEdit ? 'Save Profile Changes' : 'Confirm & Enroll Student'}
                  </button>
                )}
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
