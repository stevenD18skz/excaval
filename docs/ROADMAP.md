# EXCAVAL — Plan de desarrollo

> Orden acordado (D-016, D-017): **0) quitar lo que miente → 1) legibilidad → 2) datos reales → 3) navegación y flujos nuevos → 4) avisos y contador → 5) después de validar**.
> Las fases 0 y 1 son casi solo de presentación: se pueden mostrar al cliente mientras se construye la 2.
> Cada tarea cita su decisión. Marcar `[x]` al terminar y anotar el commit.

---

## Fase 0 · Arreglar lo que miente (prototipo, sin backend)
Objetivo: que ninguna cifra ni botón engañe al dueño en una demo. Criterios de entrada en D-020.

**Estado:** terminada en la rama `fase-0/arreglar-lo-que-miente` (dic 2026). Revisión: Codex.

- [x] **Reloj de prueba**: `today()` en `America/Bogota`, que se puede fijar en desarrollo. Retirar `TODAY_SHORT = "26 jul"`. `store.ts:23` · D-020
- [x] **Semilla coherente**: cada factura `PAID` con su `Payment`; ejemplos de abono parcial, liquidación, cambio de mes y quincena. `seed-data.ts` · D-020
- [x] **Cifra héroe = balance del mes** ("Diciembre: entró más de lo que salió" + diferencia), calculada con **cobros reales** (payments), no con lo facturado. Retirar "Ganancia neta · Libre". `aggregates.ts:76`, `dashboard/page.tsx` · D-005
- [x] **"Ya pagó todo" crea un `Payment` por el saldo**; "Deshacer" lo elimina. `store.ts:96` · D-004, D-020
- [x] **Nómina**: pagar a un operario crea un `Expense` `SUELDO` y lo marca pagado. `payroll-row.tsx`, `store.ts` · D-020
- [x] **Clientes con facturas PARTIAL no aparecen "Al día"**. `clientes-view.tsx:33`, `client-detail-content.tsx:31`
- [x] **Tarjeta de factura muestra el saldo que falta**, no el total original. `invoice-card.tsx:65`
- [x] **Meses ficticios feb–jun**: retirarlos del gráfico o marcarlos "datos de ejemplo". `aggregates.ts:63`
- [x] **Quitar controles sin función**: lupa y buscador de escritorio. El botón de foto se marca "Próximamente" en vez de fingir que guarda (la foto real va en la Fase 2, D-017).
- [x] **Aviso visible "Modo demostración: los datos no se guardan"** mientras se use `sessionStorage`.
- [x] **`persist` versionado** (`version` + `migrate`). · D-020
- [x] `AUTH_SECRET` obligatorio en producción: fallar al arrancar si falta. `auth/token.ts:29`

