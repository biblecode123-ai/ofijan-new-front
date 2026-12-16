import Link from 'next/link';
import { Trophy, Shield, Lock, Eye, FileText, Cookie } from 'lucide-react';

export default function PrivacyPage() {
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
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4">Privacy Policy</h1>
          <p className="text-gray-500 font-medium">Last updated: 16 December 2026</p>
        </div>

        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
          <div className="prose prose-gray max-w-none">
            <p className="text-gray-600 mb-8">
              This Privacy Policy describes how Ofijan (&quot;we,&quot; &quot;us,&quot; or &quot;our&quot;) collects, uses, and discloses your personal information when you use our exam practice platform for the Ethiopian university exit exam and the NGAT (the &quot;Service&quot;).
            </p>

            <div className="space-y-8">
              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Lock className="w-5 h-5 text-[#594fb6]" />
                  Information We Collect
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li><strong>Personal Information:</strong> When you create an account, we collect your name, email address, and other information you provide.</li>
                  <li><strong>Usage Information:</strong> We automatically collect information about how you use the Service, including your interactions with exams and other features.</li>
                  <li><strong>Device Information:</strong> We may collect information about the device you use to access the Service, including your IP address, browser type, and operating system.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Eye className="w-5 h-5 text-[#594fb6]" />
                  How We Use Your Information
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>To provide, maintain, and improve the Service.</li>
                  <li>To communicate with you about updates, promotions, and other information related to the Service.</li>
                  <li>To personalize your experience and tailor content to your preferences.</li>
                  <li>To detect, prevent, and address technical issues and security concerns.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#594fb6]" />
                  Data Sharing and Disclosure
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>We may share your personal information with third-party service providers who assist us in operating the Service and conducting our business.</li>
                  <li>We may disclose your information if required by law or in response to a valid legal request.</li>
                  <li>We will never sell your personal information to third parties for their marketing purposes without your explicit consent.</li>
                </ul>
              </section>

              <section id="cookies">
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Cookie className="w-5 h-5 text-[#594fb6]" />
                  Cookies, Analytics and Advertising
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li><strong>Google Analytics:</strong> We use Google Analytics to collect usage statistics, such as which pages are visited, so we can understand how the Service is used and improve it. Google Analytics uses cookies to do this.</li>
                  <li><strong>Google AdSense:</strong> We use Google AdSense to show ads on parts of the Service. Google AdSense uses cookies.</li>
                  <li>Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google&apos;s use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the Internet.</li>
                  <li>You can opt out of personalised advertising by visiting Google&apos;s <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer" className="text-[#594fb6] font-medium">Ads Settings</a>. You can learn more about how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer" className="text-[#594fb6] font-medium">policies.google.com/technologies/ads</a>.</li>
                  <li>Premium members are not shown ads.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <Shield className="w-5 h-5 text-[#594fb6]" />
                  Data Security
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>We take reasonable measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction.</li>
                  <li>However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#594fb6]" />
                  Your Choices
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>You can review and update your account information at any time through your account settings.</li>
                  <li>You can opt out of receiving promotional emails by following the unsubscribe instructions in those emails.</li>
                  <li>You can request the deletion of your account and associated data by contacting us at <a href="mailto:simemillion@gmail.com" className="text-[#594fb6] font-medium">simemillion@gmail.com</a>.</li>
                </ul>
              </section>

              <section>
                <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
                  <FileText className="w-5 h-5 text-[#594fb6]" />
                  Changes to This Policy
                </h2>
                <ul className="text-gray-600 space-y-2">
                  <li>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.</li>
                  <li>We will let you know via email and/or a prominent notice on the Service prior to the change becoming effective and update the &quot;Last updated&quot; date at the top of this policy.</li>
                </ul>
              </section>
            </div>

            <div className="mt-12 pt-8 border-t border-gray-100">
              <p className="text-gray-600">
                If you have any questions about this Privacy Policy, please contact us at <a href="mailto:simemillion@gmail.com" className="text-[#594fb6] font-medium">simemillion@gmail.com</a>.
              </p>
              <p className="text-gray-500 mt-4">Thank you for trusting Ofijan with your information.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
