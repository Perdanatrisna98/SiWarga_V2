"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronRight,
  LogOut,
  Search,
  User as UserIcon,
} from "lucide-react";
import { Icon, type IconName } from "@/components/icons";
import { Logo } from "@/components/logo";
import { SidebarActivePill } from "@/components/motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { ROLE_META, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

type NavItem = {
  title: string;
  href: string;
  icon: IconName;
  exact?: boolean;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

type ShellSession = {
  name: string;
  email: string;
  role: Role;
  rt: string | null;
  rw: string | null;
};

function getModuleGroup(role: Role, title: string) {
  if (title === "Profil Saya") return "Akun";
  if (role === "admin") {
    if (["Keuangan & Iuran", "Pemantauan CCTV"].includes(title)) return "Operasional";
    if (
      [
        "Layanan Surat Digital",
        "Verifikasi Pengajuan Surat",
        "Laporan & Eskalasi",
      ].includes(title)
    ) {
      return "Layanan warga";
    }
    return "Informasi lingkungan";
  }

  if (role === "rt" || role === "rw") {
    if (title.startsWith("Data Warga") || title.startsWith("Data RT")) {
      return "Data wilayah";
    }
    if (title === "Keuangan & Iuran") return "Keuangan";
    if (
      [
        "Layanan Surat Digital",
        "Verifikasi Pengajuan Surat",
        "Tindak Lanjut & Eskalasi",
      ].includes(title)
    ) {
      return "Layanan warga";
    }
    return "Informasi & keamanan";
  }

  if (title === "Iuran Saya") return "Keuangan";
  if (["Layanan Surat Digital", "Layanan Warga"].includes(title)) {
    return "Layanan warga";
  }
  return "Informasi lingkungan";
}

function buildNavGroups(role: Role): NavGroup[] {
  const meta = ROLE_META[role];
  const groups: NavGroup[] = [
    {
      label: "Utama",
      items: [
        {
          title: "Dashboard",
          href: `/dashboard/${role}`,
          icon: "grid",
          exact: true,
        },
      ],
    },
  ];

  if (role === "admin") {
    groups.push({
      label: "Data warga & pengurus",
      items: [
        { title: "Data RT", href: "/dashboard/admin/rt", icon: "home" },
        { title: "Data RW", href: "/dashboard/admin/rw", icon: "building" },
        { title: "Data Warga", href: "/dashboard/admin/warga", icon: "users" },
        { title: "Data User", href: "/dashboard/admin/pengguna", icon: "user" },
      ],
    });
  }

  const grouped = new Map<string, NavItem[]>();
  for (const mod of meta.modules) {
    if (!mod.href) continue;
    const label = getModuleGroup(role, mod.title);
    const list = grouped.get(label) ?? [];
    list.push({
      title: mod.title,
      href: mod.href,
      icon: mod.icon,
    });
    grouped.set(label, list);
  }

  for (const [label, items] of grouped.entries()) {
    groups.push({ label, items });
  }

  return groups;
}

const SEGMENT_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  warga: "Data Warga",
  rt: "Data RT",
  rw: "Data RW",
  pengguna: "Data User",
  keuangan: "Keuangan & Kas",
  iuran: "Iuran Warga",
  jenis: "Jenis Iuran",
  generate: "Buat Tagihan",
  bayar: "Pembayaran",
  verifikasi: "Verifikasi",
  kuitansi: "Kuitansi",
  layanan: "Layanan Surat",
  "verifikasi-surat": "Verifikasi Surat",
  laporan: "Laporan & Eskalasi",
  informasi: "Informasi & Galeri",
  cctv: "Pemantauan CCTV",
  history: "Riwayat Rekaman",
  profil: "Profil Saya",
  baru: "Tambah Baru",
  edit: "Edit",
  keluarga: "Kartu Keluarga",
};

function getBreadcrumbs(pathname: string, role: Role) {
  const dashboardHref = `/dashboard/${role}`;
  if (pathname === dashboardHref) {
    return [{ label: "Dashboard", href: dashboardHref }];
  }

  const parts = pathname.split("/").filter(Boolean);
  const crumbs: { label: string; href: string }[] = [
    { label: "Dashboard", href: dashboardHref },
  ];

  // Skip "dashboard" and role segment (unless it's /dashboard/warga/iuran)
  const rest = parts.slice(2);
  let acc = dashboardHref;
  for (const seg of rest) {
    acc += `/${seg}`;
    const isNumericId = /^\d+$/.test(seg);
    const segmentLabel =
      seg === "laporan"
        ? role === "warga"
          ? "Layanan Warga"
          : role === "admin"
            ? "Laporan & Eskalasi"
            : "Tindak Lanjut & Eskalasi"
        : SEGMENT_LABELS[seg] ?? seg;
    crumbs.push({
      label: isNumericId ? `#${seg}` : segmentLabel,
      href: acc,
    });
  }

  return crumbs;
}

