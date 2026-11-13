import AboutPage from "@shared/pages/AboutPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "About OFIJANA | Software Development and Digital Innovation",
  description: "Learn about OFIJANA, our three-person technology team, software development services, technology expertise, and educational product Ofijan Exams — Your Exam Companion.", 
};

export default function About() {
  return <AboutPage />;
}
