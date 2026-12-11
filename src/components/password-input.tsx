"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Eye, EyeOff, Lock } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PasswordInputProps = {
  id?: string;
  name?: string;
  label?: string;
  placeholder?: string;
  autoComplete?: string;
  minLength?: number;
  required?: boolean;
};

export function PasswordInput({
  id = "password",
  name = "password",
  label = "Password",
  placeholder = "Masukkan password Anda",
  autoComplete = "current-password",
  minLength,
  required = true,
}: PasswordInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [showPassword, setShowPassword] = useState(false);
  const reduce = useReducedMotion();

  function toggle(event: React.MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    setShowPassword((value) => !value);

    const input = inputRef.current;
    if (input) {
      input.type = input.type === "password" ? "text" : "password";
      input.focus();
    }
  }

  return (
    <div className="space-y-1.5">
      <Label htmlFor={id}>{label}</Label>

      <div className="relative">
        <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
        <Input
          ref={inputRef}
          id={id}
          name={name}
          type={showPassword ? "text" : "password"}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
          placeholder={placeholder}
          className="pl-9 pr-10"
        />

        <motion.button
          type="button"
          onClick={toggle}
          aria-label={
            showPassword ? "Sembunyikan password" : "Tampilkan password"
          }
          aria-pressed={showPassword}
          aria-controls={id}
          title={showPassword ? "Sembunyikan password" : "Tampilkan password"}
          whileTap={reduce ? undefined : { scale: 0.9 }}
          transition={{ type: "spring", stiffness: 500, damping: 25 }}
          className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={showPassword ? "eye-off" : "eye"}
              initial={reduce ? false : { opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={reduce ? undefined : { opacity: 0, scale: 0.7 }}
              transition={{ duration: 0.14 }}
              className="grid place-items-center"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" />
              ) : (
                <Eye className="h-4 w-4" />
              )}
            </motion.span>
          </AnimatePresence>
        </motion.button>
      </div>
    </div>
  );
}
