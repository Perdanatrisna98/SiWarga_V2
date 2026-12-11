"use client";

import { useRef, useState, useSyncExternalStore, type PointerEvent } from "react";
import { Check, Eraser, PenTool, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";

type Props = { name: string; label: string; savedKey: string };

function subscribeStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

export function SignatureCanvas({ name, label, savedKey }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const [signature, setSignature] = useState("");
  const [localSavedOverride, setLocalSavedOverride] = useState<string | null>(
    null,
  );
  const [usingSaved, setUsingSaved] = useState(false);

  const storedSignature = useSyncExternalStore(
    subscribeStorage,
    () => {
      try {
        return window.localStorage.getItem(savedKey) ?? "";
      } catch {
        return "";
      }
    },
    () => "",
  );

  const savedSignature = localSavedOverride ?? storedSignature;

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  }

  function startDrawing(event: PointerEvent<HTMLCanvasElement>) {
    if (usingSaved) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const location = point(event);
    if (!canvas || !context || !location) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    context.beginPath();
    context.moveTo(location.x, location.y);
    drawing.current = true;
  }

  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawing.current) return;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    const location = point(event);
    if (!context || !location) return;
    event.preventDefault();
    context.lineWidth = 3;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.strokeStyle = "#09090b";
    context.lineTo(location.x, location.y);
    context.stroke();
  }

  function finishDrawing() {
    if (!drawing.current) return;
    drawing.current = false;
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSignature(canvas.toDataURL("image/png"));
    setUsingSaved(false);
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (canvas && context) context.clearRect(0, 0, canvas.width, canvas.height);
    setSignature("");
    setUsingSaved(false);
  }

  function saveSignature() {
    if (!signature) return;
    try {
      window.localStorage.setItem(savedKey, signature);
      setLocalSavedOverride(signature);
      toast.success("Tanda tangan disimpan di browser.");
    } catch {
      // Current signature can still be used for this approval if storage is full/disabled.
    }
  }

  function useSavedSignature() {
    if (!savedSignature) return;
    setSignature(savedSignature);
    setUsingSaved(true);
  }

  return (
    <fieldset className="space-y-2.5 rounded-xl border border-zinc-200 bg-zinc-50/70 p-3.5">
      <Label className="flex items-center gap-1.5 text-xs font-medium text-zinc-700">
        <PenTool className="h-3.5 w-3.5 text-zinc-400" />
        Tanda tangan {label} <span className="text-red-500">*</span>
      </Label>
      <input type="hidden" name={name} value={signature} />
      {usingSaved && savedSignature ? (
        <div className="grid h-32 place-items-center rounded-xl border border-zinc-200 bg-white p-3">
          {/* The signature was created by the current signer and is shown for review before approval. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={savedSignature}
            alt={`Tanda tangan ${label} tersimpan`}
            className="max-h-full max-w-full object-contain"
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          width={640}
          height={180}
          aria-label={`Area untuk menggambar tanda tangan ${label}`}
          className="h-32 w-full touch-none rounded-xl border border-dashed border-zinc-300 bg-white transition-colors hover:border-blue-300"
          onPointerDown={startDrawing}
          onPointerMove={draw}
          onPointerUp={finishDrawing}
          onPointerCancel={finishDrawing}
          onLostPointerCapture={finishDrawing}
        />
      )}
      <div className="flex flex-wrap items-center gap-2">
        {usingSaved ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setUsingSaved(false);
              setSignature("");
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Gambar tanda tangan baru
          </Button>
        ) : (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={clearSignature}
            >
              <Eraser className="h-3.5 w-3.5" />
              Hapus
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={saveSignature}
              disabled={!signature}
              className="border-blue-200 text-primary hover:bg-blue-50"
            >
              <Check className="h-3.5 w-3.5" />
              Simpan untuk dipakai lagi
            </Button>
            {savedSignature && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={useSavedSignature}
                className="border-emerald-200 text-emerald-700 hover:bg-emerald-50"
              >
                Gunakan tanda tangan tersimpan
              </Button>
            )}
          </>
        )}
      </div>
      <p className="text-[11px] leading-relaxed text-zinc-500">
        Tanda tangan tersimpan di browser ini dan dapat dipakai kembali pada
        persetujuan berikutnya.
      </p>
    </fieldset>
  );
}
