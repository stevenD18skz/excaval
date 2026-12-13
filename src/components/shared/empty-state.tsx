import { Button } from "@/components/ui/button";

/** Estado vacío: qué pasa y qué hacer (agy, Fase 3 §10). El botón no se muestra si no aplica. */
export function EmptyState({
  title,
  text,
  action,
}: {
  title: string;
  text: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="flex flex-col items-start gap-2 border border-dashed border-border-control p-5">
      <p className="text-section font-semibold text-ink">{title}</p>
      <p className="text-body text-text-2">{text}</p>
      {action ? (
        <Button type="button" variant="outline" onClick={action.onClick} className="mt-1">
          {action.label}
        </Button>
      ) : null}
    </div>
  );
}
