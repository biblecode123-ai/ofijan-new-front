import { buildPageMetadata } from "@shared/lib/seo";
import AboutPage from "@shared/pages/AboutPage";
import { Metadata } from "next";

export const metadata: Metadata = buildPageMetadata({
  title: "About Ofijan: Ethiopian Exit Exam and NGAT Practice",
  description:
    "Ofijan is an Ethiopian online exam preparation platform for the university exit exam, practised by department, and the NGAT (GAT), with past and model questions, answers, explanations and timed mock exams.",
  path: "/about",
});

export default function About() {
  return <AboutPage />;
}
