"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";

export function Toaster({ ...props }: ToasterProps) {
  return (
    <Sonner
      theme="light"
      position="top-right"
      richColors
      closeButton
      toastOptions={{
        classNames: {
          toast:
            "rounded-xl border border-zinc-200 bg-white text-zinc-950 shadow-lg font-sans",
          title: "text-sm font-semibold",
          description: "text-xs text-zinc-500",
        },
      }}
      {...props}
    />
  );
}
