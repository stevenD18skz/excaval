import Image from "next/image";
import { MachineGlyph, machineShape } from "@/components/icons/excaval-icon";
import type { Machine } from "@/lib/excaval/types";
import { cn } from "@/lib/utils";

interface MachinePhotoProps {
  machine: Pick<Machine, "photo" | "type" | "name">;
  alt: string;
  className?: string;
  /** En las primeras fotos visibles de la lista. */
  priority?: boolean;
  sizes?: string;
}

/** Foto de la máquina. Sin foto, la silueta de su tipo: igual se sabe cuál es (D-053). */
export function MachinePhoto({ machine, alt, className, priority = false, sizes = "(max-width: 1024px) 90vw, 640px" }: MachinePhotoProps) {
  if (!machine.photo) {
    return (
      <div className={cn("flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-surface-strong p-2 text-ink", className)}>
        <MachineGlyph shape={machineShape(machine)} className="h-full max-h-28 w-full max-w-44" />
        {alt ? <span className="sr-only">{alt}, sin foto</span> : null}
      </div>
    );
  }
  return (
    <div className={cn("relative shrink-0 overflow-hidden rounded-lg bg-surface-strong", className)}>
      <Image src={machine.photo} alt={alt} fill priority={priority} sizes={sizes} className="object-cover" />
    </div>
  );
}
