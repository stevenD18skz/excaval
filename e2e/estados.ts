import type { Page } from "@playwright/test";

import { type Rol, tocar } from "./apoyo";

export interface Estado {
  nombre: string;
  ruta: string;
  /** Lo que debe existir en la base para poder abrirlo; si no está, la prueba se omite. */
  necesita?: string;
  pasos?: ((page: Page) => Promise<unknown>)[];
}

const toca =
  (nombre: RegExp, selector?: string) =>
  (page: Page): Promise<unknown> =>
    tocar(page, nombre, selector);
const primero = (selector: string) => async (page: Page) => {
  await page.locator(selector).locator("visible=true").first().click();
  await page.locator("[role=dialog]:visible").first().waitFor();
};

const FICHA = "main li [data-detail]";
const FICHA_CLIENTE = 'main li a[href*="cliente="]';
const ENVIAR = /^(Guardar|Anotar|Crear|Registrar|Enviar|Pagar|Poner)/;
const anotar = (opcion: RegExp) => [toca(/Anotar/), toca(opcion)];

/** Cada pantalla, ficha y formulario, también con sus errores a la vista. */
export const ESTADOS: Record<Rol | "PUBLICO", Estado[]> = {
  PUBLICO: [
    { nombre: "portada", ruta: "/" },
    { nombre: "entrar", ruta: "/login" },
    { nombre: "página no encontrada", ruta: "/no-existe-esta-pagina" },
  ],
  OWNER: [
    { nombre: "inicio", ruta: "/dashboard" },
    { nombre: "cobros", ruta: "/cobros" },
    { nombre: "cobros, cobradas", ruta: "/cobros", pasos: [toca(/^Cobradas/)] },
    { nombre: "cobros, solo vencido", ruta: "/cobros?f=vencidas" },
    { nombre: "cobros, con abono", ruta: "/cobros?f=abono" },
    { nombre: "cobros por cliente", ruta: "/cobros?tab=clientes" },
    { nombre: "pagos", ruta: "/pagos" },
    { nombre: "pagos, solo vencido", ruta: "/pagos?f=vencidos" },
    { nombre: "pagos, se repiten", ruta: "/pagos?f=repiten" },
    { nombre: "gastos", ruta: "/pagos?tab=gastos" },
    { nombre: "nómina", ruta: "/pagos?tab=nomina" },
    { nombre: "máquinas", ruta: "/maquinas" },
    { nombre: "máquinas, cuánto dejan", ruta: "/maquinas?vista=hora" },
    { nombre: "clientes", ruta: "/clientes" },
    { nombre: "cotizar, elegir máquina", ruta: "/presupuesto" },
    { nombre: "cotizar", ruta: "/presupuesto?maquina=EX-01" },
    { nombre: "máquinas, solo en taller", ruta: "/maquinas?mfilter=MAINTENANCE" },
    { nombre: "máquinas, con alertas", ruta: "/maquinas?mfilter=alertas" },
    { nombre: "pagos, filtro que no existe", ruta: "/pagos?f=no-existe" },
    { nombre: "resultados, empresa", ruta: "/resumen" },
    { nombre: "resultados, máquinas", ruta: "/resumen?ver=maquinas" },
    { nombre: "resultados, máquinas desde el inicio", ruta: "/resumen?ver=maquinas", pasos: [toca(/^Desde el inicio/)] },
    { nombre: "resultados, detalle del mes", ruta: "/resumen?ver=mes" },
    { nombre: "resultados, mes sin movimientos", ruta: "/resumen?mes=2026-08" },
    { nombre: "avisos", ruta: "/dashboard?panel=avisos" },
    { nombre: "aprobaciones", ruta: "/dashboard?panel=aprobaciones" },
    {
      nombre: "aprobar, confirmar",
      ruta: "/dashboard?panel=aprobaciones",
      necesita: '[role=dialog] button:has-text("Aprobar $")',
      pasos: [toca(/^Aprobar \$/)],
    },
    {
      nombre: "no aprobar, motivo",
      ruta: "/dashboard?panel=aprobaciones",
      necesita: '[role=dialog] button:has-text("No aprobar")',
      pasos: [toca(/^No aprobar/)],
    },
    {
      nombre: "buscar",
      ruta: "/dashboard?panel=buscar",
      pasos: [(page) => page.locator("[role=dialog] input").first().fill("andina")],
    },
    { nombre: "tu cuenta", ruta: "/dashboard", pasos: [toca(/tu cuenta|Socio de prueba/i)] },
    { nombre: "tu cuenta, quién puede entrar", ruta: "/dashboard", pasos: [toca(/tu cuenta|Socio de prueba/i), toca(/Quién puede entrar/)] },
    { nombre: "menú de anotar", ruta: "/dashboard", pasos: [toca(/Anotar/)] },
    { nombre: "anotar gasto, errores", ruta: "/dashboard", pasos: [...anotar(/^Gasto/), toca(ENVIAR)] },
    { nombre: "anotar algo por pagar, errores", ruta: "/dashboard", pasos: [...anotar(/^Algo por pagar/), toca(ENVIAR)] },
    { nombre: "nueva factura, errores", ruta: "/dashboard", pasos: [...anotar(/^Nueva factura/), toca(ENVIAR)] },
    { nombre: "me pagaron", ruta: "/dashboard", pasos: anotar(/^Me pagaron/) },
    { nombre: "ficha de factura", ruta: "/cobros", necesita: FICHA, pasos: [primero(FICHA)] },
    {
      nombre: "abono, errores",
      ruta: "/cobros",
      necesita: FICHA,
      pasos: [primero(FICHA), toca(/^Abonaron/), toca(/^Anotar pago/)],
    },
    {
      nombre: "ya pagó todo",
      ruta: "/cobros",
      necesita: FICHA,
      pasos: [primero(FICHA), toca(/^Ya pagó todo/)],
    },
    { nombre: "factura que no existe", ruta: "/cobros?factura=no-existe" },
    {
      nombre: "ya pagué",
      ruta: "/pagos",
      necesita: 'main button:has-text("Ya pagué")',
      pasos: [toca(/^Ya pagué/)],
    },
    { nombre: "ficha de cuenta por pagar", ruta: "/pagos", necesita: FICHA, pasos: [primero(FICHA)] },
    {
      nombre: "pagar la quincena, confirmar",
      ruta: "/pagos?tab=nomina",
      necesita: 'main button:has-text("Pagar la quincena"), main button:has-text("Pagar a los")',
      pasos: [toca(/^Pagar (la quincena|a los)/)],
    },
    { nombre: "ficha de gasto", ruta: "/pagos?tab=gastos", necesita: FICHA, pasos: [primero(FICHA)] },
    { nombre: "ficha de cliente", ruta: "/clientes", necesita: FICHA_CLIENTE, pasos: [(page) => page.locator(FICHA_CLIENTE).last().click()] },
    { nombre: "máquina, estado", ruta: "/maquinas?maquina=EX-01" },
    { nombre: "máquina, cuánto deja", ruta: "/maquinas?maquina=EX-01&mtab=rendimiento" },
    { nombre: "máquina, cuánto deja en 3 meses", ruta: "/maquinas?maquina=EX-01&mtab=rendimiento", pasos: [toca(/^Últimos 3 meses/)] },
    { nombre: "máquina, papeles", ruta: "/maquinas?maquina=VQ-01&mtab=documentos" },
    {
      nombre: "poner a trabajar, errores",
      ruta: "/maquinas?maquina=EX-01",
      pasos: [toca(/^Trabajando/), toca(/^Poner a trabajar/)],
    },
    { nombre: "cambiar estado desde la tarjeta", ruta: "/maquinas", pasos: [toca(/^Disponible$/, "main li button")] },
    {
      nombre: "enviar a taller, errores",
      ruta: "/maquinas?maquina=EX-01",
      pasos: [toca(/^En taller/), toca(/^Enviar a taller/)],
    },
    { nombre: "disponible, confirmar", ruta: "/maquinas?maquina=VQ-01", pasos: [toca(/^Disponible/)] },
  ],
  SECRETARY: [
    { nombre: "inicio", ruta: "/dashboard" },
    { nombre: "pagos", ruta: "/pagos" },
    { nombre: "menú de anotar", ruta: "/dashboard", pasos: [toca(/Anotar/)] },
  ],
  ACCOUNTANT: [
    { nombre: "inicio", ruta: "/dashboard" },
    { nombre: "cobros", ruta: "/cobros" },
    { nombre: "máquinas", ruta: "/maquinas" },
    { nombre: "resultados, detalle del mes", ruta: "/resumen" },
    { nombre: "resultados, empresa", ruta: "/resumen?ver=empresa" },
  ],
  OPERATOR: [
    { nombre: "inicio", ruta: "/operario" },
    { nombre: "horómetro, errores", ruta: "/operario", pasos: [toca(/^Anotar horómetro/), toca(/^(Guardar|Enviar)/)] },
    { nombre: "tanqueo, errores", ruta: "/operario", pasos: [toca(/^Anotar tanqueo/), toca(/^(Guardar|Enviar)/)] },
    { nombre: "novedad, errores", ruta: "/operario", pasos: [toca(/^Reportar novedad/), toca(/^(Guardar|Enviar)/)] },
  ],
};
