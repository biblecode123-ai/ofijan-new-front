import ForgotPasswordPage from "@shared/pages/ForgotPasswordPage";
import { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password | Ofijan",
  description: "Reset your Ofijan account password to regain access to your learning materials.",
};

export default function ForgotPassword() {
  return <ForgotPasswordPage />;
}