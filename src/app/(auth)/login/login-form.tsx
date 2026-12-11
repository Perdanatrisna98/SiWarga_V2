"use client";

import { useActionState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, Loader2, Mail } from "lucide-react";
import { loginAction, type AuthFormState } from "@/lib/actions/auth";
import { PasswordInput } from "@/components/password-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { fadeUp, staggerContainer } from "@/components/motion";

const initialState: AuthFormState = {};

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, initialState);
  const reduce = useReducedMotion();

  return (
    <motion.form
      action={formAction}
      className="space-y-5"
      initial={reduce ? false : "hidden"}
      animate="visible"
      variants={staggerContainer(0.06, 0.05)}
    >
      <motion.div variants={fadeUp} className="mb-1">
        <h2 className="text-2xl font-semibold tracking-tight text-slate-950">
          Masuk ke SIWARGA
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          Gunakan email yang sudah terdaftar.
        </p>
      </motion.div>
      <AnimatePresence initial={false}>
        {state.error && (
          <motion.div
            key="error"
            role="alert"
            initial={reduce ? false : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
            className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-3.5 py-3 text-sm text-red-700"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{state.error}</span>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div variants={fadeUp} className="space-y-1.5">
        <Label htmlFor="email">Email</Label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <Input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            placeholder="nama@contoh.com"
            className="pl-9"
          />
        </div>
      </motion.div>

      <motion.div variants={fadeUp}>
        <PasswordInput
          label="Kata sandi"
          placeholder="Masukkan kata sandi"
          autoComplete="current-password"
        />
      </motion.div>

      <motion.div variants={fadeUp} className="pt-1">
        <motion.div whileHover={reduce ? undefined : { scale: 1.015 }} whileTap={reduce ? undefined : { scale: 0.98 }}>
          <Button
            type="submit"
            disabled={pending}
            className="auth-submit group h-12 w-full justify-between rounded-xl bg-blue-700 px-5 text-base font-bold shadow-sm transition-all hover:bg-blue-800 hover:shadow-md hover:shadow-blue-900/15"
          >
            {pending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Memproses...
              </>
            ) : (
              <>
                Masuk
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </>
            )}
          </Button>
        </motion.div>
      </motion.div>
      <motion.p
        variants={fadeUp}
        className="pt-1 text-center text-sm text-slate-500"
      >
        Belum punya akun?{" "}
        <Link
          href="/register"
          className="font-bold text-blue-700 transition-colors hover:text-blue-800 hover:underline"
        >
          Daftar di sini
        </Link>
      </motion.p>
    </motion.form>
  );
}
