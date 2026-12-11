import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { FadeIn } from "@/components/motion";
import { getSession } from "@/lib/auth";
import { VillageIllustration } from "./village-illustration";

export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  if (session) {
    redirect(`/dashboard/${session.role}`);
  }

  return (
    <main className="min-h-screen bg-[#f8fafc] px-5 py-8 font-sans text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto grid min-h-[calc(100vh-6rem)] w-full max-w-5xl items-center gap-12 lg:grid-cols-[1.08fr_0.92fr] lg:gap-16">
        <section className="mx-auto w-full max-w-xl">
          <FadeIn y={8}>
            <Logo subtitle={false} className="mb-7 gap-3 tracking-[0.14em]" />
          </FadeIn>

          <FadeIn delay={0.08} y={10}>
            <h1 className="max-w-lg text-4xl font-semibold leading-[1.04] tracking-[-0.04em] text-slate-950 sm:text-5xl">
              <span className="block">Layanan</span>
              <span className="block">Digital Warga</span>
            </h1>
            <p className="mt-4 max-w-lg text-sm leading-7 text-slate-500 sm:text-base">
              Urus surat, pantau informasi lingkungan, dan kelola iuran warga
              dalam satu layanan yang mudah diakses.
            </p>
          </FadeIn>

          <FadeIn delay={0.18} y={12} className="mt-5">
            <VillageIllustration />
          </FadeIn>
        </section>

        <section className="mx-auto w-full max-w-[440px]">
          <FadeIn y={14} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-[0_20px_60px_-38px_rgba(15,23,42,0.32)] sm:p-9">
            {children}
          </FadeIn>
          <p className="mt-6 text-center text-xs text-slate-400">
            &copy; {new Date().getFullYear()} SIWARGA · Layanan Digital Warga
          </p>
        </section>
      </div>
    </main>
  );
}
