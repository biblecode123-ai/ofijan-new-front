import { noIndexMetadata } from "@shared/lib/seo";
import ForgotPasswordPage from "@shared/pages/ForgotPasswordPage";
import { Metadata } from "next";

export const metadata: Metadata = noIndexMetadata("Reset Password", "Reset your Ofijan account password.");

export default function ForgotPassword() {
  return <ForgotPasswordPage />;
}