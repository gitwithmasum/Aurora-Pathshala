import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Terms of Service — Aurora Pathshala',
  description:
    'Terms of Service governing access to and use of the Aurora Pathshala School Management Operating System.',
};

export default function TermsOfServicePage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#05161A] via-[#072E33] to-[#051F20] text-slate-100 py-10 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">
        {/* Top Bar */}
        <div className="flex items-center justify-between gap-4 mb-8">
          <Link
            href="/"
            className="inline-flex items-center gap-3 group"
          >
            <img
              src="/icon.png"
              alt="Aurora Pathshala"
              className="w-10 h-10 rounded-xl border border-teal-400/30 shadow-md"
            />
            <div>
              <p className="text-sm font-extrabold tracking-tight text-white group-hover:text-teal-300 transition-colors">
                Aurora Pathshala
              </p>
              <p className="text-[11px] text-teal-200/70">
                School Management Operating System
              </p>
            </div>
          </Link>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <Link
              href="/privacy"
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-full bg-[#0F969C] hover:bg-[#0C7075] text-white transition-colors"
            >
              Back to App
            </Link>
          </div>
        </div>

        {/* Terms Card */}
        <article className="rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-xl p-6 sm:p-10 shadow-2xl space-y-6">
          <header className="border-b border-white/10 pb-5">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-400/30 mb-3">
              Platform Agreement
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Terms of Service
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              Effective Date: December 10, 2026 &bull; Platform: Aurora Pathshala (
              <span className="text-teal-300">aurora-pathshala.vercel.app</span>)
            </p>
          </header>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">1. Acceptance of Terms</h2>
            <p>
              By accessing or using Aurora Pathshala (&ldquo;the Platform&rdquo;), you agree to be
              bound by these Terms of Service and our{' '}
              <Link href="/privacy" className="text-teal-300 underline hover:text-white">
                Privacy Policy
              </Link>
              . If you are using the Platform on behalf of a school or educational institution, you
              represent that you are authorized to accept these terms on its behalf.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">2. Authorized Use &amp; Accounts</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                Users must sign in using authorized credentials (including Google Sign-In or
                school-issued portal credentials) and keep their login access secure.
              </li>
              <li>
                School administrators are responsible for assigning appropriate roles (Admin,
                Principal, Teacher, Accountant, Front Desk, Student) and revoking access when staff
                or students leave.
              </li>
              <li>
                You agree not to attempt unauthorized access, reverse engineering, or disruption of
                other institutions&apos; workspaces.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">3. Institutional Data Ownership</h2>
            <p>
              Each school retains full ownership of all student, staff, attendance, academic, and
              financial records entered into Aurora Pathshala. We process this data solely to
              provide and maintain the Platform&apos;s features, exports, and backups.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">4. Financial &amp; Academic Records</h2>
            <p>
              Aurora Pathshala provides tools for fee collection, receipt printing, attendance
              registers, and result calculation. Schools remain responsible for verifying official
              accounting entries, receipts, and published academic transcripts.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">5. Service Availability &amp; Updates</h2>
            <p>
              We continuously improve Aurora Pathshala and strive for high availability, but
              uninterrupted uptime is not guaranteed. Scheduled maintenance or updates may
              occasionally occur.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">6. Contact</h2>
            <p>
              For support, licensing, or legal inquiries regarding Aurora Pathshala, contact{' '}
              <a
                href="mailto:sciencefiction844@gmail.com"
                className="text-teal-300 underline hover:text-white"
              >
                sciencefiction844@gmail.com
              </a>
              .
            </p>
          </section>
        </article>
      </div>
    </main>
  );
}
