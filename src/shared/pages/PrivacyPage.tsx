import { ShieldCheck } from "lucide-react";
import LegalDocumentLayout, { type LegalSection } from "@shared/components/legal/LegalDocumentLayout";

const sections: LegalSection[] = [
  {
    id: "information-we-collect",
    title: "Information We Collect",
    content: (
      <ul>
        <li><strong>Personal Information:</strong> When you create an account, we collect your name, email address, and other information you provide.</li>
        <li><strong>Usage Information:</strong> We automatically collect information about how you use the Service, including your interactions with exams and other features.</li>
        <li><strong>Device Information:</strong> We may collect information about the device you use to access the Service, including your IP address, browser type, and operating system.</li>
      </ul>
    ),
  },
  {
    id: "how-we-use-information",
    title: "How We Use Your Information",
    content: (
      <ul>
        <li>To provide, maintain, and improve the Service.</li>
        <li>To communicate with you about updates, promotions, and other information related to the Service.</li>
        <li>To personalize your experience and tailor content to your preferences.</li>
        <li>To detect, prevent, and address technical issues and security concerns.</li>
      </ul>
    ),
  },
  {
    id: "data-sharing",
    title: "Data Sharing and Disclosure",
    content: (
      <ul>
        <li>We may share your personal information with third-party service providers who assist us in operating the Service and conducting our business.</li>
        <li>We may disclose your information if required by law or in response to a valid legal request.</li>
        <li>We will never sell your personal information to third parties for their marketing purposes without your explicit consent.</li>
      </ul>
    ),
  },
  {
    id: "cookies-analytics-advertising",
    title: "Cookies, Analytics and Advertising",
    content: (
      <ul>
        <li><strong>Google Analytics:</strong> We use Google Analytics to collect usage statistics, such as which pages are visited, so we can understand how the Service is used and improve it. Google Analytics uses cookies to do this.</li>
        <li><strong>Google AdSense:</strong> We use Google AdSense to show ads on parts of the Service. Google AdSense uses cookies.</li>
        <li>Third-party vendors, including Google, use cookies to serve ads based on your prior visits to this website or other websites. Google's use of advertising cookies enables it and its partners to serve ads to you based on your visits to this site and/or other sites on the Internet.</li>
        <li>You can opt out of personalised advertising by visiting Google's <a href="https://adssettings.google.com" target="_blank" rel="noopener noreferrer">Ads Settings</a>. You can learn more about how Google uses information from sites that use its services at <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">Google's advertising technologies policy</a>.</li>
        <li>Premium members are not shown ads.</li>
      </ul>
    ),
  },
  {
    id: "data-security",
    title: "Data Security",
    content: (
      <ul>
        <li>We take reasonable measures to protect your personal information from unauthorized access, alteration, disclosure, or destruction.</li>
        <li>However, no method of transmission over the Internet or electronic storage is 100% secure, and we cannot guarantee absolute security.</li>
      </ul>
    ),
  },
  {
    id: "your-choices",
    title: "Your Choices",
    content: (
      <ul>
        <li>You can review and update your account information at any time through your account settings.</li>
        <li>You can opt out of receiving promotional emails by following the unsubscribe instructions in those emails.</li>
        <li>You can request the deletion of your account and associated data by contacting us at <a href="mailto:simemillion@gmail.com">simemillion@gmail.com</a>.</li>
      </ul>
    ),
  },
  {
    id: "policy-changes",
    title: "Changes to This Policy",
    content: (
      <ul>
        <li>We may update this Privacy Policy from time to time. We will notify you of any changes by posting the new Privacy Policy on this page.</li>
        <li>We will let you know via email and/or a prominent notice on the Service prior to the change becoming effective and update the Last updated date at the top of this policy.</li>
      </ul>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <LegalDocumentLayout
      title="Privacy Policy"
      description="This Privacy Policy describes how Ofijan (we, us, or our) collects, uses, and discloses your personal information when you use our exam practice platform for the Ethiopian university Exit Exam and the NGAT (the Service)."
      lastUpdated="16 December 2026"
      icon={<ShieldCheck className="h-5 w-5" />}
      sections={sections}
      relatedHref="/terms"
      relatedLabel="Terms of Service"
      closingNote={
        <p>
          If you have questions about this Privacy Policy or how your information is handled, contact us at{" "}
          <a href="mailto:simemillion@gmail.com">simemillion@gmail.com</a>.
        </p>
      }
    />
  );
}
