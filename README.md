<p align="center">
  <img src="assets/aurora-pathshala-banner.webp" alt="Aurora Pathshala — Learn • Grow • Achieve" width="100%" />
</p>

# Aurora Pathshala

[![Repository](https://img.shields.io/badge/GitHub-Aurora--Pathshala-teal.svg)](https://github.com/gitwithmasum/Aurora-Pathshala)
[![Next.js](https://img.shields.io/badge/Next.js-14.2-black.svg)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue.svg)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-Glassmorphism-38bdf8.svg)](https://tailwindcss.com)
[![PostgreSQL](https://img.shields.io/badge/Database-Supabase%20PostgreSQL-3ecf8e.svg)](https://supabase.com)

---

## 🌟 Overview & Vision

**Aurora Pathshala** is a production-ready, modern School ERP Platform designed to centralize and automate all operational workflows of educational institutions. Built with an **Apple-inspired Glassmorphism + Futuristic SaaS OS** aesthetic, it delivers unparalleled visual polish, micro-interactions, and comprehensive functionality.

- **Initial Demo Identity:** *Dream Valley Public School* ("Learn • Grow • Excel")
- **Default Currency:** BDT (৳) — Bangladesh Taka
- **Default Locale:** Bangladesh (Dual-language ready: English & বাংলা)
- **Database Engine:** Normalized PostgreSQL schema with 40+ relational tables, Row-Level Security (RLS) policies, and auditable accounting ledgers.

---

## 🎨 Dual Theme Engine

The platform features an instant, zero-reload dual theme system engineered with centralized CSS custom properties and design tokens:

### 1. Theme 01 — Premium White
- Preserves the clean administrative aesthetic.
- **Background:** `#F3F8FC` | **Card:** `#FFFFFF`
- **Sidebar:** `#063D3A` (Dark Teal)
- **Primary / Secondary:** `#087E83` / `#0EA5A4`
- **Text:** `#172B45` (Navy Typography) | **Border:** `#DFE8EE`

### 2. Theme 02 — Hybrid Aurora (Green + Blue) ⭐ Best of Both
- Combines deep emerald and ocean dark surfaces with turquoise glows and aurora atmospheric lighting.
- **Emerald Palette:** `#051F20`, `#0B2B26`, `#163832`, `#235347`, `#8EB69B`, `#DAF1DE`
- **Ocean Palette:** `#05161A`, `#072E33`, `#0C7075`, `#0F969C`, `#6DA5C0`, `#294D61`
- Frosted glassmorphism cards (`backdrop-blur-xl`), neon glowing borders, and floating navigation.

---

## 🚀 Key Functional Modules

### 1. Student Lifecycle Management
- **5-Step Comprehensive Admission Form:** Basic Info, Academic Allocation, Contact Details, Financial Heads, and Remarks.
- **10-Tab Rich Student Profile (Matching Reference Screenshots):**
  - Personal Information & Guardian details
  - Academic session, Class 10 (A), Roll 024
  - Printable **ID Card** with barcodes and principal signature
  - Printable **Academic Progress Report Card** with subject-wise grades & GPA 5.00
  - Printable **Fee Money Receipt** with BDT (৳) breakdown
  - Printable **Testimonial & Character Certificate**
  - Instant Profile Editor and Soft Archive preservation.

### 2. Fees & Financial Operations
- **Dynamic Fee Structures:** Configurable by academic session, class level, and payment frequency.
- **Quick Fee Collection Counter:** Instant entry, multiple modes (Cash, Bank Transfer, Online, bKash/Nagad MFS), real-time balance adjustment.
- **Fee Defaulters & WhatsApp Notification:** Single-click customized WhatsApp reminder dispatches.
- **Audited Payment Reversal Trail:** Prevention of silent ledger deletions.

### 3. Academics, Attendance & Examination Hub
- **Student & Staff Attendance:** Date/Class/Section filtering, one-click *"Mark All Present"* toggle, duplicate prevention.
- **Marks Entry & Result Processing:** Automated calculation of Total Marks, Percentage, Grade (A+, A, etc.), and GPA.
- **Examination Schedules & Timetables:** Board and term assessment trackers.

### 4. Staff & Payroll Management
- Employee HR directory with designations and departments.
- Configurable salary structures: Basic Pay + Allowances - Deductions.
- One-click monthly institutional payroll disbursement and printable payslips.

### 5. Institutional Finance & General Ledger
- Income & Expense vouchers with category-wise tracking.
- Reconciled against fee collections to prevent double counting.

### 6. Settings & Personalization
- Configurable School Name, Crest, Address, and Contacts.
- Academic Session manager (`2027-28`, `2026-27`, `2025-26`).
- Instant theme selector and language localization.

---

## 🗄️ Database Architecture (PostgreSQL / Supabase)

The complete SQL schema is located at `lib/database/schema.sql` and includes:
- `schools`, `campuses`, `academic_sessions`, `classes`, `sections`
- `students`, `student_guardians`, `student_enrollments`, `admission_enquiries`, `admission_applications`
- `subjects`, `class_subjects`, `teacher_assignments`, `student_attendance`, `staff_attendance`
- `fee_categories`, `fee_structures`, `student_fee_assignments`, `fee_invoices`, `fee_payments`, `payment_reversals`
- `exams`, `exam_schedules`, `exam_marks`, `grading_scales`
- `staff`, `leave_requests`, `salary_structures`, `payroll_records`
- `income_records`, `expense_records`, `notices`, `audit_logs`, `user_preferences`

---

## 🛠️ Tech Stack

- **Framework:** [Next.js 14 (App Router)](https://nextjs.org)
- **Language:** TypeScript (Strict Mode)
- **Styling:** [Tailwind CSS](https://tailwindcss.com) + Custom CSS Theme Tokens
- **Icons:** [Lucide React](https://lucide.dev)
- **Animations:** [Framer Motion](https://www.framer.com/motion/)
- **Document & Print Generation:** Native Browser Print Engine + HTML2Canvas / JSPDF
- **Database:** Supabase PostgreSQL

---

## 💻 Getting Started Locally

```bash
# Clone the repository
git clone https://github.com/gitwithmasum/Aurora-Pathshala.git

# Navigate to project folder
cd Aurora-Pathshala

# Install dependencies
npm install

# Start local development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 📜 License
Developed with excellence for Dream Valley Public School. All rights reserved.
