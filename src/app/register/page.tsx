import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import RegisterPage from "@shared/pages/RegisterPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Create a Free Account",
  description: "Create a free Ofijan account to practise Ethiopian exit exam, GAT and Grade 12 questions and track your progress.",
  path: "/register",
  noIndex: true,
});

export default function Register() {
  return <RegisterPage />;
}
