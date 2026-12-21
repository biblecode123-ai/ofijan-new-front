import { FileText, ShieldCheck } from "lucide-react";
import LegalDocumentLayout, { type LegalSection } from "@shared/components/legal/LegalDocumentLayout";

const sections: LegalSection[] = [
  {
    id: "use-of-service",
    title: "Use of Service",
    content: (
      <ul>
        <li>You agree to provide accurate and complete information when creating an account on the Service.</li>
        <li>You are responsible for maintaining the security of your account credentials and for all activities that occur under your account.</li>
      </ul>
    ),
  },
  {
    id: "user-conduct",
    title: "User Conduct",
    content: (
      <ul>
        <li>You agree to use the Service in compliance with all applicable laws and regulations.</li>
        <li>You may not use the Service for any illegal or unauthorized purpose.</li>
        <li>You may not attempt to gain unauthorized access to any portion or feature of the Service.</li>
      </ul>
    ),
  },
  {
    id: "intellectual-property",
    title: "Intellectual Property",
    content: (
      <ul>
        <li>All content and materials available on the Service, including but not limited to text, graphics, logos, images, and software, are the property of Ofijan or its licensors and are protected by copyright, trademark, and other intellectual property laws.</li>
        <li>You may not modify, reproduce, distribute, or create derivative works based on any content or materials from the Service without prior written consent from Ofijan.</li>
      </ul>
    ),
  },
  {
    id: "payments-refunds",
    title: "Payments and Refunds",
    content: (
      <ul>
        <li>Premium is paid in advance for the plan period shown at checkout.</li>
        <li>Payments for Premium are not refundable.</li>
      </ul>
    ),
  },
  {
    id: "privacy",
    title: "Privacy",
    content: (
      <p>
        Your use of the Service is subject to our Privacy Policy, which explains how we collect, use, and disclose your information. By using the Service, you consent to the collection, use, and disclosure of your information as described in the Privacy Policy. Read our{" "}
        <a href="/privacy">Privacy Policy</a> for more information.
      </p>
    ),
  },
  {
    id: "termination",
    title: "Termination",
    content: (
      <ul>
        <li>We reserve the right to suspend or terminate your access to the Service at any time without prior notice or liability for any reason, including but not limited to violation of these Terms.</li>
        <li>Upon termination, all provisions of these Terms which by their nature should survive termination, including but not limited to warranty disclaimers, indemnity, and limitations of liability, will survive.</li>
      </ul>
    ),
  },
  {
    id: "limitation-of-liability",
    title: "Limitation of Liability",
    content: (
      <ul>
        <li>In no event shall Ofijan, its officers, directors, employees, or agents, be liable to you for any direct, indirect, incidental, special, consequential, or punitive damages arising out of or in connection with your use of the Service or these Terms.</li>
        <li>We make no warranties or representations about the accuracy or completeness of the content or materials available on the Service, and disclaim all warranties and conditions with regard to such content and materials.</li>
      </ul>
    ),
  },
  {
    id: "changes-to-terms",
    title: "Changes to Terms",
    content: (
      <ul>
        <li>We reserve the right to update and modify these Terms at any time without prior notice. Any changes will be effective immediately upon posting.</li>
        <li>It is your responsibility to review these Terms periodically for changes. Your continued use of the Service following the posting of revised Terms constitutes your acceptance of such changes.</li>
      </ul>
    ),
  },
];

export default function TermsPage() {
  return (
    <LegalDocumentLayout
      title="Terms of Service"
      description="These Terms of Service (Terms) govern your use of Ofijan, an exam practice platform for the Ethiopian university Exit Exam and the NGAT (the Service). By accessing or using the Service, you agree to be bound by these Terms."
      lastUpdated="16 December 2026"
      icon={<FileText className="h-5 w-5" />}
      sections={sections}
      relatedHref="/privacy"
      relatedLabel="Privacy Policy"
      closingNote={
        <p>
          If you have any questions or concerns about these Terms, contact us at{" "}
          <a href="mailto:simemillion@gmail.com">simemillion@gmail.com</a>. Thank you for using Ofijan.
        </p>
      }
    />
  );
}
