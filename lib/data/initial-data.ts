import { Student, SchoolSettings, UserProfile, StaffMember, ExamRecord, NoticeItem } from '@/types';

export const initialSchoolSettings: SchoolSettings = {
  schoolName: "Dream Valley Public School",
  tagline: "Learn • Grow • Achieve",
  address: "123, Dhanmondi, Dhaka, Bangladesh",
  phone: "+880 1712-345678",
  email: "info@aurorapathshala.edu.bd",
  website: "https://aurora-pathshala.vercel.app",
  establishedYear: "2027",
  eiin: "134521",
  board: "Dhaka Board",
  currencySymbol: "৳",
  currencyName: "BDT",
  currentSession: "2026-27",
  logoUrl: "/logos/aurora_pathshala_brand.png",
  schoolLogoUrl: "",
  bannerUrl: "",
  showDashboardBanner: true,
};

export const initialCurrentUser: UserProfile = {
  id: "usr-admin-001",
  name: "Admin",
  email: "admin@dreamvalley.edu.bd",
  role: "super_admin",
  avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=256&q=80",
  status: "online",
};

export const initialStudentRajKumar: Student = {
  id: "std-002",
  admissionNo: "ADM002",
  formNo: "AF-2027-089",
  name: "RAJ KUMAR",
  photoUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=400&q=80",
  fatherName: "RAMESH KUMAR",
  motherName: "SUSHMA RANI",
  guardianName: "RAMESH KUMAR",
  contact: "01712345678",
  altContact: "01812345679",
  email: "raj.kumar@student.dreamvalley.edu.bd",
  dateOfBirth: "2010-05-15",
  gender: "Male",
  bloodGroup: "B+",
  address: "123, Dhaka, Bangladesh",
  district: "Dhaka",
  division: "Dhaka",
  postalCode: "1200",
  status: "Active",
  academicSession: "2027-28",
  class: "10",
  section: "A",
  roll: "024",
  admissionDate: "2024-01-10",
  previousSchool: "Greenwood Junior High",
  fees: {
    totalFee: 6500,
    paidAmount: 100,
    balance: 6400,
    admissionFee: 500,
    tuitionFee: 5000,
    others: 1000,
    currency: "৳",
  },
  assignedSubjects: [
    { id: "sub-1", code: "BNG-101", name: "Bengali", teacher: "Md. Karim", maxMarks: 100, obtainedMarks: 92, percentage: 92, grade: "A+", status: "Excellent" },
    { id: "sub-2", code: "ENG-102", name: "English", teacher: "Mrs. Farhana", maxMarks: 100, obtainedMarks: 85, percentage: 85, grade: "A", status: "Good" },
    { id: "sub-3", code: "MTH-103", name: "Mathematics", teacher: "Mr. Hasan", maxMarks: 100, obtainedMarks: 90, percentage: 90, grade: "A+", status: "Excellent" },
    { id: "sub-4", code: "PHY-104", name: "Physics", teacher: "Mr. Rahman", maxMarks: 100, obtainedMarks: 88, percentage: 88, grade: "A", status: "Good" },
    { id: "sub-5", code: "CHM-105", name: "Chemistry", teacher: "Ms. Tania", maxMarks: 100, obtainedMarks: 87, percentage: 87, grade: "A", status: "Good" },
    { id: "sub-6", code: "SOC-106", name: "Social Science", teacher: "Mr. Islam", maxMarks: 100, obtainedMarks: 82, percentage: 82, grade: "A", status: "Good" },
  ],
  feeTransactions: [
    { id: "tx-1", receiptNo: "RCP-2027-001", feeType: "Tuition Fee", month: "Jan 2027", amount: 1000, paid: 1000, balance: 0, date: "2027-01-10", mode: "Cash", status: "Paid" },
    { id: "tx-2", receiptNo: "RCP-2027-002", feeType: "Admission Fee", month: "-", amount: 500, paid: 500, balance: 0, date: "2027-01-05", mode: "Bank", status: "Paid" },
    { id: "tx-3", receiptNo: "RCP-2027-003", feeType: "Tuition Fee", month: "Feb 2027", amount: 1000, paid: 0, balance: 1000, date: "2027-02-12", mode: "Online", status: "Pending" },
    { id: "tx-4", receiptNo: "RCP-2027-004", feeType: "Tuition Fee", month: "Mar 2027", amount: 1000, paid: 1000, balance: 0, date: "2027-03-08", mode: "Cash", status: "Paid" },
    { id: "tx-5", receiptNo: "RCP-2027-005", feeType: "Others", month: "Apr 2027", amount: 1000, paid: 1000, balance: 0, date: "2027-04-15", mode: "Online", status: "Paid" },
  ],
  attendanceMonthly: [
    { month: "Jan", percentage: 95 },
    { month: "Feb", percentage: 93 },
    { month: "Mar", percentage: 96 },
    { month: "Apr", percentage: 94 },
    { month: "May", percentage: 97 },
    { month: "Jun", percentage: 95 },
  ],
  remarks: "Consistent academic performance and active in science club."
};

