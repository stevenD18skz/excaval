"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FormOverlay, type OverlaySize } from "@/components/features/forms/form-kit";
import { GastoForm } from "./gasto-form";
import { PorPagarForm, type PorPagarPrefill } from "./por-pagar-form";
import { MePagaronForm } from "./me-pagaron-form";
import { FacturaForm } from "./factura-form";
import { YaPagueForm } from "./ya-pague-form";
import { CuentaPanel } from "./cuenta-panel";
import { GastoPanel } from "./gasto-panel";
import { MaintenanceForm } from "@/components/features/machines/maintenance-form";
import { AnotarMenu } from "./anotar-menu";
import { AvisosPanel } from "./avisos-panel";
import { AprobacionesPanel } from "./aprobaciones-panel";
import { PerfilPanel } from "./perfil-panel";
import { ReasonForm } from "./reason-form";
import { TelefonoForm } from "./telefono-form";
import { OperarioForm } from "./operario-form";
import { TrabajarForm } from "./trabajar-form";
import { ConfirmPanel } from "./confirm-panel";
import { NuevoClienteForm } from "./nuevo-cliente-form";
import { BuscarPanel } from "./buscar-panel";
import { ReabrirForm } from "./reabrir-form";
import { HorometroForm } from "./horometro-form";
import { DocumentoForm } from "./documento-form";
import { AtenderForm } from "./atender-form";
import { NovedadForm } from "./novedad-form";
import { useExcavalData } from "@/lib/excaval/data-context";
import type { DocumentKind } from "@/lib/excaval/types";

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
  | { kind: "factura" }
  | { kind: "ya-pague"; payableId: string }
  | { kind: "cuenta"; payableId: string }
  | { kind: "gasto-ver"; expenseId: string }
  | { kind: "taller"; code: string }
  | { kind: "avisos" }
  | { kind: "aprobaciones" }
  | { kind: "perfil" }
  | { kind: "rechazar"; payableId: string }
  | { kind: "anular"; settlementId: string; amount: number }
  | { kind: "telefono"; clientId: string }
  | { kind: "operario" }
  | { kind: "trabajar"; code: string }
  | { kind: "cliente" }
  | { kind: "buscar" }
  | { kind: "horometro"; code: string }
  | { kind: "documento"; code: string; docKind?: DocumentKind; label?: string; renewal?: boolean }
  | { kind: "atender"; incidentId: string }
  | { kind: "novedad"; code: string }
  | { kind: "reabrir"; month: string; label: string }
  | {
      kind: "confirmar";
      title: string;
      text: string;
      confirmLabel: string;
      /** Si sale bien, se cierra la hoja (o vuelve a la bandeja de donde salió). */
      onConfirm: () => Promise<boolean>;
    };

/** Las fichas y listas necesitan más ancho en escritorio que un formulario. */
const SIZE: Partial<Record<Panel["kind"], OverlaySize>> = {
  cuenta: "ficha",
  "gasto-ver": "ficha",
  gasto: "ficha",
  aprobaciones: "ficha",
  avisos: "ficha",
  buscar: "list",
  menu: "list",
};

/** Listas que se resuelven de a una: al terminar una, se vuelve a la lista y no a la pantalla. */
const esBandeja = (p: Panel | null) => p?.kind === "avisos" || p?.kind === "aprobaciones";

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

/** true mientras hay una hoja del panel abierta: la ficha de detalle se aparta y vuelve al cerrarla. */
const PanelOpenContext = createContext(false);
export const usePanelOpen = () => useContext(PanelOpenContext);

