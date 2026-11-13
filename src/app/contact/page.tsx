import ContactPage from "@shared/pages/ContactPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us | Ofijan",
  description: "Get in touch with Ofijan — Ethiopia's online exam platform. Send us a message about exams, partnerships, or support.",
};

export default function Contact() {
  return <ContactPage />;
}
