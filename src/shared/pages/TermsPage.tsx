import Link from 'next/link';
import { Trophy, FileText, Shield, Users, AlertCircle, CreditCard } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-white relative overflow-hidden font-sans">
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-48 -left-48 w-96 h-96 bg-[#594fb6]/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-48 -right-48 w-96 h-96 bg-[#594fb6]/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto px-4 py-20">
        <div className="text-center mb-12">
          <Link href="/" className="inline-flex items-center gap-3 group mb-8">
            <div className="w-12 h-12 bg-[#594fb6] rounded-2xl flex items-center justify-center shadow-lg">
              <Trophy className="w-7 h-7 text-white" />
            </div>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">Ofijan</span>
          </Link>
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Terms of Service</h1>
          <p className="text-gray-500 font-medium">Last updated: 16 December 2026</p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
          <div className="prose prose-gray max-w-none">
            <p className="text-gray-600 mb-8">
              These Terms of Service (&quot;Terms&quot;) govern your use of Ofijan, an exam practice platform for the Ethiopian university exit exam and the NGAT (the &quot;Service&quot;). By accessing or using the Service, you agree to be bound by these Terms.
            </p>

            <div className="space-y-8">
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#594fb6]" />
                  1. Use of Service
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>You agree to provide accurate and complete information when creating an account on the Service.</li>
                  <li>You are responsible for maintaining the security of your account credentials and for all activities that occur under your account.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Users className="w-5 h-5 text-[#594fb6]" />
                  2. User Conduct
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>You agree to use the Service in compliance with all applicable laws and regulations.</li>
                  <li>You may not use the Service for any illegal or unauthorized purpose.</li>
                  <li>You may not attempt to gain unauthorized access to any portion or feature of the Service.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#594fb6]" />
                  3. Intellectual Property
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>All content and materials available on the Service, including but not limited to text, graphics, logos, images, and software, are the property of Ofijan or its licensors and are protected by copyright, trademark, and other intellectual property laws.</li>
                  <li>You may not modify, reproduce, distribute, or create derivative works based on any content or materials from the Service without prior written consent from Ofijan.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#594fb6]" />
                  4. Payments and Refunds
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>Premium is paid in advance for the plan period shown at checkout.</li>
                  <li>Payments for Premium are not refundable.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#594fb6]" />
                  5. Privacy
                </h2>
                <p className="text-gray-600">
                  Your use of the Service is subject to our Privacy Policy, which explains how we collect, use, and disclose your information. By using the Service, you consent to the collection, use, and disclosure of your information as described in the Privacy Policy.
                </p>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#594fb6]" />
                  6. Termination
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>We reserve the right to suspend or terminate your access to the Service at any time without prior notice or liability for any reason, including but not limited to violation of these Terms.</li>
                  <li>Upon termination, all provisions of these Terms which by their nature should survive termination, including but not limited to warranty disclaimers, indemnity, and limitations of liability, will survive.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#594fb6]" />
                  7. Limitation of Liability
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>In no event shall Ofijan, its officers, directors, employees, or agents, be liable to you for any direct, indirect, incidental, special, consequential, or punitive damages arising out of or in connection with your use of the Service or these Terms.</li>
                  <li>We make no warranties or representations about the accuracy or completeness of the content or materials available on the Service, and disclaim all warranties and conditions with regard to such content and materials.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <AlertCircle className="w-5 h-5 text-[#594fb6]" />
                  8. Changes to Terms
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>We reserve the right to update and modify these Terms at any time without prior notice. Any changes will be effective immediately upon posting.</li>
                  <li>It is your responsibility to review these Terms periodically for changes. Your continued use of the Service following the posting of revised Terms constitutes your acceptance of such changes.</li>
                </ul>
              </section>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-100 space-y-4">
              <p className="text-gray-600">
                If you have any questions or concerns about these Terms, please contact us at <a href="mailto:simemillion@gmail.com" className="text-[#594fb6] font-medium">simemillion@gmail.com</a>.
              </p>
              <p className="text-gray-500 text-sm">Last updated: 16 December 2026</p>
              <p className="text-gray-500">Thank you for using our Service.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
