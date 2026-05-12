import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import RegisterPage from "@shared/pages/RegisterPage";
import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@shared/lib/auth/server";

export default async function Register() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    const user = await getUserBySessionToken(token);
    if (user) {
      redirect("/student/dashboard");
    }
  }

  return <RegisterPage />;
}
