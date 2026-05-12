import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { getUserBySessionToken, SESSION_COOKIE_NAME } from "@shared/lib/auth/server";

export default async function StudentProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    redirect("/login");
  }

  const user = await getUserBySessionToken(token);

  if (!user) {
    redirect("/login");
  }

  return <>{children}</>;
}
