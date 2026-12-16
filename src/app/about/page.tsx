import { buildPageMetadata } from "@shared/lib/seo";
import AboutPage from "@shared/pages/AboutPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "About OFIJANA: Software Development and Ofijan Exams",
  description: "Meet OFIJANA, the Ethiopian technology team behind Ofijan Exams, and learn about our software development services and how we help students prepare for national exams.",
  path: "/about",
});

export default function About() {
  return <AboutPage />;
}
