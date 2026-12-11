import { logoutAction } from "@/lib/actions/auth";
import { requireSession } from "@/lib/auth";
import { DashboardShell } from "@/components/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireSession();

  return (
    <DashboardShell
      session={{
        name: session.name,
        email: session.email,
        role: session.role,
        rt: session.rt,
        rw: session.rw,
      }}
      logoutAction={logoutAction}
    >
      {children}
    </DashboardShell>
  );
}