export const sampleStudentsList: Student[] = [
  initialStudentRajKumar,
  {
    id: "std-001",
    admissionNo: "ADM001",
    formNo: "AF-2027-055",
    name: "AFIYA JAHAN",
    photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=400&q=80",
    fatherName: "MOHAMMAD ALI",
    motherName: "SALMA BEGUM",
    guardianName: "MOHAMMAD ALI",
    contact: "01722334455",
    email: "afiya.jahan@student.dreamvalley.edu.bd",
    dateOfBirth: "2010-08-20",
    gender: "Female",
    bloodGroup: "O+",
    address: "Road 12, Banani, Dhaka",
    status: "Active",
    academicSession: "2027-28",
    class: "10",
    section: "A",
    roll: "001",
    admissionDate: "2024-01-05",
    fees: { totalFee: 6500, paidAmount: 6500, balance: 0, admissionFee: 500, tuitionFee: 5000, others: 1000, currency: "৳" },
    assignedSubjects: initialStudentRajKumar.assignedSubjects,
    feeTransactions: [
      { id: "tx-101", receiptNo: "RCP-2027-010", feeType: "Full Session", month: "Full", amount: 6500, paid: 6500, balance: 0, date: "2027-01-05", mode: "Bank", status: "Paid" }
    ],
    attendanceMonthly: [
      { month: "Jan", percentage: 98 },
      { month: "Feb", percentage: 99 },
      { month: "Mar", percentage: 97 },
      { month: "Apr", percentage: 96 },
      { month: "May", percentage: 98 },
      { month: "Jun", percentage: 99 },
    ]
  },
  {
    id: "std-003",
    admissionNo: "ADM003",
    formNo: "AF-2027-112",
    name: "TANVIR AHMED",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80",
    fatherName: "KAMRUL ISLAM",
    motherName: "NURJAHAN BEGUM",
    guardianName: "KAMRUL ISLAM",
    contact: "01855667788",
    email: "tanvir.ahmed@student.dreamvalley.edu.bd",
    dateOfBirth: "2011-02-14",
    gender: "Male",
    bloodGroup: "A+",
    address: "Sector 7, Uttara, Dhaka",
    status: "Active",
    academicSession: "2027-28",
    class: "9",
    section: "B",
    roll: "015",
    admissionDate: "2024-01-12",
    fees: { totalFee: 6000, paidAmount: 3000, balance: 3000, admissionFee: 500, tuitionFee: 4500, others: 1000, currency: "৳" },
    assignedSubjects: initialStudentRajKumar.assignedSubjects,
    feeTransactions: [],
    attendanceMonthly: [
      { month: "Jan", percentage: 92 },
      { month: "Feb", percentage: 90 },
      { month: "Mar", percentage: 91 },
      { month: "Apr", percentage: 93 },
      { month: "May", percentage: 94 },
      { month: "Jun", percentage: 92 },
    ]
  }
];

export const sampleDashboardStats = {
  totalStudents: 1248,
  studentsGrowth: "+5%",
  presentToday: 1103,
  attendancePercentage: 88.4,
  presentGrowth: "+3%",
  absentToday: 145,
  pendingFees: 342,
  pendingFeesTrend: "-2%",
  activeStaff: 86,
  staffGrowth: "+1%",
  totalTeachers: 54,
  newAdmissionsCount: 164,
  totalFeeCollection: "৳8,420,500",
};

export const sampleStaffList: StaffMember[] = [
  {
    id: "stf-001",
    employeeId: "EMP-101",
    name: "Md. Karim",
    designation: "Senior Bengali Teacher & Head of Languages",
    department: "Languages",
    joiningDate: "2018-03-01",
    phone: "01711223344",
    email: "karim@dreamvalley.edu.bd",
    basicSalary: 45000,
    allowances: 8000,
    deductions: 2500,
    netSalary: 50500,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=256&q=80"
  },
  {
    id: "stf-002",
    employeeId: "EMP-102",
    name: "Mrs. Farhana",
    designation: "Assistant Teacher - English",
    department: "Languages",
    joiningDate: "2020-07-15",
    phone: "01822334455",
    email: "farhana@dreamvalley.edu.bd",
    basicSalary: 38000,
    allowances: 6000,
    deductions: 1800,
    netSalary: 42200,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80"
  },
  {
    id: "stf-003",
    employeeId: "EMP-103",
    name: "Mr. Hasan",
    designation: "Head of Mathematics & Academic Coordinator",
    department: "Science & Math",
    joiningDate: "2016-01-10",
    phone: "01933445566",
    email: "hasan@dreamvalley.edu.bd",
    basicSalary: 52000,
    allowances: 10000,
    deductions: 3000,
    netSalary: 59000,
    status: "Active",
    avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80"
  }
];

export const sampleExamsList: ExamRecord[] = [
  { id: "ex-1", name: "Half Yearly Examination 2027", academicSession: "2027-28", className: "Class 10", startDate: "2027-06-10", endDate: "2027-06-25", status: "Completed" },
  { id: "ex-2", name: "Model Test 1", academicSession: "2027-28", className: "Class 10", startDate: "2027-09-05", endDate: "2027-09-18", status: "Ongoing" },
  { id: "ex-3", name: "Annual Final Board Assessment", academicSession: "2027-28", className: "All Classes", startDate: "2027-11-20", endDate: "2027-12-05", status: "Upcoming" }
];

export const sampleNotices: NoticeItem[] = [
  { id: "nt-1", title: "Eid-ul-Fitr & Summer Vacation Schedule Announced", date: "2027-03-25", targetRole: "All", priority: "High", content: "The school will remain closed from March 28 to April 10 on account of Eid-ul-Fitr and Summer Break. Administrative office remains open till 2 PM on weekdays." },
  { id: "nt-2", title: "Submission of Term Examination Question Papers", date: "2027-04-02", targetRole: "Teachers", priority: "High", content: "All subject teachers are requested to submit finalized question sets and marking criteria to the Academic Coordinator by April 15." },
  { id: "nt-3", title: "Notice Regarding 2nd Quarter Fee Clearance", date: "2027-04-05", targetRole: "Parents", priority: "Normal", content: "Parents and guardians are requested to clear all pending dues for the second quarter before April 20 to avoid late payment fine." }
];
