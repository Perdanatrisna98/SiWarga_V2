import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

type LogoProps = {
  href?: string;
  compact?: boolean;
  subtitle?: boolean;
  large?: boolean;
  className?: string;
};

export function Logo({
  href = "/",
  compact = false,
  subtitle = true,
  large = false,
  className,
}: LogoProps) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        className,
      )}
    >
      <span className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-200 bg-white p-1">
          <Image
            src="/image/logo.png"
            alt="Logo SIWARGA"
            width={28}
            height={28}
            priority
            className="h-full w-full object-contain"
          />
        </span>
        {!compact && (
          <span className="min-w-0">
            <span
              className={
                large
                  ? "block text-2xl font-bold leading-none tracking-tight text-zinc-950"
                  : "block text-sm font-bold leading-none tracking-tight text-zinc-950"
              }
            >
              SIWARGA
            </span>
            {subtitle && (
              <span className="mt-1 block truncate text-[11px] font-medium leading-none text-zinc-500">
                Administrasi Warga
              </span>
            )}
          </span>
        )}
      </span>
    </Link>
  );
}

export function LogoLight({
  compact = false,
  subtitle = true,
}: {
  compact?: boolean;
  subtitle?: boolean;
}) {
  return (
    <span className="flex items-center gap-2.5">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-zinc-800 bg-white p-1">
        <Image
          src="/image/logo.png"
          alt="Logo SIWARGA"
          width={28}
          height={28}
          className="h-full w-full object-contain"
        />
      </span>
      {!compact && (
        <span className="min-w-0">
          <span className="block text-sm font-bold leading-none tracking-tight text-white">
            SIWARGA
          </span>
          {subtitle && (
            <span className="mt-1 block truncate text-[11px] font-medium leading-none text-zinc-400">
              Sistem Informasi Administrasi Warga
            </span>
          )}
        </span>
      )}
    </span>
  );
}
