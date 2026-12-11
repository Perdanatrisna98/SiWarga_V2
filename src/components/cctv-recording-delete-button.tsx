"use client";

import { useState } from "react";

export function CctvRecordingDeleteButton({ recordingId, cameraName }: { recordingId: number; cameraName: string }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function deleteRecording() {
    if (!window.confirm(`Hapus rekaman CCTV ${cameraName}? File video dan riwayatnya akan dihapus.`)) return;
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(`/api/cctv/recordings/${recordingId}/delete`, { method: "POST" });
      const result = await response.json() as { error?: string; warning?: string };
      if (!response.ok) throw new Error(result.error || "Rekaman gagal dihapus.");
      if (result.warning) {
        setMessage(result.warning);
        window.setTimeout(() => window.location.reload(), 2000);
      } else {
        window.location.reload();
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Rekaman gagal dihapus.");
      setBusy(false);
    }
  }

  return <div className="mt-3">
    <button type="button" disabled={busy} onClick={deleteRecording} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-60">
      {busy ? "Menghapus…" : "Hapus rekaman"}
    </button>
    {message && <p role="alert" className="mt-2 text-xs text-rose-700">{message}</p>}
  </div>;
}
