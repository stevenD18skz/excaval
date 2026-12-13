import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-none border border-transparent bg-clip-padding font-sans text-body leading-snug font-semibold text-center whitespace-normal transition-colors select-none disabled:pointer-events-none disabled:opacity-45 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-5",
  {
    variants: {
      variant: {
        default:
          "bg-accent-500 text-ink hover:bg-accent-400 active:bg-accent-600",
        outline:
          "border-border-control bg-paper text-ink hover:bg-surface aria-expanded:bg-surface",
        secondary:
          "bg-ink text-paper border-ink-dim hover:bg-ink-soft aria-expanded:bg-ink-soft",
        ghost: "hover:bg-surface hover:text-foreground aria-expanded:bg-surface",
        destructive:
          "bg-status-maintenance-bg text-status-maintenance-text border-status-maintenance hover:bg-status-maintenance/10 focus-visible:border-destructive/40 focus-visible:ring-destructive/20",
        link: "text-ink underline underline-offset-4 font-normal",
      },
      size: {
        // Toque mínimo 48px (DISENO §5). El botón principal de cada pantalla usa "lg" (56px).
        default: "min-h-12 gap-2 px-4 py-2",
        xs: "min-h-12 gap-1.5 px-3 py-2",
        sm: "min-h-12 gap-1.5 px-3 py-2",
        lg: "min-h-14 gap-2 px-5 py-3",
        icon: "size-12",
        "icon-xs": "size-12",
        "icon-sm": "size-12",
        "icon-lg": "size-14",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