export function PanelProvider({ children }: { children: ReactNode }) {
  const [{ panel }, setState] = useState<{ panel: Panel | null; back: Panel | null }>({ panel: null, back: null });
  // Cada apertura monta el formulario de cero (sin restos del anterior).
  const [instance, setInstance] = useState(0);
  const role = useExcavalData((d) => d.me.role);

  const open = useCallback(
    (next: Panel) => {
      // Un enlace compartido no abre la bandeja del socio a quien no puede aprobar.
      if (next.kind === "aprobaciones" && role !== "owner") next = { kind: "avisos" };
      if (next.kind === "avisos" && role === "accountant") return;
      setInstance((n) => n + 1);
      const destino = next;
      setState((s) => ({ panel: destino, back: esBandeja(destino) ? null : esBandeja(s.panel) ? s.panel : s.back }));
    },
    [role]
  );
  const close = useCallback(() => setState({ panel: null, back: null }), []);
  const done = useCallback(() => {
    setInstance((n) => n + 1);
    setState((s) => ({ panel: s.back, back: null }));
  }, []);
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
      <PanelOpenContext.Provider value={panel !== null}>{children}</PanelOpenContext.Provider>
      <FormOverlay
        open={panel !== null}
        onOpenChange={(o) => (o ? null : close())}
        size={SIZE[panel?.kind ?? "menu"] ?? "form"}
      >
        {panel ? (
          // Un enlace dentro de la hoja lleva a otra pantalla: la hoja se cierra sola. Un recibo se abre aparte y la deja como está.
          <div
            onClick={(e) => {
              const link = (e.target as Element).closest("a[href]");
              if (link?.getAttribute("href")?.startsWith("/") && link.getAttribute("target") !== "_blank") close();
            }}
          >
            <PanelBody key={instance} panel={panel} open={open} done={done} />
          </div>
        ) : null}
      </FormOverlay>
    </PanelContext.Provider>
  );
}

function PanelBody({
  panel,
  open,
  done,
}: {
  panel: Panel;
  open: PanelApi["open"];
  /** Terminó o se canceló: vuelve a la bandeja de donde salió, o cierra. */
  done: () => void;
}) {
  switch (panel.kind) {
    case "menu":
      return <AnotarMenu onPick={open} />;
    case "gasto":
      return <GastoForm onDone={done} />;
    case "por-pagar":
      return <PorPagarForm onDone={done} prefill={panel.prefill} />;
    case "me-pagaron":
      return <MePagaronForm onDone={done} invoiceId={panel.invoiceId} onNewInvoice={() => open({ kind: "factura" })} />;
    case "factura":
      return <FacturaForm onDone={done} />;
    case "ya-pague":
      return <YaPagueForm onDone={done} payableId={panel.payableId} />;
    case "cuenta":
      return <CuentaPanel payableId={panel.payableId} />;
    case "gasto-ver":
      return <GastoPanel expenseId={panel.expenseId} />;
    case "taller":
      return <MaintenanceForm code={panel.code} onDone={done} />;
    case "avisos":
      return <AvisosPanel />;
    case "aprobaciones":
      return <AprobacionesPanel />;
    case "perfil":
      return <PerfilPanel />;
    case "rechazar":
      return <ReasonForm mode="rechazar" id={panel.payableId} onDone={done} />;
    case "anular":
      return <ReasonForm mode="anular" id={panel.settlementId} amount={panel.amount} onDone={done} />;
    case "telefono":
      return <TelefonoForm clientId={panel.clientId} onDone={done} />;
    case "operario":
      return <OperarioForm onDone={done} />;
    case "trabajar":
      return <TrabajarForm code={panel.code} onDone={done} />;
    case "cliente":
      return <NuevoClienteForm onDone={done} />;
    case "horometro":
      return <HorometroForm code={panel.code} onDone={done} />;
    case "documento":
      return <DocumentoForm code={panel.code} kind={panel.docKind} label={panel.label} renewal={panel.renewal} onDone={done} />;
    case "atender":
      return <AtenderForm incidentId={panel.incidentId} onDone={done} />;
    case "novedad":
      return <NovedadForm code={panel.code} onDone={done} />;
    case "buscar":
      return <BuscarPanel />;
    case "reabrir":
      return <ReabrirForm month={panel.month} label={panel.label} onDone={done} />;
    case "confirmar":
      return (
        <ConfirmPanel
          title={panel.title}
          text={panel.text}
          confirmLabel={panel.confirmLabel}
          onCancel={done}
          onConfirm={async () => {
            const ok = await panel.onConfirm();
            if (ok) done();
            return ok;
          }}
        />
      );
  }
}
