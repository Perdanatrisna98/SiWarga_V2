"use client";

import { useState } from "react";

export function CctvRecordControl({ cameraId, activeRecordingId }: { cameraId: number; activeRecordingId: number | null }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const active = activeRecordingId !== null;

  async function toggleRecording() {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch(active ? "/api/cctv/recordings/stop" : "/api/cctv/recordings/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(active ? { recording_id: activeRecordingId } : { camera_id: cameraId }),
      });
      const result = await response.json() as { error?: string };
      if (!response.ok) throw new Error(result.error || "Perintah rekaman gagal diproses.");
      window.location.reload();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Perintah rekaman gagal diproses.");
      setBusy(false);
    }
  }

  return <div className="mt-4 border-t border-slate-100 pt-4">
    <button type="button" disabled={busy} onClick={toggleRecording} className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-bold text-white disabled:cursor-wait disabled:opacity-60 ${active ? "bg-rose-600 hover:bg-rose-700" : "bg-slate-900 hover:bg-slate-700"}`}>
      <span className={`h-2 w-2 rounded-full ${active ? "animate-pulse bg-white" : "bg-rose-400"}`} />
      {busy ? "Memproses…" : active ? "Stop & simpan rekaman" : "Record dari kamera"}
    </button>
    {active && <span className="ml-2 text-xs font-semibold text-rose-700">Server sedang merekam sumber langsung</span>}
    <p className="mt-2 text-xs text-slate-500">Rekaman berjalan di server SIWARGA dan terus aktif saat Anda pindah tab.</p>
    {message && <p role="alert" className="mt-2 text-xs text-rose-700">{message}</p>}
  </div>;
}
