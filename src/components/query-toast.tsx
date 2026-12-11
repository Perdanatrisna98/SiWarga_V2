"use client";

import { useEffect, useRef } from "react";
import { toast } from "sonner";

export function QueryToast({
  message,
  tone = "success",
}: {
  message?: string | null;
  tone?: "success" | "error" | "warning" | "info";
}) {
  const shownRef = useRef<string | null>(null);

  useEffect(() => {
    if (!message || shownRef.current === message) return;
    shownRef.current = message;

    if (tone === "error") {
      toast.error(message);
    } else if (tone === "warning") {
      toast.warning(message);
    } else if (tone === "info") {
      toast.info(message);
    } else {
      toast.success(message);
    }
  }, [message, tone]);

  return null;
}
