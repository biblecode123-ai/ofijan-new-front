import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from "react";
import LoginPage from "@shared/pages/LoginPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Log In",
  description: "Log in to Ofijan to continue practising exit exam, GAT and Grade 12 questions and track your progress.",
  path: "/login",
  noIndex: true,
});

export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}
