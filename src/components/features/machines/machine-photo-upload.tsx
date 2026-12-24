"use client";

import { useState, type ChangeEvent } from "react";
import { Camera, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { compressImage } from "@/lib/excaval/image";
import { useExcavalData } from "@/lib/excaval/data-context";
import { canWrite } from "@/lib/excaval/data";
import { createClient } from "@/lib/supabase/client";
import { showErrorToast } from "@/components/layout/action-toast";
import type { Machine } from "@/lib/excaval/types";
import { MachinePhoto } from "./machine-photo";

interface MachinePhotoUploadProps {
  machine: Machine;
  /** Recibe la ruta del archivo ya subido al Storage (`<empresa>/<id>.jpg`). */
  onUpload: (photoKey: string) => void;
  /** Solo la cámara, para la tarjeta. */
  compact?: boolean;
  priority?: boolean;
  className?: string;
}

/**
 * Foto de la máquina con control para tomarla o cambiarla. La foto se reduce en
 * el celular, se sube al bucket privado `maquinas` con la sesión del usuario y
 * después se guarda en la máquina (Server Action).
 */
export function MachinePhotoUpload({
  machine,
  onUpload,
  compact = false,
  priority,
  className,
}: MachinePhotoUploadProps) {
  const me = useExcavalData((d) => d.me);
  const [loading, setLoading] = useState(false);

  async function handleChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setLoading(true);
    try {
      const blob = await compressImage(file);
      const key = `${me.orgId}/${crypto.randomUUID()}.jpg`;
      const { error } = await createClient()
        .storage.from("maquinas")
        .upload(key, blob, { contentType: "image/jpeg", upsert: false });
      if (error) throw new Error("No se pudo subir la foto. Revisa la señal y vuelve a intentar.");
      onUpload(key);
    } catch (err) {
      showErrorToast(
        `foto-${Date.now()}`,
        err instanceof Error ? err.message : "No se pudo subir la foto."
      );
    } finally {
      setLoading(false);
    }
  }

  if (!canWrite(me.role)) {
    return <MachinePhoto machine={machine} alt={machine.name} priority={priority} className={cn("h-full w-full", className)} />;
  }

  return (
    <div className={cn("relative", className)}>
      <MachinePhoto machine={machine} alt={machine.name} priority={priority} className={cn("h-full w-full", compact && "rounded-none")} />
      <label
        className={cn(
          "focus-ring-within absolute right-2 bottom-2 z-10 flex items-center gap-1.5 rounded-md border border-ink bg-paper text-label font-semibold text-ink",
          compact ? "h-12 w-12 justify-center" : "min-h-12 px-3",
          loading ? "opacity-60" : "cursor-pointer"
        )}
        title={machine.photo ? "Cambiar foto" : "Tomar foto"}
      >
        {loading ? (
          <Loader2 aria-hidden className="h-5 w-5 animate-spin" strokeWidth={1.8} />
        ) : (
          <Camera aria-hidden className="h-5 w-5" strokeWidth={1.8} />
        )}
        <span className={compact ? "sr-only" : undefined}>
          {loading ? "Subiendo…" : machine.photo ? "Cambiar foto" : "Tomar foto"}
          {compact ? ` de ${machine.name}` : null}
        </span>
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          onChange={handleChange}
          disabled={loading}
        />
      </label>
    </div>
  );
}
