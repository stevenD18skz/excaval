"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormOverlay } from "@/components/features/forms/form-kit";
import { GastoForm } from "./gasto-form";
import { PorPagarForm, type PorPagarPrefill } from "./por-pagar-form";
import { MePagaronForm } from "./me-pagaron-form";
import { FacturaForm } from "./factura-form";
import { YaPagueForm } from "./ya-pague-form";
import { AnotarMenu } from "./anotar-menu";
import { AvisosPanel } from "./avisos-panel";
import { AprobacionesPanel } from "./aprobaciones-panel";
import { PerfilPanel } from "./perfil-panel";
import { ReasonForm } from "./reason-form";
import { TelefonoForm } from "./telefono-form";
import { OperarioForm } from "./operario-form";
import { EstadoForm } from "./estado-form";
import { ConfirmPanel } from "./confirm-panel";
import { NuevoClienteForm } from "./nuevo-cliente-form";
import { BuscarPanel } from "./buscar-panel";
import { ReabrirForm } from "./reabrir-form";
import { HorometroForm } from "./horometro-form";
import { DocumentoForm } from "./documento-form";
import { AtenderForm } from "./atender-form";
import { NovedadForm } from "./novedad-form";
import type { DocumentKind, MachineStatus } from "@/lib/excaval/types";

/**
 * Todas las hojas del panel en un solo lugar: "＋ Anotar" y sus 5 opciones,
 * "Ya pagué", la campana, las aprobaciones y el perfil. Cualquier pantalla las
 * abre con `usePanel().open(...)`; se monta una sola a la vez.
 */
export type Panel =
  | { kind: "menu" }
  | { kind: "gasto" }
  | { kind: "por-pagar"; prefill?: PorPagarPrefill }
  | { kind: "me-pagaron"; invoiceId?: string }
  | { kind: "factura"; clientId?: string }
  | { kind: "ya-pague"; payableId: string }
  | { kind: "avisos" }
  | { kind: "aprobaciones" }
  | { kind: "perfil" }
  | { kind: "rechazar"; payableId: string }
  | { kind: "anular"; settlementId: string; amount: number }
  | { kind: "telefono"; clientId: string }
  | { kind: "operario" }
  | { kind: "estado"; code: string; preset?: MachineStatus }
  | { kind: "cliente" }
  | { kind: "buscar" }
  | { kind: "horometro"; code: string }
  | { kind: "documento"; code: string; docKind?: DocumentKind; label?: string }
  | { kind: "atender"; incidentId: string }
  | { kind: "novedad"; code: string }
  | { kind: "reabrir"; month: string; label: string }
  | {
      kind: "confirmar";
      title: string;
      text: string;
      confirmLabel: string;
      /** Se cierra la hoja si sale bien. */
      onConfirm: () => Promise<boolean>;
    };

interface PanelApi {
  open: (panel: Panel) => void;
  close: () => void;
}

const PanelContext = createContext<PanelApi | null>(null);

export function usePanel(): PanelApi {
  const api = useContext(PanelContext);
  if (!api) throw new Error("usePanel debe usarse dentro del panel (PanelProvider).");
  return api;
}

export function PanelProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel | null>(null);
  // Cada apertura monta el formulario de cero (sin restos del anterior).
  const [instance, setInstance] = useState(0);

  const open = useCallback((next: Panel) => {
    setInstance((n) => n + 1);
    setPanel(next);
  }, []);
  const close = useCallback(() => setPanel(null), []);
  const api = useMemo(() => ({ open, close }), [open, close]);

  // Los avisos del celular abren ?panel=avisos o ?panel=aprobaciones (agy Fase 4 §1c).
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const pedido = searchParams.get("panel");
  useEffect(() => {
    if (pedido !== "avisos" && pedido !== "aprobaciones" && pedido !== "buscar") return;
    const params = new URLSearchParams(searchParams.toString());
    params.delete("panel");
    router.replace(params.size ? `${pathname}?${params}` : pathname);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- abrir la hoja pedida por el aviso
    open({ kind: pedido });
  }, [pedido, searchParams, router, pathname, open]);

  return (
    <PanelContext.Provider value={api}>
      {children}
      <FormOverlay
        open={panel !== null}
        onOpenChange={(o) => (o ? null : close())}
        wide={panel?.kind === "aprobaciones" || panel?.kind === "avisos" || panel?.kind === "buscar"}
      >
        {panel ? <PanelBody key={instance} panel={panel} api={api} /> : null}
      </FormOverlay>
    </PanelContext.Provider>
  );
}

function PanelBody({ panel, api }: { panel: Panel; api: PanelApi }) {
  const { open, close } = api;
  switch (panel.kind) {
    case "menu":
      return <AnotarMenu onPick={open} onClose={close} />;
    case "gasto":
      return <GastoForm onDone={close} />;
    case "por-pagar":
      return <PorPagarForm onDone={close} prefill={panel.prefill} />;
    case "me-pagaron":
      return <MePagaronForm onDone={close} invoiceId={panel.invoiceId} onNewInvoice={() => open({ kind: "factura" })} />;
    case "factura":
      return <FacturaForm onDone={close} clientId={panel.clientId} />;
    case "ya-pague":
      return <YaPagueForm onDone={close} payableId={panel.payableId} />;
    case "avisos":
      return <AvisosPanel />;
    case "aprobaciones":
      return <AprobacionesPanel />;
    case "perfil":
      return <PerfilPanel />;
    case "rechazar":
      return <ReasonForm mode="rechazar" id={panel.payableId} onDone={close} />;
    case "anular":
      return <ReasonForm mode="anular" id={panel.settlementId} amount={panel.amount} onDone={close} />;
    case "telefono":
      return <TelefonoForm clientId={panel.clientId} onDone={close} />;
    case "operario":
      return <OperarioForm onDone={close} />;
    case "estado":
      return <EstadoForm code={panel.code} preset={panel.preset} onDone={close} />;
    case "cliente":
      return <NuevoClienteForm onDone={close} />;
    case "horometro":
      return <HorometroForm code={panel.code} onDone={close} />;
    case "documento":
      return <DocumentoForm code={panel.code} kind={panel.docKind} label={panel.label} onDone={close} />;
    case "atender":
      return <AtenderForm incidentId={panel.incidentId} onDone={close} />;
    case "novedad":
      return <NovedadForm code={panel.code} onDone={close} />;
    case "buscar":
      return <BuscarPanel onClose={close} />;
    case "reabrir":
      return <ReabrirForm month={panel.month} label={panel.label} onDone={close} />;
    case "confirmar":
      return (
        <ConfirmPanel
          title={panel.title}
          text={panel.text}
          confirmLabel={panel.confirmLabel}
          onCancel={close}
          onConfirm={async () => {
            const ok = await panel.onConfirm();
            if (ok) close();
            return ok;
          }}
        />
      );
  }
}