function SidebarInner({
  session,
  groups,
  logoutAction,
}: {
  session: ShellSession;
  groups: NavGroup[];
  logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const collapsed = state === "collapsed" && !isMobile;
  const meta = ROLE_META[session.role];
  const initial = session.name.trim().charAt(0).toUpperCase() || "S";
  const dashboardHref = `/dashboard/${session.role}`;

  function isItemActive(item: NavItem) {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  }

  return (
    <>
      <SidebarHeader className="border-b border-zinc-200/80 px-3 py-3">
        <div
          className={cn(
            "flex items-center",
            collapsed ? "justify-center" : "justify-between px-1",
          )}
        >
          <Logo href={dashboardHref} compact={collapsed} subtitle={!collapsed} />
        </div>
      </SidebarHeader>

      <SidebarContent>
        {groups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarMenu>
              {group.items.map((item) => {
                const active = isItemActive(item);
                return (
                  <SidebarMenuItem key={item.href}>
                    {active && <SidebarActivePill />}
                    <SidebarMenuButton
                      asChild
                      isActive={active}
                      tooltip={item.title}
                    >
                      <Link
                        href={item.href}
                        onClick={() => {
                          if (isMobile) setOpenMobile(false);
                        }}
                        aria-current={active ? "page" : undefined}
                      >
                        <Icon
                          name={item.icon}
                          className={cn(
                            "relative z-10 h-4 w-4 shrink-0 transition-colors",
                            active ? "text-primary" : "text-zinc-500",
                          )}
                        />
                        {!collapsed && (
                          <span className="relative z-10 truncate">
                            {item.title}
                          </span>
                        )}
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className="border-t border-zinc-200/80">
        <div
          className={cn(
            "flex items-center gap-2.5 rounded-xl border border-zinc-200 bg-white p-2.5",
            collapsed && "justify-center p-2",
          )}
        >
          <Avatar className="h-8 w-8 shrink-0">
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
          {!collapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-950">
                {session.name}
              </p>
              <p className="truncate text-[11px] text-zinc-500">
                {session.role !== "admin" && session.rw
                  ? session.rt
                    ? `RW ${session.rw} / RT ${session.rt}`
                    : `RW ${session.rw}`
                  : meta.label}
              </p>
            </div>
          )}
          {!collapsed && (
            <form action={logoutAction}>
              <Button
                type="submit"
                variant="ghost"
                size="icon-sm"
                title="Keluar"
                aria-label="Keluar"
                className="text-zinc-500 hover:bg-red-50 hover:text-red-600"
              >
                <LogOut className="h-4 w-4" />
              </Button>
            </form>
          )}
        </div>
      </SidebarFooter>
    </>
  );
}

export function DashboardShell({
  session,
  logoutAction,
  children,
}: {
  session: ShellSession;
  logoutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [commandOpen, setCommandOpen] = React.useState(false);

  const groups = React.useMemo(() => buildNavGroups(session.role), [session.role]);
  const breadcrumbs = React.useMemo(
    () => getBreadcrumbs(pathname, session.role),
    [pathname, session.role],
  );

  const meta = ROLE_META[session.role];
  const initial = session.name.trim().charAt(0).toUpperCase() || "S";

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarInner
          session={session}
          groups={groups}
          logoutAction={logoutAction}
        />
      </Sidebar>

      <SidebarInset>
        <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-zinc-200 bg-white/90 px-4 backdrop-blur lg:rounded-t-2xl lg:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <SidebarTrigger />
            <Separator orientation="vertical" className="h-4" />
            <nav
              aria-label="Breadcrumb"
              className="flex min-w-0 items-center gap-1.5 text-sm"
            >
              {breadcrumbs.map((crumb, idx) => {
                const isLast = idx === breadcrumbs.length - 1;
                return (
                  <React.Fragment key={crumb.href}>
                    {idx > 0 && (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                    )}
                    {isLast ? (
                      <span className="truncate font-medium text-zinc-950">
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="truncate text-zinc-500 transition-colors hover:text-zinc-950"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </React.Fragment>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setCommandOpen(true)}
              className="h-9 gap-2 border-zinc-200 bg-zinc-50/70 px-2.5 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 sm:w-52 sm:justify-between"
            >
              <span className="flex items-center gap-2">
                <Search className="h-3.5 w-3.5" />
                <span className="hidden text-xs sm:inline">Cari menu...</span>
              </span>
              <kbd className="hidden rounded border border-zinc-200 bg-white px-1.5 py-0.5 font-mono text-[10px] font-medium text-zinc-500 sm:inline">
                Ctrl K
              </kbd>
            </Button>

            <Badge variant="default" className="hidden md:inline-flex">
              {meta.shortLabel}
            </Badge>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full p-0.5 transition-colors hover:bg-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Menu pengguna"
                >
                  <Avatar className="h-8 w-8">
                    <AvatarFallback>{initial}</AvatarFallback>
                  </Avatar>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-0.5">
                    <p className="truncate text-sm font-medium text-zinc-950">
                      {session.name}
                    </p>
                    <p className="truncate text-xs text-zinc-500">
                      {session.email}
                    </p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {session.role !== "admin" && (
                  <DropdownMenuItem asChild>
                    <Link href={`/dashboard/${session.role}/profil`}>
                      <UserIcon className="h-4 w-4 text-zinc-500" />
                      Profil saya
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                  <form action={logoutAction} className="w-full">
                    <button
                      type="submit"
                      className="flex w-full items-center gap-2 text-left text-red-600"
                    >
                      <LogOut className="h-4 w-4" />
                      Keluar
                    </button>
                  </form>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </SidebarInset>

      <CommandDialog open={commandOpen} onOpenChange={setCommandOpen}>
        <CommandInput placeholder="Ketik nama menu atau modul..." />
        <CommandList>
          <CommandEmpty>Menu tidak ditemukan.</CommandEmpty>
          {groups.map((group, index) => (
            <React.Fragment key={group.label}>
              {index > 0 && <CommandSeparator />}
              <CommandGroup heading={group.label}>
                {group.items.map((item) => (
                  <CommandItem
                    key={item.href}
                    value={`${item.title} ${group.label}`}
                    onSelect={() => {
                      setCommandOpen(false);
                      router.push(item.href);
                    }}
                  >
                    <Icon name={item.icon} className="h-4 w-4 text-zinc-500" />
                    <span>{item.title}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            </React.Fragment>
          ))}
        </CommandList>
      </CommandDialog>
    </SidebarProvider>
  );
}