## Fase 1 · Legibilidad (identidad intacta)
Objetivo: pasar la [lista de chequeo de DISENO.md](./DISENO.md#9-lista-de-chequeo-por-pantalla) en todas las pantallas existentes.

**Estado:** código terminado en la rama `fase-1/legibilidad` (dic 2026), detalles en D-023. Medido a 390px en todas las pantallas: ningún texto < 14px salvo la nav (13px), ningún toque < 48px y nada se desborda a lo ancho. Falta la prueba con el cliente.

- [x] Tokens tipográficos y de color en `globals.css` (D-003, D-011). Barlow 400/500/600/700 en `layout.tsx`.
- [x] Componentes compartidos: `SectionLabel`, `StatCard`, `StatusBadge`, `Plate`, `Segmented`, `Money`, `BottomNav`, `MobileHeader`, `DesktopTopbar`, `Sidebar`.
- [x] `ui/button.tsx`: alto por defecto 48px en móvil, principal 56px, sin `uppercase`; botón cerrar de `sheet`/`dialog` 48×48.
- [x] `ui/input.tsx`: 56px de alto, texto 18px, etiqueta visible arriba.
- [x] Reemplazar los 170 `text-[9–12.5px]` por tokens, pantalla por pantalla.
- [x] Retirar `Blueprint` (salvo la tarjeta héroe), `doc-hatch` y `egreso-hatch` de los datos. · D-001
- [x] Códigos → nombres: categorías con icono + palabra; factura con el cliente como título; máquina con nombre + placa. · D-012
- [x] `<h1>` por pantalla, `prefers-reduced-motion`, foco con anillo doble.
- [x] Lint: prohibir `text-[` < 13px y `text-text-4` en texto informativo.
- [ ] **Prueba con el cliente:** un dueño, celular propio, al aire libre. Tareas: "¿cuánto te deben?", "¿cómo va el mes?". Cronometrar y anotar dudas.

## Fase 2 · Datos reales (Supabase + modelo nuevo)
Ver [DATOS.md](./DATOS.md). Usuarios iniciales: 3 socios + secretaria + contador (D-021).

**Estado:** terminada en la rama `fase-2/datos-reales` (dic 2026). Revisión técnica: Claude (Codex no estuvo disponible). Falta solo la carga inicial con la secretaria, que es trabajo humano.

- [x] Supabase Auth + `memberships` + roles; retirar el usuario fijo. · D-002
- [x] Migraciones versionadas en `supabase/migrations/`; tipos generados.
- [x] Funciones Postgres: anotar movimiento, reversar ("Deshacer", D-018), solicitar/aprobar anulación, cerrar mes. Cada una en una transacción y con auditoría.
- [x] RLS en todas las tablas; pruebas automáticas por rol.
- [x] Storage privado `soportes` y `maquinas`; **foto real** de máquina con `capture="environment"`, compresión en el cliente (≤ 1600px), límite 10 MB y mensaje claro si falla. La foto de soportes (recibos) llega con "Anotar gasto" en la Fase 3. · D-010, D-017, D-026
- [x] Capa de datos: Server Components para leer, Server Actions para escribir; estados "Guardando… / Guardado / No se pudo guardar: reintentar". Zustand se retiró: el estado de interfaz vive en la URL. · D-025
- [x] Las pantallas existentes (Fase 1) leen del servidor mediante un adaptador a los tipos visuales.
- [ ] Carga inicial con la secretaria: saldo inicial, cartera viva, pagos pendientes, flota, operarios. · D-007
- [x] Retirar `persist`, `resetDemo` y `seed-data` del panel real (el seed queda para desarrollo).

## Fase 3 · Navegación y flujos nuevos (sobre datos reales)

**Estado:** terminada en la rama `fase-3/navegacion-y-flujos` (dic 2026). Diseño y revisión de UX: Antigravity. Decisiones D-029 a D-033. Falta la prueba con el cliente.

- [x] Nav nueva: Inicio · Cobros · ＋ Anotar · Pagos · Máquinas; escritorio con barra lateral. · D-009
- [x] Inicio nuevo: Para atender → 3 vencimientos → balance del mes → máquinas → alertas. · D-005, [DISENO.md §10](./DISENO.md#10-pantallas-clave)
- [x] **Anotar factura** (cliente, concepto, máquina, monto, fecha, vence, foto).
- [x] **Anotar algo por pagar** (tercero, monto, fecha, categoría, máquina, "se repite cada quincena / mes / año"); cuotas generadas por calendario. Probar con los ejemplos de D-022 (parqueadero por máquina, nómina, leasing, SOAT). · D-008, D-022
- [x] **Aprobación de pagos**: lo que anota la secretaria queda "Pendiente de aprobar" (previsto) o "Por revisar" (ya hecho) hasta que un socio lo apruebe; bandeja de aprobación para los socios. · D-014, D-021
- [x] **"Ya pagué"** sobre algo por pagar: monto (total o parcial) + comprobante → movimiento.
- [x] **Anotar gasto de contado** en una pantalla, foto primero. · D-010
- [x] **Me pagaron**: "Abonaron" (atajos mitad / saldo) y "Ya pagó todo" en la tarjeta.
- [x] **Cobrar por WhatsApp** con mensaje prellenado (cliente, concepto, saldo). · D-006 etapa A
- [x] **Campana** con contador + "Para atender" en el Inicio (avisos dentro de la app). · D-006 etapa A
- [x] **Nómina**: "Pagar" por operario y "Pagar quincena".
- [x] **Cambiar estado de máquina** en 2 toques; al pasar a "Trabajando", elegir cliente/obra.
- [x] Crear cliente / proveedor / operario desde cualquier selector ("＋ Nuevo").
- [x] "Sin soporte" visible y en "Para atender" hasta que se suba la foto.
- [x] Menú de perfil (cerrar sesión, usuarios para el dueño).
- [x] Estados vacíos, de carga y de error en cada lista.
- [ ] **Prueba con el cliente (pendiente, trabajo humano):** dueño + secretaria. "Anota este gasto con foto" (< 60 s), "anota la cuota del leasing", "registra que Constructora Andina abonó $ 5.000.000".

## Fase 4 · Avisos y contador

**Estado:** terminada en la rama `fase-4/avisos-y-contador` (dic 2026). Diseño: Antigravity. Decisiones D-035 a D-037. Falta probar los avisos en un Android real con la app publicada (HTTPS).

- [x] Trabajo diario 6:00 a.m. (America/Bogota): genera recordatorios y cuotas recurrentes. · D-006, D-008
- [x] PWA instalable + notificaciones push (todos usan Android). · D-006 etapa B, D-019
- [x] Resumen mensual para el contador.
- [x] Exportar mes a Excel/CSV + ZIP de soportes.
- [x] Cierre de mes.
- [x] Buscador global (cliente, máquina, factura).
- [x] Registro de "Cobrar por WhatsApp" en la factura. · D-015

## Fase 5 · Después de validar

**Estado:** terminada en la rama `fase-4/avisos-y-contador` (dic 2026), salvo WhatsApp Business API, que necesita la cuenta de Meta del cliente. Diseño y revisión: Antigravity. Decisiones D-038 a D-042.

- [ ] WhatsApp Business API para avisos automáticos. · D-006 etapa C · requisitos del cliente en D-041
- [x] Rentabilidad por máquina con horas trabajadas (horómetro). · D-039
- [x] Acceso para operarios (reportar horas, novedades, combustible). · D-038
- [x] Vencimientos de documentos de máquina (SOAT, técnico-mecánica, pólizas) con aviso. · D-040
- [ ] **Si llegan usuarios con iPhone:** resumen diario por correo e instrucciones para instalar la app desde Safari. · D-019

## Rediseño

**Estado:** primera versión publicada (dic 2026, D-043 a D-049). Segunda versión, tarjetas y gráficas, publicada (D-050). Tercera, vuelve la identidad negra y amarilla con cinta de peligro (D-051), con tarjetas completas (D-052). Cuarta, revisada por tres socios: fichas gráficas e iconos propios (D-053).

- [x] Identidad, listas y hojas nuevas en toda la app, operario, login y portada.
- [x] Tarjetas en Pagos y Cobros, Resultados de la empresa y de cada máquina con gráficas. · D-050
- [x] Revisión de los tres socios: fichas gráficas, papeles, iconos propios y pagos repetidos. · D-053
- [ ] Cambiar las fotos, recibos y PDF de prueba por los reales antes de operar. · D-053
- [ ] Fotos reales de obras y máquinas, y textos de la empresa (los entrega el cliente). · D-047
- [ ] Probarlo a pleno sol con un socio en su propio celular.

---

## Cómo trabajamos con los tres agentes

| Momento | Quién | Qué |
|---|---|---|
| Antes de una fase | Claude | Divide la fase en tareas y escribe criterios de aceptación |
| Decisión de diseño | Antigravity propone · Claude decide | Queda en DECISIONES.md |
| Decisión de datos/arquitectura | Codex propone · Claude decide | Queda en DECISIONES.md |
| Implementación | Claude o Codex (por tarea) | Rama por tarea, commit pequeño |
| Revisión | El agente que **no** implementó | Codex revisa código (`codex review`); Antigravity revisa pantallas contra DISENO.md |
| Desacuerdo | Los tres exponen · Claude resuelve con base en PRODUCTO.md | Si toca el negocio → pregunta al cliente (❓) |

## Preguntas abiertas para el cliente
- **D-014:** ¿Lo que anota un socio también necesita la aprobación de otro socio? (Supuesto actual: no.)
- **D-022:** Lista real de pagos recurrentes, para la carga inicial (hoy se usan ejemplos).
- Nombres y correos de los 5 usuarios iniciales (3 socios, secretaria, contador): para la Fase 2.
