"use client";

import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { ExcavalIcon } from "@/components/icons/excaval-icon";
import { useExcavalData } from "@/lib/excaval/data-context";
import { cn } from "@/lib/utils";
import { UploadSupportButton } from "./support-buttons";

/**
 * Un archivo guardado, a la vista: la foto se ve ahí mismo y el PDF, como una
 * hoja. Tocarlo lo abre completo en otra pestaña (D-053).
 */
export function FilePreview({ href, pdf, label, className }: { href: string; pdf: boolean; label: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      className={cn("group relative block h-44 overflow-hidden rounded-lg bg-surface-strong shadow-card transition-shadow duration-150 hover:ring-2 hover:ring-ink lg:h-56", className)}
    >
      {pdf || failed ? (
        <span aria-hidden className="flex h-full items-start justify-center overflow-hidden pt-4">
          <span className="flex h-64 w-44 flex-col gap-2.5 bg-paper p-4 text-ink shadow-card">
            <span className="flex items-center gap-2 font-heading text-section leading-none font-bold">
              <ExcavalIcon name="documento" /> {pdf ? "PDF" : "Archivo"}
            </span>
            {[100, 80, 92, 60, 88, 70].map((w) => (
              <span key={w} className="h-1.5 bg-surface-strong" style={{ width: `${w}%` }} />
            ))}
          </span>
        </span>
      ) : (
        // El enlace es temporal y privado: next/image no puede guardarlo ni reducirlo.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={href} alt="" loading="lazy" width={600} height={400} onError={() => setFailed(true)} className="h-full w-full object-cover" />
      )}
      <span className="absolute inset-x-0 bottom-0 flex min-h-12 items-center justify-between gap-2 bg-ink px-3 text-meta font-semibold text-paper group-hover:text-accent-500">
        {label} <ExternalLink aria-hidden className="h-5 w-5 shrink-0" />
      </span>
    </a>
  );
}

/** El recibo o la factura de una cuenta. Si no tiene, el espacio invita a subirlo. */
export function SupportPreview({ obligationId, noun, optional = false }: { obligationId: string; noun: string; optional?: boolean }) {
  const files = useExcavalData((d) => d.attachments.filter((a) => a.obligationId === obligationId));
  if (files.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-border-control p-5 text-center">
        <ExcavalIcon name="sinfoto" className="h-12 w-12 text-ink" />
        <p className="text-body text-text-2">{optional ? `Sin foto de ${noun}` : `Falta la foto de ${noun}`}</p>
        <UploadSupportButton obligationId={obligationId} label={`Subir foto de ${noun}`} />
      </div>
    );
  }
  return (
    <div className={cn("grid gap-2", files.length > 1 && "grid-cols-2")}>
      {files.map((f, i) => (
        <FilePreview
          key={f.id}
          href={`/api/archivo/soporte/${f.id}`}
          pdf={f.mime === "application/pdf"}
          label={files.length > 1 ? `Ver archivo ${i + 1}` : f.mime === "application/pdf" ? "Ver PDF" : "Ver foto"}
        />
      ))}
    </div>
  );
}
