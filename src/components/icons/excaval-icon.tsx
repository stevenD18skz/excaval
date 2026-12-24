import { cn } from "@/lib/utils";
import { ICON_SHAPES, MACHINE_SHAPES } from "./shapes";

export type IconName = keyof typeof ICON_SHAPES;
export type MachineShape = keyof typeof MACHINE_SHAPES;

/** Icono propio: el cuerpo toma el color del texto y el acento, `--icon-2` (amarillo si no se dice otra cosa). */
export function ExcavalIcon({ name, className }: { name: IconName; className?: string }) {
  const [body, accent] = ICON_SHAPES[name];
  return (
    <svg aria-hidden viewBox="0 0 24 24" fill="currentColor" fillRule="evenodd" className={cn("h-6 w-6 shrink-0", className)}>
      <path d={body} />
      <path d={accent} fill="var(--icon-2, var(--accent-500))" />
    </svg>
  );
}

const BY_WORD: [RegExp, MachineShape][] = [
  [/retro|pajarita/, "retroexcavadora"],
  [/volque|camion/, "volqueta"],
  [/nivelador|grader/, "motoniveladora"],
  [/rodillo|compactador|vibro/, "rodillo"],
  [/cargador|minicargador|bobcat/, "cargador"],
];

/** Qué silueta le toca a una máquina, por su tipo o su nombre. */
export function machineShape(machine: { type: string; name: string }): MachineShape {
  const text = `${machine.type} ${machine.name}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  return BY_WORD.find(([word]) => word.test(text))?.[1] ?? "excavadora";
}

/** Silueta de la máquina: se reconoce qué es aunque no tenga foto. */
export function MachineGlyph({ shape, className }: { shape: MachineShape; className?: string }) {
  const [body, accent] = MACHINE_SHAPES[shape];
  return (
    <svg aria-hidden viewBox="0 0 64 40" fill="currentColor" fillRule="evenodd" className={cn("h-10 w-16 shrink-0", className)}>
      <path d={body} />
      <path d={accent} fill="var(--icon-2, var(--accent-500))" />
    </svg>
  );
}
