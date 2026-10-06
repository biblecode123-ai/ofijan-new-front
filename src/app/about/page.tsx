import AboutPage from "@shared/pages/AboutPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About Us | Ofijan",
  description: "Learn about Ofijan - Ethiopia's Ultimate Online Exam Bank and our mission.", 
};

export default function About() {
  return <AboutPage />;
}
