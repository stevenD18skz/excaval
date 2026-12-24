import Image from "next/image";
import { Camera } from "lucide-react";
import { cn } from "@/lib/utils";

interface MachinePhotoProps {
  src?: string | null;
  alt: string;
  className?: string;
  /** En las primeras fotos visibles de la lista. */
  priority?: boolean;
}

/** Foto de la máquina. Sin foto: icono de cámara + "Sin foto" (DISENO §6). */
export function MachinePhoto({ src, alt, className, priority = false }: MachinePhotoProps) {
  if (!src) {
    return (
      <div
        className={cn(
          "flex shrink-0 flex-col items-center justify-center gap-0.5 rounded-md border border-border-control bg-surface text-text-2",
          className
        )}
      >
        <Camera aria-hidden className="h-5 w-5" strokeWidth={1.8} />
        <span className="text-label">Sin foto</span>
      </div>
    );
  }

  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg", className)}>
      <Image
        src={src}
        alt={alt}
        fill
        priority={priority}
        sizes="(max-width: 1024px) 90vw, 640px"
        className="object-cover"
      />
    </div>
  );
}
