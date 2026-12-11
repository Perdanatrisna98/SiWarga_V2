import { redirect } from "next/navigation";
import { requireSession } from "./auth";

/** Admin mengelola pengurus; RW hanya boleh melihat pengurus RT di RW sendiri. */
export async function requireUserManager(
  roleParam: string,
  category?: "rt" | "rw",
) {
  const session = await requireSession();

  const isAdminManager = session.role === "admin" && roleParam === "admin";
  const isRwReadOnly =
    session.role === "rw" && roleParam === "rw" && category === "rt";

  if (!isAdminManager && !isRwReadOnly) {
    redirect(`/dashboard/${session.role}`);
  }

  return session;
}
