"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintButton({ label = "Cetak", printTitle }: { label?: string; printTitle?: string }) {
  return (
    <Button
      type="button"
      onClick={() => {
        const originalTitle = document.title;
        if (printTitle) document.title = printTitle.replace(/[<>:"/\\|?*]/g, "-").trim();
        window.print();
        if (printTitle) document.title = originalTitle;
      }}
      className="print:hidden"
    >
      <Printer className="h-4 w-4" />
      {label}
    </Button>
  );
}
