import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Privacy Policy — Aurora Pathshala',
  description:
    'Privacy Policy for Aurora Pathshala School Management Operating System, including Google Sign-In and institutional data protection practices.',
};

export default function PrivacyPolicyPage() {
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
              href="/terms"
              className="px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-slate-200 hover:bg-white/10 transition-colors"
            >
              Terms of Service
            </Link>
            <Link
              href="/"
              className="px-3.5 py-1.5 rounded-full bg-[#0F969C] hover:bg-[#0C7075] text-white transition-colors"
            >
              Back to App
            </Link>
          </div>
        </div>

        {/* Policy Card */}
        <article className="rounded-3xl border border-white/15 bg-white/[0.04] backdrop-blur-xl p-6 sm:p-10 shadow-2xl space-y-6">
          <header className="border-b border-white/10 pb-5">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold bg-teal-500/15 text-teal-300 border border-teal-400/30 mb-3">
              Legal &amp; Data Protection
            </span>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              Privacy Policy
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              Effective Date: December 10, 2026 &bull; Platform: Aurora Pathshala (
              <span className="text-teal-300">aurora-pathshala.vercel.app</span>)
            </p>
          </header>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">1. Introduction</h2>
            <p>
              Aurora Pathshala (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;the Platform&rdquo;)
              is a cloud-based School Management Operating System designed for schools,
              administrators, teachers, accountants, staff, parents, and students. This Privacy
              Policy explains what information we collect, how we use and safeguard it, and your
              rights regarding your personal data.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">2. Information We Collect</h2>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>
                <strong className="text-white">Google Account Information (Google Sign-In):</strong>{' '}
                When you sign in with Google, we receive your basic profile details authorized by
                you — specifically your full name, email address, and profile avatar — strictly to
                authenticate your account and associate you with your authorized school workspace.
              </li>
              <li>
                <strong className="text-white">Institutional &amp; Academic Records:</strong>{' '}
                Information entered by authorized school personnel, such as student profiles,
                guardian contact numbers, attendance registers, examination marks, fee payment
                receipts, and staff records.
              </li>
              <li>
                <strong className="text-white">Operational &amp; Audit Logs:</strong> Role-based
                access timestamps, fee reversal audit reasons, and security events to maintain
                financial and academic integrity.
              </li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">3. How We Use Information</h2>
            <p>We use collected information solely to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-slate-300">
              <li>Authenticate users securely via Google OAuth and role-based access control.</li>
              <li>
                Operate school workflows including admissions, attendance tracking, fee collection,
                receipt generation, examination results, and reporting.
              </li>
              <li>Send official fee receipts, backup notifications, and staff invitations when requested by school administrators.</li>
              <li>Protect platform security, prevent unauthorized access, and maintain audit trails.</li>
            </ul>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">
              4. Google User Data &amp; Limited Use Compliance
            </h2>
            <p>
              Aurora Pathshala&apos;s use of information received from Google APIs adheres to the{' '}
              <strong className="text-white">Google API Services User Data Policy</strong>,
              including the Limited Use requirements. We do <strong className="text-white">not</strong>{' '}
              sell, rent, or transfer Google user data to third parties, advertising networks, or
              data brokers, and we never use Google profile data for targeted advertising.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">5. Data Storage &amp; Security</h2>
            <p>
              All institutional data is transmitted over encrypted HTTPS/TLS connections and stored
              in isolated cloud infrastructure powered by Supabase with row-level access controls,
              role-based permissions, and institutional data separation.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">6. Data Retention &amp; Deletion</h2>
            <p>
              We retain account and institutional records only as long as your school workspace
              remains active or as required by educational regulations. School administrators or
              users may request account removal or data deletion at any time by contacting our
              support email below.
            </p>
          </section>

          <section className="space-y-2.5 text-sm leading-relaxed text-slate-200">
            <h2 className="text-base font-bold text-white">7. Contact Us</h2>
            <p>
              If you have any questions about this Privacy Policy or wish to request data access or
              deletion, please contact:
            </p>
            <div className="rounded-2xl border border-teal-400/25 bg-teal-500/10 px-4 py-3 text-xs text-teal-100 space-y-1">
              <p>
                <strong>Aurora Pathshala Support</strong>
              </p>
              <p>
                Email:{' '}
                <a
                  href="mailto:sciencefiction844@gmail.com"
                  className="text-teal-300 underline hover:text-white"
                >
                  sciencefiction844@gmail.com
                </a>
              </p>
              <p>
                Website:{' '}
                <a
                  href="https://aurora-pathshala.vercel.app"
                  className="text-teal-300 underline hover:text-white"
                >
                  https://aurora-pathshala.vercel.app
                </a>
              </p>
            </div>
          </section>
        </article>
      </div>
    </main>
  );
}
