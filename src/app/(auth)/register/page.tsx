import type { Metadata } from "next";
import Link from "next/link";
import { FadeIn } from "@/components/motion";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = {
  title: "Daftar",
};

export default function RegisterPage() {
  return (
    <div>
      <FadeIn>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-950">
          Buat akun warga
        </h1>
        <p className="mt-1.5 text-sm text-zinc-500">
          Daftarkan diri Anda untuk mengakses layanan administrasi warga.
        </p>
      </FadeIn>

      <RegisterForm />

      <FadeIn delay={0.28}>
        <p className="mt-6 text-center text-sm text-zinc-500">
          Sudah punya akun?{" "}
          <Link
            href="/login"
            className="font-medium text-primary underline-offset-4 transition-colors hover:text-blue-800 hover:underline"
          >
            Masuk di sini
          </Link>
        </p>
      </FadeIn>
    </div>
  );
}
