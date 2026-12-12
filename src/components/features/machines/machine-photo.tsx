import Image from "next/image";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

interface MachinePhotoProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** Pásalo en la primera foto visible de cada lista para evitar el warning de LCP. */
  priority?: boolean;
}

/** Foto de la máquina. Sin foto: icono de cámara + "Sin foto" (DISENO §6). */
export function MachinePhoto({ src, alt, className, priority = false }: MachinePhotoProps) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex shrink-0 flex-col items-center justify-center gap-0.5 border border-border-control bg-surface text-text-2",
          className
        )}
      >
        <Camera aria-hidden className="h-5 w-5" strokeWidth={1.8} />
        <span className="text-label">Sin foto</span>
      </div>
    );
  }

  return (
    <div className={cn("relative shrink-0 overflow-hidden border border-ink", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 1024px) 30vw, 200px"
        className="object-cover"
      />
    </div>
  );
}
