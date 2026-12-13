# Antigravity · Especificación UX/UI de la Fase 4 (dic 2026)

> Base de lo construido en la Fase 4. Objeciones aceptadas y diferencias en DECISIONES D-035 a D-037.


Especificación UX/UI de la **Fase 4 (Avisos y contador)** sobre el sistema actual ([DISENO.md](file:///C:/Users/braya/Desktop/excaval/docs/DISENO.md), [DECISIONES.md](file:///C:/Users/braya/Desktop/excaval/docs/DECISIONES.md), [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css)): `#FFC20A`, `#141414`, `#FFFFFF`, radio `0px`, Barlow y Barlow Condensed (solo ≥ 20px), texto informativo ≥ 14px (13px solo en nav inferior), base 17px móvil / 16px escritorio, toques ≥ 48×48px, botón principal 56px, foco con anillo doble y estado siempre con color + icono + palabra.

---

## 1. Avisos con la app cerrada (Push en Android + PWA)

### 1a) Cuándo y cómo pedir permiso

- **Regla:** nunca llamar `Notification.requestPermission()` al cargar la app ni al iniciar sesión. Solo al tocar un botón explícito del usuario.
- **Quién lo ve:** solo **Socio** y **Secretaria**. Oculto por completo para **Contador**.
- **Dos ubicaciones:**
  1. **Tarjeta en el Inicio** ([dashboard/page.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/dashboard/page.tsx)): debajo del bloque **Balance del mes** y encima de **Máquinas**. Solo aparece si `Notification.permission === "default"`, no fue descartada hace < 14 días (`localStorage` por dispositivo) y no está mostrándose la tarjeta de instalar PWA (máximo 1 tarjeta de configuración a la vez en el Inicio).
     - Contenedor: `border-2 border-ink bg-accent-100 p-4`, icono `BellRing` (24px, `aria-hidden`).
     - Título (`text-section font-semibold text-ink`): `Recibe un aviso a las 6:00 a. m.`
     - Cuerpo (`text-body text-text-2`): `Te avisamos en el celular cuando algo vence o falta aprobar, sin tener que abrir la app.`
     - Botones (`gap-2`, apilados en móvil con principal arriba, 2 columnas en `sm:`):
       - Principal amarillo (`h-12`): **`Activar avisos en este celular`**
       - Secundario `ghost` (`h-12`): **`Ahora no`** (oculta 14 días en este dispositivo).
  2. **Sección fija en Perfil** ([perfil-panel.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/perfil-panel.tsx)): arriba de `Usuarios de la empresa` y `Cerrar sesión`. Título (`text-meta font-semibold text-text-2`, icono `Bell`): **`Avisos en este celular`**.

| Estado en este dispositivo | Qué se muestra en Perfil | Botón / acción | Efecto desde la tarjeta del Inicio |
|---|---|---|---|
| **Sin decidir (`default`)** | `Activa los avisos para recibir un resumen a las 6:00 a. m. si hay algo pendiente.` | Botón amarillo `h-12 w-full`: **`Activar avisos en este celular`** | Muestra `"Activando..."` mientras pide permiso. |
| **Activado (`granted` + suscripción guardada)** | `StatusBadge` verde (`working`, icono `Check`): **`Activados`**. Texto: `Recibirás un solo aviso diario a las 6:00 a. m. cuando haya algo por atender.` | Botón `outline` `h-12 w-full`: **`Enviar aviso de prueba`** + botón `ghost` `h-12 w-full`: **`Desactivar en este celular`** | Desaparece + toast 8 s: `"Listo. Te avisaremos a las 6:00 a. m. cuando haya algo pendiente."` |
| **Desactivado por el usuario (`granted`, sin suscripción)** | `StatusBadge` gris (`off`, icono `BellOff`): **`Desactivados`**. Texto: `Este celular no recibirá avisos hasta que los vuelvas a activar.` | Botón amarillo `h-12 w-full`: **`Activar avisos en este celular`** | No vuelve a mostrarse en Inicio (decisión del usuario). |
| **Bloqueado (`denied`)** | `StatusBadge` rojo (`maintenance`, icono `AlertTriangle`): **`Bloqueados en el celular`**. Texto: `Le dijiste que no al navegador. Para activarlos: toca el candado arriba junto a la dirección, entra a Permisos y activa Notificaciones. Luego vuelve aquí.` | Botón `outline` `h-12 w-full`: **`Ya los activé, comprobar`** | Desaparece + toast 8 s: `"No activaste los avisos. Si cambias de opinión, los encuentras en Tu cuenta."` |
| **No soportado (sin `Notification` o `PushManager`)** | `StatusBadge` gris (`off`, icono `Info`): **`No disponible aquí`**. Texto: `Este navegador no permite avisos con la app cerrada. Abre EXCAVAL en Chrome de Android para activarlos.` | Ninguno (sin botón muerto) | No se muestra. |
| **Error al guardar suscripción** | Caja roja: `No se pudieron activar los avisos. Revisa la señal e intenta de nuevo.` | **`Reintentar`** | Toast de error + botón `Reintentar`. |

### 1b) Invitar a instalar la app en Android (PWA)

- **Cuándo aparece:** solo en móvil Android cuando NO está corriendo instalada (`!window.matchMedia("(display-mode: standalone)").matches`). Visible para **los 3 roles**.
- **Dónde vive:**
  1. **En Inicio** (debajo de **Balance del mes**): tiene prioridad sobre la tarjeta de avisos si el usuario aún no la instala (máximo 1 tarjeta a la vez). Si toca **`Ahora no`**, se oculta 14 días en ese celular y al siguiente acceso se ofrece la de avisos.
  2. **En Perfil** ([perfil-panel.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/perfil-panel.tsx)): sección **`Instalar EXCAVAL en tu celular`**. Si ya está instalada (`standalone`), muestra línea con `Check`: `App instalada en este celular`.
- **Contenedor:** `border border-ink bg-surface p-4`, icono `Smartphone` (24px).
  - Título (`text-section font-semibold text-ink`): **`Pon EXCAVAL en tu pantalla de inicio`**
  - Cuerpo (`text-body text-text-2`): `Ábrela con un toque, igual que WhatsApp, sin buscar la página en Chrome.`
- **Comportamiento en 2 casos:**
  - **Si Chrome entrega `beforeinstallprompt`:** botón amarillo `h-12` **`Instalar EXCAVAL`** (dispara el prompt nativo) + en Inicio botón `ghost` **`Ahora no`**. Toast al aceptar: `"EXCAVAL se está agregando a tu pantalla de inicio."`
  - **Si no hay `beforeinstallprompt` (o al tocar `Cómo instalarla`):** muestra caja con **2 pasos numerados** (`1.` y `2.`):
    1. `Toca los tres puntos (⋮) arriba a la derecha en Chrome.`
    2. `Toca "Agregar a la pantalla principal" y luego "Instalar".`
    - Nota debajo (`text-meta text-text-2`): `Quedará el icono amarillo de EXCAVAL junto a tus demás apps.`

### 1c) Reglas de notificación (6:00 a. m. hora Colombia, 1 por persona por día)

- **Regla base:** el trabajo diario corre a las **6:00 a. m. `America/Bogota`**. Genera **máximo 1 notificación por persona por día**. Si no hay nada para esa persona, no envía nada. Si una obligación se salda, aprueba o anula antes de las 6:00 a. m., se excluye.
- **Responsable (hasta tener asignación explícita):** para `3 días antes` y `el día`, el responsable es la **Secretaria** (y el socio creador si no hay secretaria activa). Ver **Objeción 2**.
- **Destino con panel automático:** `PanelProvider` ([panel-context.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/panel-context.tsx)) lee `?panel=avisos` o `?panel=aprobaciones` al montar en `/dashboard`, abre esa hoja y limpia el parámetro con `router.replace`.

| Evento | Quién recibe | Cuándo (6:00 a. m. COL) | Título (caso único) | Cuerpo (caso único, máx. 2 líneas) | Al tocar lleva a |
|---|---|---|---|---|---|
| **3 días antes** | Responsable (Secretaria) | `due_on = hoy + 3 días` y `saldo > 0` | `Vence en 3 días` | 1 ítem: `{Tercero} · $ {saldo} ({Cobro o Pago}).` / Varios: `{N} cuentas vencen en 3 días por $ {total}.` | 1 cobro: `/cobros?factura={id}` · 1 pago: `/pagos?tab=por-pagar&f=semana` · Varios: `/dashboard?panel=avisos` |
| **El día** | Responsable (Secretaria) + 3 Socios | `due_on = hoy` y `saldo > 0` | `Vence hoy` | 1 ítem: `{Tercero} · $ {saldo}. Toca para revisar.` / Varios: `Hoy vencen {N} cuentas por $ {total}.` | 1 cobro: `/cobros?factura={id}` · 1 pago: `/pagos?tab=por-pagar&f=semana` · Varios: `/dashboard?panel=avisos` |
| **Vencido (diario)** | 3 Socios | `due_on < hoy` y `saldo > 0` (cada día hasta saldar o anular) | `Tienes {N} vencido(s)` | `{C} cobro(s) por $ {totalCobros} y {P} pago(s) por $ {totalPagos}.` (omite la parte en 0) | Solo cobros: `/cobros?f=vencidas` · Solo pagos: `/pagos?f=vencidos` · Ambos: `/dashboard?panel=avisos` |
| **Pagos por aprobar** | 3 Socios | Hay `Por aprobar` (o `Por revisar`) | `{N} pago(s) por aprobar` | `La secretaria anotó {N} pago(s) por $ {total}. Toca para aprobar.` (si solo hay `Por revisar`: `{N} pago(s) por revisar por $ {total}.`) | `/dashboard?panel=aprobaciones` |
| **No aprobado** | Secretaria | Hay pagos propios rechazados sin corregir | `{N} pago(s) no aprobado(s)` | 1 ítem: `{Socio} no aprobó {Proveedor} ($ {monto}). Mira el motivo.` / Varios: `{N} pagos no aprobados. Toca para ver los motivos.` | `/pagos?tab=por-pagar` |
| **Resumen combinado (≥ 2 eventos el mismo día)** | Socio o Secretaria | Cuando a la persona le coinciden ≥ 2 categorías a las 6:00 a. m. | `EXCAVAL · {Total} para atender hoy` | Máx. 2 líneas en orden de prioridad. **Socio:** `{V} vencidos · {A} por aprobar · {H} vencen hoy.` **Secretaria:** `{R} no aprobados · {H} vencen hoy · {P} vencen en 3 días.` (omite ceros) | `/dashboard?panel=avisos` |

---

## 2. Resumen mensual para el contador (`/resumen`)

### Acceso a `/resumen`
- **Escritorio (`Sidebar`):** enlace **`Resumen del mes`** (icono `FileSpreadsheet`) en `NAV_SECONDARY` arriba de `Clientes`, visible para **todos los roles** (`writeOnly: false`).
- **Móvil:**
  - **Contador:** en [dashboard/page.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/dashboard/page.tsx), botón amarillo ancho completo `h-14` justo debajo de **Balance del mes**: **`Ver resumen del mes y descargar`** -> `/resumen`. (Además ver **Objeción 4** para sumarlo al `BottomNav` del contador.)
  - **Socio y Secretaria:** botón `outline` `h-12` **`Resumen del mes y cierre`** debajo de **Balance del mes** en Inicio, y enlace `Resumen del mes` en `PerfilPanel`.

### Selector de mes
- Mismo componente de `Pagos -> Gastos` ([pagos-view.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/pagos/pagos-view.tsx#L240-L255)): `<` (`48×48`, `aria-label="Mes anterior"`) · **`Diciembre 2026`** + `StatusBadge` (`En curso` / `Abierto` / `Mes cerrado`) · `>` (`48×48`, deshabilitado en el mes actual).
- Guarda el mes en la URL: `/resumen?mes=2026-11`. Default: mes actual (para el contador, si hoy es día 1 a 10 del mes y el mes actual tiene 0 movimientos, mostrar aviso con botón 1 toque: `Ver {mes anterior}`).

### Bloques en `/resumen` (orden exacto de arriba abajo)

| Orden | Bloque | Qué cifras y contenido muestra | Reglas de diseño |
|---|---|---|---|
| **1** | **Selector de mes y estado** | `< Mes Año >` + badge `En curso` (amarillo, `Clock3`), `Abierto` (gris, `LockOpen`) o `Mes cerrado` (verde, `Lock`). Si está cerrado: `"Cerrado por {Socio} el {fecha}"`. | Si el mes anterior ya terminó y sigue abierto (solo Socio), aviso breve con enlace `#cierre-de-mes`: `"Este mes ya terminó y sigue abierto."` |
| **2** | **Acciones de descarga e impresión** | 3 botones `min-h-12`: **`Descargar Excel`**, **`Descargar soportes (ZIP)`** y **`Imprimir o guardar PDF`** (icono `Printer`). | En móvil: apilados (o `Excel` full width + fila 2 columnas debajo). Para el Contador, `Descargar Excel` usa amarillo primario. |
| **3** | **Pendientes contables del mes** *(solo si ≥ 1)* | Caja `border-2 border-status-available-border bg-status-available-bg p-3`: lista con conteo exacto del mes: `{A} gastos sin foto de soporte ($ {monto})`, `{B} pagos de la secretaria por revisar`, `{C} pagos por aprobar que vencen en {mes}`. | Cada ítem enlaza al filtro correspondiente (`/pagos?tab=gastos&cat=sin-soporte`, bandeja de aprobaciones). Solo lectura para Contador. |
| **4** | **Balance de caja del mes** | Tarjeta héroe negra (`Blueprint tone="dark"`): título `"{Mes} {Año}: entró más de lo que salió"`, cifra `+ $ X` / `− $ X`, 2 columnas **Entró** (`{N} cobros`) y **Salió** (`{M} gastos y sueldos`). Si existe `opening_cash_cop` (D-007): cuarta línea `"Saldo inicial: $ A · Plata aprox. al corte de {mes}: $ B"`. | Nota al pie: `"Base caja: cuenta solo la plata que entró o salió en {mes}."` |
| **5** | **Facturación y cartera del mes** | 3 tarjetas (`grid-cols-1 sm:grid-cols-3 gap-3`): **Facturado en {mes}** (`$ F` · `{N} facturas emitidas`), **Cobrado en {mes}** (`$ C` · `{M} abonos`), **Cartera pendiente hoy** (`$ P` · `{K} facturas con saldo`). | Separa facturación emitida (causación) de dinero cobrado (caja). |
| **6** | **Salidas por categoría** | Lista/tabla limpia ordenada de mayor a menor monto: `CategoryIcon` + categoría + `{N} registros` + `%` + monto `$ X`. Fila final en negrita (`border-t-2 border-ink`): **`Total salidas`**. | Incluye `Sueldos`. En móvil, cada fila `min-h-14` sin scroll horizontal. |
| **7** | **Nómina del mes** | Resumen de las 2 quincenas (`1ra quincena` y `2da quincena`): `Pagados {P} de {T}` y monto pagado de cada una + **`Total nómina`**. Botón desplegable `48px` **`Ver detalle por operario`** (nombre, Q1, Q2, total). | Plegado por defecto en pantalla; siempre visible al imprimir/PDF. |
| **8** | **Movimientos del mes** | Filtro `Segmented`: `Todos ({N})` · `Entradas ({E})` · `Salidas ({S})`. Filas `occurred_on DESC`: fecha, badge `Entrada`/`Salida`, tercero y concepto, categoría o `Factura {ref}`, medio de pago, soporte (`Ver soporte` o badge rojo `Sin soporte`), monto tabular. | Muestra 20 iniciales + botón `48px` **`Ver todos los {N} movimientos`** (en impresión salen todos). |
| **9** | **Cierre de mes** | Bloque definido en la sección 4 (acciones solo para Socio; estado solo lectura para Secretaria y Contador si ya está cerrado). | Ancla `id="cierre-de-mes"`. |

### Imprimir o guardar en PDF desde el celular
- Al tocar **`Imprimir o guardar PDF`**: muestra toast breve `"Elige Guardar como PDF en la pantalla de impresión."` y ejecuta `window.print()`.
- Reglas `@media print` en [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css):
  - Ocultar (`print:hidden`): `MobileHeader`, `BottomNav`, `Sidebar`, `DesktopTopbar`, barra de descargas, filtros, botones `Ver soporte` y controles de cierre/reapertura.
  - Mostrar cabecera de impresión (`hidden print:block`): **`EXCAVAL` · `Resumen mensual de {Mes} {Año}`**, estado (`Mes cerrado por {Socio} el {fecha}` o `Borrador: mes abierto`), `"Generado el {fecha} por {usuario}"`.
  - Convertir la tarjeta héroe negra a fondo `#FFFFFF` con borde `2px solid #141414` y texto `#141414` para legibilidad e impresión limpia.
  - Forzar `break-inside: avoid` en bloques y filas; `@page { size: letter; margin: 14mm; }`.

### Estados de `/resumen`
- **Vacío:** `EmptyState` con título `No hay movimientos en {mes} {año}`, texto `Todavía no se anotaron cobros ni gastos en este mes.` (mantiene selector `< >` arriba; oculta botones de descarga).
- **Carga:** skeletons rectangulares con la altura de las tarjetas + texto `"Cargando resumen del mes..."`.
- **Error:** caja roja `No se pudo cargar el resumen`, texto `"Revisa tu conexión a internet e intenta de nuevo."` y botón `48px` **`Reintentar`**.

---

## 3. Exportar el mes (Excel CSV + Soportes ZIP)

- **Ubicación:** Bloque 2 de `/resumen`, visible para **Socio, Secretaria y Contador**.
- **Botones (`min-h-12`):**
  1. **`Descargar Excel`** (icono `Download`). Genera CSV con BOM UTF-8 (`\uFEFF`), separador `;` y saltos `\r\n` para que Excel en español abra columnas, tildes y `ñ` sin configuración manual. Deshabilitado si hay 0 movimientos.
  2. **`Descargar soportes (ZIP)`** (icono `FolderArchive`, con subtítulo o contador: `Descargar soportes ({N})`). Si hay 0 soportes en el mes: deshabilitado + ayuda visible `"No hay fotos ni PDF de soportes en este mes."`
- **Feedback:** mientras genera, botón deshabilitado con spinner (`"Preparando Excel..."` / `"Preparando ZIP..."`). Al iniciar descarga: toast `"Descargando {archivo}."`. Si falla: `"No se pudo generar el archivo. Revisa la señal e intenta de nuevo."` + `Reintentar`.
- **Nombres de archivo:**
  - Excel (CSV): `EXCAVAL-movimientos-{YYYY}-{MM}.csv` (ej. `EXCAVAL-movimientos-2026-12.csv`).
  - ZIP: `EXCAVAL-soportes-{YYYY}-{MM}.zip` (ej. `EXCAVAL-soportes-2026-12.zip`).
- **Archivos dentro del ZIP:**
  - `entradas/{YYYY-MM-DD}_{Referencia-o-Cliente}_{id4}.{ext}`
  - `salidas/{YYYY-MM-DD}_{Categoria}_{Tercero-o-Concepto}_{id4}.{ext}`
  - Nombres normalizados sin caracteres prohibidos por Windows (`/\:*?"<>|`).

### Columnas exactas del archivo CSV (en orden, filas ordenadas por `Fecha ASC`)

| Orden | Encabezado exacto | Contenido y reglas |
|---|---|---|
| 1 | `Fecha` | `YYYY-MM-DD` (`occurred_on`) |
| 2 | `Tipo` | `Entrada`, `Salida`, `Reverso entrada` o `Reverso salida` |
| 3 | `Categoría` | Etiqueta legible (`Cobro factura`, `Combustible (ACPM)`, `Repuestos`, `Sueldos`, etc.) |
| 4 | `Tercero` | Nombre de cliente, proveedor u operario (vacío si gasto general) |
| 5 | `NIT o cédula` | `parties.tax_id` (vacío si no tiene) |
| 6 | `Concepto` | Descripción de la factura o gasto |
| 7 | `Factura o referencia` | `obligations.reference` (ej. `FAC-0182`, vacío si no tiene) |
| 8 | `Máquina` | Placa (`EX-01`) o vacío (nunca guion) |
| 9 | `Medio de pago` | `Transferencia`, `Efectivo` u `Otro` |
| 10 | `Valor (COP)` | Entero sin `$` ni puntos: positivo en entradas/reverso salida, negativo en salidas/reverso entrada (listo para `=SUMA()`) |
| 11 | `Estado de revisión` | `Anotado por socio`, `Revisado` o `Por revisar` |
| 12 | `Anotado por` | Nombre del usuario que lo registró |
| 13 | `Tiene soporte` | `Sí` o `No` |
| 14 | `Archivo soporte` | Ruta exacta dentro del ZIP (si hay varios, separados por ` | `), vacío si no tiene |
| 15 | `Nota` | Nota del pago o motivo de reverso |

*Seguridad CSV:* anteponer `'` a cualquier celda de texto que empiece por `=`, `+`, `-` o `@` para evitar inyección de fórmulas en Excel.

---

## 4. Cierre de mes (solo Socios)

- **Ubicación:** Bloque 9 de `/resumen` (`id="cierre-de-mes"`). Solo **Socio** ve los botones de cerrar y reabrir.

### Estados del bloque "Cierre de mes"

| Estado del mes | Qué ve el Socio | Qué ven Secretaria y Contador |
|---|---|---|
| **Mes en curso** | Caja `bg-surface border border-divider p-4`, icono `Clock3`, título **`Cierre de {mes}`**, texto: `Podrás cerrar {mes} a partir del 1 de {mes siguiente}.` Sin botón. | No ven este bloque. |
| **Mes terminado, abierto** | Caja `border-2 border-ink p-4`: título **`Cerrar {Mes} {Año}`**, resumen (`Entró $ X · Salió $ Y · {N} movimientos`), advertencias (ver abajo), explicación (`"Al cerrar el mes, nadie podrá agregar ni cambiar movimientos con fecha de {mes}."`), botón `h-14 w-full` **`Cerrar {Mes} {Año}`**. | No ven el botón. En el encabezado solo ven badge `Abierto`. |
| **Mes cerrado** | Caja `border border-status-working bg-status-working-bg p-4`, icono `Lock`: título **`{Mes} {Año} está cerrado`**, texto `"Cerrado por {Socio} el {fecha}."`, subtexto `"No se pueden agregar ni modificar movimientos con fecha de este mes."` Si tuvo reapertura previa: `"Reabierto antes por {Socio} el {fecha}: {motivo}"`. Debajo, botón `outline` `h-12`: **`Reabrir {Mes} {Año}`**. | Ven la misma caja verde de confirmación (`{Mes} {Año} está cerrado` + quién y cuándo), **sin** el botón `Reabrir`. |

### Advertencias antes de cerrar (en el bloque y en la confirmación)
1. **Gastos sin soporte del mes (`> 0`):** icono `AlertTriangle` + **`{N} gastos sin foto de soporte ($ {monto})`** + enlace `Ver gastos sin soporte` (`/pagos?tab=gastos&cat=sin-soporte`).
2. **Pagos de secretaria sin revisar del mes (`> 0`):** icono `ClipboardCheck` + **`{M} pagos de la secretaria sin revisar`** + botón `Revisar ahora` (abre `aprobaciones`).
3. **Si ambos son 0:** línea verde con `Check`: **`Todo listo: todos los gastos tienen soporte y no hay pagos por revisar.`**

### Confirmación de cierre (Sheet móvil / Dialog escritorio)
- Título: **`¿Cerrar {Mes} {Año}?`**
- Cuerpo: resumen `Entró $ {entro} · Salió $ {salio} · {total} movimientos.`
  - Si hay advertencias, caja amarilla `border-2 border-status-available-border`: `Aún hay {N} gastos sin soporte y {M} pagos sin revisar. Puedes cerrar igual o revisar primero.` (Ver **Objeción 3** sobre bloquear `Por revisar`.)
  - Texto: `Nadie podrá anotar ni anular pagos en {mes} hasta que un socio lo reabra.`
- Botones (`h-12`, apilados en móvil con principal arriba): **`Sí, cerrar {Mes} {Año}`** (amarillo) y **`Cancelar`** (outline).
- Toast: **`"{Mes} {Año} quedó cerrado."`**

### Efecto visual de un mes cerrado en el resto de la app
- En `Pagos -> Gastos` y `Pagos -> Nómina` al elegir un mes cerrado: banda superior `border border-status-working bg-status-working-bg p-3` con icono `Lock`: **`{Mes} está cerrado: solo consulta.`** Oculta `Subir foto`, `Pagar` y `Marcar revisado` en ese mes.
- En formularios (`Anotar gasto`, `Me pagaron`, `Ya pagué`, `Nueva factura`): si se elige una fecha de un mes cerrado, error inmediato debajo del campo: **`Ese mes ya está cerrado. Elige otra fecha o pide a un socio que lo reabra.`** y botón guardar deshabilitado.

### Reapertura de un mes cerrado (solo Socio, con motivo obligatorio)
- Al tocar **`Reabrir {Mes} {Año}`**, abre Sheet/Dialog:
  - Título: **`Reabrir {Mes} {Año}`**
  - Texto: `Mientras esté abierto, se podrán anotar y corregir movimientos con fecha de {mes}. El motivo quedará guardado en el historial.`
  - Campo obligatorio (`<label>` visible): **`¿Por qué necesitas reabrir este mes?`**
  - Placeholder: `Ej: faltó anotar una factura de combustible del 28`
  - Error si < 5 letras: `Escribe el motivo para reabrir el mes.`
  - Botones: **`Confirmar reapertura`** (amarillo, `h-14`) y **`Cancelar`** (outline, `h-12`).
- Toast: **`"{Mes} {Año} se volvió a abrir. Recuerda cerrarlo al terminar."`**

---

## 5. Buscador global

### Dónde se abre
- **Celular** ([mobile-header.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/layout/mobile-header.tsx), [header-actions.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/layout/header-actions.tsx)): botón lupa `48×48px` (`Search`, `aria-label="Buscar"`, borde `--ink-dim`, texto `--paper`) a la izquierda de la campana y del perfil. Orden derecha: `[Buscar]` · `[Campana]` (oculta para Contador) · `[Perfil]`. Total en 375px: `EXCAVAL` + 3 botones + gaps = ~297px, sin desborde.
- **Escritorio** ([desktop-topbar.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/layout/desktop-topbar.tsx)): botón estilo campo `min-h-12 w-[280px]` a la izquierda de `Avisos`, borde `--border-control`, fondo `--surface`, icono `Search`, texto `Buscar cliente, máquina, factura...` y etiqueta `Ctrl K`. Atajo de teclado: `Ctrl+K` / `Cmd+K`.
- **Contenedor:** nuevo caso `{ kind: "buscar" }` en [panel-context.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/panel-context.tsx). En móvil: Sheet inferior `h-[90dvh]` para que el teclado de Android no tape resultados. En escritorio: Dialog `max-w-[560px]`.
- **Campo de búsqueda arriba:** `<label className="sr-only">` + input `h-14 text-field` con `autoFocus`, `placeholder="Cliente, placa, factura o proveedor"`, y botón `48×48` **`X`** (`aria-label="Limpiar búsqueda"`) cuando hay texto.

### Qué busca, cómo muestra resultados y a dónde lleva

Búsqueda instantánea sin distinguir tildes ni mayúsculas (desde 1 carácter). Máximo 4 ítems por grupo; si hay más, enlace `48px` **`Ver todos en {Sección} ({N})`**.

| Orden | Grupo | Campos buscados | Fila de resultado (`min-h-16`) | Al tocar lleva a |
|---|---|---|---|---|
| 1 | **Facturas** | `reference` (`0182` o `FAC-0182`), `concept`, nombre del cliente | **`{Cliente}`** + `StatusBadge` (`Vencida` / `Por cobrar` / `Pagada`) · `Factura {reference} · {concept}` · monto saldo (o total) | `/cobros?factura={id}` |
| 2 | **Clientes** | `name`, `contact`, `phone` (sin espacios) | **`{Nombre cliente}`** · `{contact} · {phone}` · `Debe $ X` o `Al día` | `/clientes?cliente={id}` |
| 3 | **Máquinas** | `code` (`EX-01`), `name`, `type`, `location`, `client` | `Plate` (`{code}`) + **`{Nombre}`** · `{Estado} · {location}` | `/maquinas?maquina={code}` |
| 4 | **Cuentas por pagar** | `partyName`, `concept`, `reference`, `machineCode` | **`{Proveedor o concepto}`** + `StatusBadge` (`Vencido` / `Por aprobar` / `Por pagar`) · `{Categoría} · {dueLabel}` · `$ {remaining}` | `/pagos?tab=por-pagar&pago={id}` (resalta y hace scroll a esa tarjeta) |
| 5 | **Proveedores** | `name`, `phone` | **`{Nombre proveedor}`** · `{phone}` · `{N} pagos pendientes` (o `Sin pagos pendientes`) | `/pagos?tab=por-pagar&proveedor={id}` (filtra por ese proveedor con chip removible `Proveedor: {Nombre} ×`) |

### Estados del buscador
- **Vacío (al abrir sin texto):** ayuda `"Escribe un nombre, placa o número de factura."` + `Búsquedas recientes` (últimas 3 en `localStorage`, con botón `Borrar`) + 4 atajos reales (`min-h-12`): `Facturas vencidas` (`/cobros?f=vencidas`), `Pagos esta semana` (`/pagos?f=semana`), `Máquinas en taller` (`/maquinas?mfilter=MAINTENANCE`), `Resumen del mes` (`/resumen`).
- **Sin resultados:** icono `SearchX`, título **`No encontramos "{texto}"`**, texto `"Prueba con el nombre del cliente, la placa (ej. EX-01) o el número de factura."`, botón `48px` **`Limpiar búsqueda`**.
- **Teclado:** `ArrowDown`/`ArrowUp` navega resultados, `Enter` abre, `Escape` cierra.

---

## 6. Registro de "Cobrar por WhatsApp" (D-015)

- **Cómo registra:** al tocar **`Cobrar por WhatsApp`** ([support-buttons.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/support-buttons.tsx)), abre `wa.me` inmediatamente (sin bloquear el gesto del usuario) y dispara en paralelo `recordCollectionContact(invoiceId)` para guardar `{obligation_id, actor_id, contacted_at}` y refrescar la vista.

### Textos exactos según fecha y autor (hora Colombia)

| Cuándo fue el último registro | Si fui yo (`actor_id === me.userId`) | Si fue otro usuario |
|---|---|---|
| Hoy | `Le escribiste hoy` (en detalle: `Le escribiste hoy a las 9:15 a. m.`) | `{Nombre} le escribió hoy` |
| Ayer | `Le escribiste ayer` | `{Nombre} le escribió ayer` |
| Hace 2 a 30 días | `Le escribiste hace {N} días` | `{Nombre} le escribió hace {N} días` |
| Más de 30 días | `Le escribiste el {15 nov}` | `{Nombre} le escribió el {15 nov}` |
| Nunca (solo si está **vencida**) | `Aún no se le ha escrito` (en Inicio: `Sin cobro por WhatsApp todavía`) | Igual |

### Dónde y cómo se muestra
1. **En la tarjeta y fila de factura** ([invoice-card.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/invoices/invoice-card.tsx), [invoice-row.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/invoices/invoice-row.tsx)):
   - Línea `text-meta` con icono `MessageCircle` (`16px`) encima de los botones (en escritorio, bajo el concepto):
     - Si se escribió hoy: texto verde `text-status-working-text` con `Check` + `"{Texto}"`. El botón cambia de `Cobrar por WhatsApp` a **`Escribir otra vez por WhatsApp`** (sigue activo, evita duplicar cobros entre socios y secretaria).
     - Si se escribió antes de hoy: texto `text-text-2` con `MessageCircle` + `"{Texto}"`.
     - Si está vencida y nunca se escribió: texto rojo `text-status-maintenance-text`: `Aún no se le ha escrito`.
2. **En el detalle de factura** ([invoice-detail-overlay.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/invoices/invoice-detail-overlay.tsx)):
   - Debajo de `Pagos recibidos`, bloque **`Gestión de cobro`** (visible si hay ≥ 1 registro): lista de los últimos 5 eventos con formato `{Nombre} abrió WhatsApp · {fecha y hora}` (ej. `Carlos · 11 dic, 8:30 a. m.`).
3. **En el Inicio ("Para atender") y Campana** ([aviso-item.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/aviso-item.tsx)):
   - Solo en ítems `kind === "cobro"`, debajo de `aviso.detail`:
     - Si hay registro: icono `MessageCircle` + `"{Texto}"` (verde si fue hoy, `--text-2` si fue antes).
     - Si está vencida y no hay registro: icono `MessageCircle` + `Sin cobro por WhatsApp todavía` en `text-status-maintenance-text`.
   - Si ya se le escribió hoy, el botón del aviso también dice **`Escribir otra vez por WhatsApp`**.

---

## 7. Qué ve cada rol en toda la Fase 4

| Funcionalidad | Socio (`owner`) | Secretaria (`secretary`) | Contador (`accountant`) |
|---|---|---|---|
| **Tarjeta activar push (Inicio)** | Sí (si `default`) | Sí (si `default`) | No |
| **Sección push en Perfil** | Sí | Sí | No |
| **Invitación instalar PWA (Inicio y Perfil)** | Sí (en Android no instalada) | Sí (en Android no instalada) | Sí (en Android no instalada) |
| **Push diario 6:00 a. m.** | Vence hoy, vencidos, por aprobar/revisar (1 resumen) | Vence en 3 días, vence hoy, no aprobados (1 resumen) | Ninguno |
| **Pantalla `/resumen`** | Completa + enlace a pendientes | Completa + enlace a pendientes | Completa (solo lectura, `Descargar Excel` como botón principal) |
| **Descargar Excel (CSV) y Soportes (ZIP)** | Sí | Sí | Sí |
| **Imprimir o guardar PDF** | Sí | Sí | Sí |
| **Cierre de mes (cerrar y reabrir)** | Ve estado, advertencias, **`Cerrar mes`** y **`Reabrir mes`** | Solo ve badge y caja verde si el mes está cerrado | Solo ve badge y caja verde si el mes está cerrado |
| **Buscador global** | Sí (todos los 5 grupos) | Sí (todos los 5 grupos) | Sí (todos los 5 grupos, abre en solo lectura) |
| **Registro "Cobrar por WhatsApp"** | Ve última fecha/autor + historial + botón escribir | Ve última fecha/autor + historial + botón escribir | Ve última fecha/autor e historial en detalle; **sin** botón de escribir |

---

## Objeciones

1. **Avisar "No aprobado" a la secretaria recién a las 6:00 a. m. del día siguiente frena pagos urgentes.** Si la secretaria anota un pago a las 9:00 a. m. y un socio lo rechaza a las 10:00 a. m. por un error de monto, esperar 20 horas para enterarse puede hacer que el pago se venza ese mismo día. **Propuesta:** mantener 1 solo resumen a las 6:00 a. m. para todo lo demás, pero enviar **un push inmediato a la secretaria** cuando un socio rechace un pago (y no repetirlo a las 6:00 a. m. si ya lo corrigió).
2. **El modelo actual no tiene "responsable" por obligación.** [DATOS.md](file:///C:/Users/braya/Desktop/excaval/docs/DATOS.md) habla de "3 días antes al responsable", pero `obligations` solo guarda `created_by`. Si un socio anota una factura rápida en la obra, la secretaria nunca recibiría el aviso de 3 días antes aunque ella lleve la cartera. **Propuesta:** no agregar un campo extra a los formularios; definir por regla del sistema que **responsable = Secretaria** (y socio creador solo si no hay secretaria activa).
3. **Cerrar un mes con pagos de la secretaria aún `Por revisar` contradice D-014 y D-026.** Un mes cerrado bloquea cambios; si el socio cierra dejando pagos sin revisar, luego tendrá que reabrir el mes solo para darles visto bueno. **Propuesta:** mantener `Sin soporte` como advertencia no bloqueante (un recibo menor puede perderse), pero **exigir 0 pagos `Por revisar` en ese mes** antes de habilitar `Sí, cerrar {Mes}` (con botón directo `Revisar los {M} pagos` ahí mismo).
4. **El Contador necesita `/resumen` a 1 toque en el celular.** Hoy el `BottomNav` del Contador ([bottom-nav.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/layout/bottom-nav.tsx)) tiene solo 4 pestañas (`Inicio`, `Cobros`, `Pagos`, `Máquinas`) porque no tiene `+ Anotar`. **Propuesta:** agregar **`Resumen`** (`/resumen`, icono `FileSpreadsheet`) como 5.ª pestaña en el `BottomNav` **solo para el Contador**; Socio y Secretaria conservan sus 5 pestañas intactas (D-009).
5. **Registrar WhatsApp al abrir `wa.me` mide intención, no envío confirmado.** Si alguien toca el botón por error y se devuelve sin enviar el mensaje, la app mostrará `"Le escribiste hoy"` y otro socio podría dejar de cobrar. **Propuesta:** mantener el registro automático (pedir confirmación al volver genera abandono), pero dejar siempre activo **`Escribir otra vez por WhatsApp`** y mostrar en el historial del detalle el texto honesto `"abrió WhatsApp"`.

---

### Compuerta de entrega (antislop)

- **Bloque 1 (Hard Gate):** PASS. R-02 PASS (cero rayas largas ni cortas en todo el texto); R-03 PASS (especificado reflow móvil 375px, 3 botones de 48px en cabecera sin desborde, sheets `90dvh` para teclado Android, toques ≥ 48px); R-17/R-18/R-36/R-38 PASS (cero métricas, nombres o testimonios inventados; solo placeholders y textos reales); R-24/R-26 PASS (todo botón y enlace tiene destino o comportamiento definido; sin controles muertos en navegadores sin push o meses sin soportes); R-25/R-32/R-39 PASS (paleta AA/AAA de [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css), etiquetas `<label>`, `aria-label`, `Escape`, flechas de teclado en buscador, foco doble); R-27 PASS (estados vacío, carga y error especificados en `/resumen`, buscador, descargas y push); R-35 PASS con nota: especificación de diseño en modo solo lectura (sin ejecutar terminal ni compilar); cada control fue verificado por inspección contra las pantallas actuales.
- **Bloque 2 (Purpose-Gate):** PASS. R-01/R-04/R-06/R-09/R-11/R-12/R-14/R-19 PASS: se respeta la identidad existente (amarillo `#FFC20A` solo en acción principal y tarjetas de alerta, sin degradados ni sombras gratuitas, radio `0px`, iconos semánticos con palabra, Barlow Condensed solo ≥ 20px, badges solo para estados reales).
- **Bloque 3 (Liveliness):** PASS. Lectura de diseño declarada (`ENERGY 2 / RHYTHM 2 / MOTION 1`), foco único por pantalla (en `/resumen` la barra de descarga y el balance; en cierre la advertencia y confirmación), acento reservado a la acción clave, motivo de marca intacto (`HazardTape`, bordes rectos, tarjeta negra).
- **Bloque 4 (Craftsmanship & Quality Locks):** PASS. C-1 a C-5 y R-05/R-15/R-16/R-20/R-29/R-30/R-31: instrucciones de instalación en 2 pasos reales (no plantilla de 3), CTAs con verbo específico (`Activar avisos en este celular`, `Descargar Excel`, `Sí, cerrar diciembre 2026`), sin jerga ni relleno, paleta restringida a tokens existentes.
