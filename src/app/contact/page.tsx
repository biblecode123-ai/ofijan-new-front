import { buildPageMetadata } from "@shared/lib/seo";
import ContactPage from "@shared/pages/ContactPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us",
  description: "Contact the Ofijan team about exams, partnerships, schools and universities, or support. Email support@ofijan.com or send us a message.",
  path: "/contact",
});

export default function Contact() {
  return (
    <>
      <ContactPage />
      <section aria-labelledby="contact-guidance-heading" className="border-t border-line bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:px-8">
          <div>
            <p className="text-sm font-semibold text-primary">Contact and support</p>
            <h2 id="contact-guidance-heading" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
              How we can help
            </h2>
            <p className="mt-3 text-sm leading-6 text-ink-soft">
              Contact Ofijan about Exit Exam and NGAT (GAT) preparation, account support,
              exam-content corrections, or school and university partnerships.
              Messages can be sent to support@ofijan.com.
            </p>
          </div>
          <div className="grid gap-6 sm:grid-cols-2">
            <div>
              <h3 className="font-semibold text-ink">Exam and answer corrections</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Include the exam category, department, exam title and question number.
                If you are reporting an incorrect answer, share the source or reasoning
                that supports the correction so it can be reviewed.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">Account and payment support</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Describe what happened and include the email address used for the account.
                For a payment issue, include its transaction reference when available.
                Never send your password, one-time verification code or full card details.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">Schools and partnerships</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                For school or university collaboration, content partnerships or sponsorship
                enquiries, tell us which organisation you represent and what collaboration
                you would like to discuss.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-ink">What to expect</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                The support team usually responds within 24 hours. If the contact form
                cannot submit your message, use the direct email link on this page.
              </p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
