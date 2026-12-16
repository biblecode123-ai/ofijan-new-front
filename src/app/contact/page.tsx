import { buildPageMetadata } from "@shared/lib/seo";
import ContactPage from "@shared/pages/ContactPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "Contact Us",
  description: "Contact the Ofijan team about exams, partnerships, schools and universities, or support. Email support@ofijan.com or send us a message.",
  path: "/contact",
});

export default function Contact() {
  return <ContactPage />;
}
