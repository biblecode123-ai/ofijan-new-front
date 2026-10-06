import { Suspense } from "react";
import LoginPage from "@shared/pages/LoginPage";

export default function Login() {
  return (
    <Suspense fallback={null}>
      <LoginPage />
    </Suspense>
  );
}
