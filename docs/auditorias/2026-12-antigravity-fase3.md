# Antigravity · Especificación UX/UI de la Fase 3 (dic 2026)

> Entregada por Antigravity (`agy`, modo plan) antes de programar la Fase 3. Es la base de lo construido; las diferencias están en DECISIONES D-029 a D-033.

Especificación UX/UI de la **Fase 3** de EXCAVAL, construida sobre el sistema visual vigente ([DISENO.md](file:///C:/Users/braya/Desktop/excaval/docs/DISENO.md), [DECISIONES.md](file:///C:/Users/braya/Desktop/excaval/docs/DECISIONES.md), [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css)): `#FFC20A`, `#141414`, `#FFFFFF`, radio `0px`, Barlow + Barlow Condensed (solo ≥ 20px), texto informativo ≥ 14px (13px únicamente en nav inferior), base 17px móvil / 16px escritorio, toques ≥ 48×48px, botón principal 56px, contraste AA/AAA y estado siempre con color + icono + palabra.

> **Nota de implementación previa:** esta es una especificación de diseño en modo lectura (sin ejecutar ni compilar la app). Al aprobarla, se pasa a implementación y verificación real en 375px, 768px y escritorio.

---

## 1. Navegación móvil y escritorio

### Barra inferior móvil (`BottomNav`, fijo abajo, `border-t-[3px] border-accent-500`, `bg-ink`, `pb-[env(safe-area-inset-bottom)]`)

| Posición | Etiqueta (`13px`) | Icono | Destino / acción | Roles |
|---|---|---|---|---|
| 1 | Inicio | `Home` | `/dashboard` | Todos |
| 2 | Cobros | `ArrowDownLeft` | `/cobros` (redirect desde `/cuentas`) | Todos |
| 3 (centro) | Anotar | `Plus` (24px, trazo 2.4) | `<button>` que abre hoja **+ Anotar**. Fondo `#FFC20A`, texto e icono `#141414`, alto `56px`, bordes laterales `1px #141414` | Socio, Secretaria (oculto para Contador; la barra queda en 4 pestañas iguales) |
| 4 | Pagos | `ArrowUpRight` | `/pagos` (redirect desde `/salidas`) | Todos |
| 5 | Máquinas | `MachineNavIcon` | `/maquinas` | Todos |

- Estado activo en pestañas: fondo `--ink-soft` (`#242422`), icono y texto `--accent-500`. Inactivo: `--nav-inactive` (`#D6D6D0`).
- Se eliminan los botones fijos inferiores de pantalla en [salidas-view.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/salidas/salidas-view.tsx) y [maquinas-view.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/maquinas/maquinas-view.tsx) para no apilar barras sobre el `BottomNav`.

### Dónde quedan Clientes y Cotizar

| Destino | Móvil | Escritorio (`Sidebar`) |
|---|---|---|
| **Clientes** | 3.ª pestaña dentro de **Cobros** (`/cobros?tab=clientes`). `/clientes` redirige allí o muestra el mismo contenido. | Ítem propio en el `Sidebar` (abre vista maestro/detalle en `/clientes`). |
| **Cotizar** | Opción 5 en la hoja **+ Anotar** y botón secundario inline `Cotizar` en la parte superior de **Máquinas** (bajo los filtros). | Ítem propio `Cotizar` (`/presupuesto`) en el `Sidebar` (oculto para Contador). |

### Barra lateral de escritorio (`Sidebar`, `240px`, `bg-ink`)
1. Cabecera: `EXCAVAL` + `Rionegro`.
2. Botón primario amarillo `h-14` ancho completo: `+ Anotar` (abre el diálogo con las 5 opciones; oculto para Contador).
3. Grupo principal (`min-h-12`, borde izquierdo `3px #FFC20A` + `bg-ink-soft` en activo): `Inicio`, `Cobros`, `Pagos`, `Máquinas`.
4. Separador (`border-ink-line`) + grupo secundario: `Clientes`, `Cotizar` (este último oculto para Contador).
5. Pie: `HazardTape` + botón de perfil (nombre, rol e icono `ChevronUp`) que abre el menú de perfil.

### Cabeceras (`MobileHeader` y `DesktopTopbar`)
- **Móvil:** fila superior con `EXCAVAL` a la izquierda (retirar el texto fijo `"Gerencia"` porque también entran secretaria y contador). A la derecha, separados por `8px`, dos botones `48×48px`:
  1. **Campana** (`Bell`, `aria-label="Avisos"`): muestra insignia roja (`bg-status-maintenance text-paper`, `text-label`, tope `9+`) solo si hay ≥ 1 aviso. Oculta para Contador.
  2. **Perfil** (cuadro `48×48px`, borde `--ink-dim`, fondo `--ink-soft`, iniciales del usuario en `#FFC20A`, `aria-label="Tu cuenta"`). Reemplaza al botón directo de cerrar sesión.
- **Escritorio (`DesktopTopbar`):** `<h1>` a la izquierda; a la derecha botón `48px` de **Avisos** (`Bell` + texto `"Avisos"` + contador si > 0). Oculto para Contador.

### Menú de perfil (Sheet en móvil, Popover/Dialog en escritorio)
- Encabezado: nombre completo (`me.name`) + badge de rol (`Socio`, `Secretaria` o `Contador · Solo consulta`).
- Opciones (`min-h-14`, separadas por hairline):
  1. **Usuarios de la empresa** (icono `Users`, **solo Socio**): abre hoja de consulta con los usuarios activos de la empresa (nombre, rol, estado `Activo`/`Inactivo`) y nota: `"Para crear o cambiar usuarios, solicita el ajuste al administrador."`
  2. **Cerrar sesión** (icono `LogOut`, **todos**): ejecuta `logout`. Al vivir dentro del menú (2 toques) evita salidas accidentales.

### Campana de avisos: qué cuenta y qué abre
- **Qué cuenta (sin duplicar ítems):**
  - **Socio:** obligaciones vencidas (cobros + pagos) + obligaciones por vencer en ≤ 3 días + pagos previstos de secretaria `Por aprobar` + pagos hechos de secretaria `Por revisar` + gastos sin foto de soporte.
  - **Secretaria:** obligaciones vencidas + por vencer en ≤ 3 días + gastos sin soporte + pagos propios marcados `No aprobado` por un socio.
  - **Contador:** no tiene campana.
- **Qué abre:** hoja/dialog `"Avisos"` con la lista **completa** (sin límite de 3), agrupada en este orden:
  1. `Esperan tu aprobación o revisión` (solo Socio) / `Requieren corrección` (solo Secretaria, si hubo rechazo)
  2. `Vencido`
  3. `Vence en los próximos 3 días`
  4. `Gastos sin foto de soporte`
  Cada ítem tiene la misma acción directa definida en la sección 2. Al completarla, sale de la lista y actualiza el contador.

---

## 2. Inicio nuevo (`/dashboard`)

### Orden exacto de bloques (móvil; en escritorio los bloques 1 y 2 mantienen prioridad superior y los 4 y 5 usan 2 columnas)

1. **Bloque 1: Para atender** (Socio y Secretaria; se omite el bloque de acciones para el Contador)
   - Par de tarjetas tocables (`grid-cols-2 gap-3`):
     - **Debo pagar** -> `/pagos?tab=por-pagar`. Cifra: total pendiente por pagar (`$ X`). Debajo: `"{N} vencidos"` (rojo si > 0) o `"{N} esta semana"`.
     - **Me deben** -> `/cobros?tab=por-cobrar`. Cifra: total saldo pendiente (`$ X`). Debajo: `"{N} vencidas"` (rojo si > 0) o `"Al día"`.
   - **Banda de aprobaciones (solo Socio, visible solo si hay ≥ 1 pendiente):** borde `2px #141414`, fondo `#FFF6D9`, icono `ClipboardCheck`, texto `"{N} pagos de la secretaria esperan tu visto bueno"` + subtexto `"{A} por aprobar · {B} por revisar"`, botón **`Revisar`** (`48px`) -> abre bandeja de aprobaciones.
   - **Aviso propio (solo Secretaria, visible solo si tiene pagos esperando aprobación o rechazados):** línea informativa tocable -> `/pagos?tab=por-pagar`: `"{N} pagos tuyos esperan aprobación de un socio"` (o en rojo si alguno fue rechazado).
   - **Lista "Para atender ya" (máximo 3 ítems):**
     - **Qué entra y prioridad de orden:**
       1. Pagos previstos `Por aprobar` vencidos o que vencen hoy (solo Socio).
       2. Cobros y pagos vencidos (mezclados, del más atrasado al más reciente).
       3. Cobros y pagos por vencer en ≤ 3 días (hoy, mañana, 2 o 3 días; más próximo primero).
       4. Pagos `Por revisar` y pagos `Por aprobar` con vencimiento > 3 días (solo Socio).
       5. Gastos sin foto de soporte (más reciente primero; máximo 1 cupo si ya hay cobros o pagos urgentes).
     - **Acción directa por tipo de ítem (botón `48px`):**

| Tipo de ítem | Etiqueta de estado | Botón principal en la tarjeta | Al tocar el cuerpo |
|---|---|---|---|
| Cobro vencido / por vencer | `Venció hace N días` / `Vence el {día}` | `Cobrar por WhatsApp` | Abre detalle de factura (para abono o pago completo) |
| Pago vencido / por vencer (aprobado o propio) | `Venció hace N días` / `Vence el {día}` | `Ya pagué` | Abre hoja "Ya pagué" (4e) |
| Pago previsto por aprobar (Socio) | `Por aprobar · {Secretaria}` | `Aprobar` | Abre detalle con `Aprobar` y `Rechazar` |
| Pago hecho por revisar (Socio) | `Por revisar · {Secretaria}` | `Revisar` | Abre detalle con foto y `Marcar revisado` |
| Gasto sin soporte | `Sin soporte` | `Subir foto` (dispara cámara/archivo directo) | Abre detalle del gasto |

     - Si hay más de 3 ítems en total, botón secundario ancho completo (`48px`) debajo: **`Ver los {total} avisos`** (abre hoja de la Campana).

2. **Bloque 2: Balance del mes** (tarjeta héroe negra `Blueprint tone="dark"`, única con marcas `+`)
   - Título (`text-body font-semibold text-accent-500`): `"{Mes}: entró más de lo que salió"` / `"{Mes}: salió más de lo que entró"` / `"{Mes}: entró lo mismo que salió"` / `"{Mes}: todavía no hay movimientos"`.
   - Cifra héroe (`text-hero font-heading font-bold tabular text-paper`): `+ $ X` o `− $ X`.
   - Debajo, fila de 2 columnas (`Entró` con `TrendingUp` + `{N} pagos`; `Salió` con `TrendingDown` + `{N} gastos y sueldos`).
   - Nota (`text-meta text-text-on-dark`): `"Es lo que entró menos lo que salió en {mes}. No es la plata en el banco."` (si existe `opening_cash_cop`, agrega `"Plata aproximada en caja: $ Z"`).

3. **Bloque 3: Máquinas**
   - `SectionLabel`: `Máquinas · {N} equipos` + enlace `Ver máquinas` (`min-h-12`).
   - 3 tarjetas en fila (`grid-cols-3 gap-2.5`): `Trabajando` (verde), `Disponible` (amarillo), `En taller` (rojo), con icono + número + palabra. Cada una lleva a `/maquinas?mfilter={estado}`.

4. **Bloque 4: Máquinas con alerta** (se muestra solo si ≥ 1 máquina cumple condición)
   - Entra si: `gastos > facturado` o lleva en taller más días que `estimated_days`.
   - Cada fila muestra `Plate` (`EX-01`), nombre, motivo exacto (`"Gastó $ X más de lo que facturó"` o `"Lleva {N} días en taller (se estimaron {M})"`). Tocar abre detalle de esa máquina en pestaña `Rendimiento`.

5. **Bloque 5: Resumen y gráficas del mes**
   - En móvil: botón desplegable `48px` **`Ver resumen y gráficas del mes`** (plegado por defecto para mantener el Inicio corto en obra). Al desplegar: `BalanceChart` (6 meses), `ExpenseBreakdown` ("A dónde se fue la plata") y últimos 4 movimientos.
   - En escritorio: visible directamente en 2 columnas (`BalanceChart` + `ExpenseBreakdown`) y lista de últimos 4 movimientos debajo.

### Resumen por rol en Inicio

| Rol | Qué ve en Inicio |
|---|---|
| **Socio** | Bloques 1 a 5 completos, con banda de aprobaciones e ítems `Por aprobar` y `Por revisar` en Para atender. |
| **Secretaria** | Bloques 1 a 5 sin banda ni ítems de aprobar/revisar; ve aviso propio si tiene pagos esperando aprobación o rechazados. |
| **Contador** | Empieza en **Bloque 2 (Balance del mes)**, luego tarjetas solo lectura `Debo pagar` y `Me deben`, luego **Bloque 5 (Gráficas y últimos movimientos)**, luego **Bloque 3 (Máquinas)** y **Bloque 4 (Alertas)**. Sin "Para atender ya" ni botones de acción. |

---

## 3. Hoja "＋ Anotar"

Se abre en Sheet desde abajo (móvil) o Dialog centrado `max-w-[460px]` (escritorio). Título: **`¿Qué quieres anotar?`**. Cada opción es un botón `min-h-16` ancho completo, borde `1px --border-control`, cuadro de icono `44×44px`, título `text-section font-semibold` y subtítulo `text-meta text-text-3`.

| Orden | Título | Subtítulo | Icono | Estilo del cuadro icono | Acción |
|---|---|---|---|---|---|
| 1 | Anotar gasto | Algo que ya pagaste ahora | `Receipt` | Fondo `--surface`, borde `--ink` | Abre flujo 4a |
| 2 | Algo por pagar | Proveedor, cuota, SOAT o pago recurrente | `CalendarClock` | Fondo `--surface`, borde `--ink` | Abre flujo 4b |
| 3 | Me pagaron | Abono o pago completo de un cliente | `ArrowDownLeft` | Fondo `--status-working-bg`, borde `--status-working` | Abre flujo 4c |
| 4 | Nueva factura | Cobro nuevo a un cliente | `FilePlus2` | Fondo `--accent-100`, borde `--status-available-border` | Abre flujo 4d |
| 5 | Cotizar un trabajo | Calcular horas y tarifa (no genera cobro) | `Calculator` | Fondo `--surface`, borde `--border-control` (separado arriba por `border-t border-divider`) | Navega a `/presupuesto` |

---

## 4. Flujos campo por campo

Reglas comunes a los 5 formularios:
- Etiqueta `<label>` visible arriba de cada campo (`text-meta font-semibold text-ink`).
- Campos de entrada: alto `56px`, `text-field` (18px móvil / 16px escritorio), borde `1px --border-control`, anillo doble en foco.
- Montos: `inputMode="numeric"`, prefijo `$`, formato con separador de miles (`1.200.000`).
- Botón principal abajo: amarillo, `h-14` (56px), ancho completo en móvil, con el monto escrito cuando > 0.
- Error de red o fallo inesperado en todos: `"No se pudo guardar. Revisa la señal y vuelve a intentar."` + botón `Reintentar` (mismo `request_id`, sin duplicar). Error de mes cerrado: `"Ese mes ya está cerrado. No se pueden hacer cambios en esa fecha."`

### 4a) Anotar gasto (una pantalla, foto primero, D-010)
- **Título:** `Anotar gasto`

| Orden | Campo | Tipo y comportamiento | Obligatorio | Textos / validación |
|---|---|---|---|---|
| 1 | Foto del recibo | Botón grande punteado `min-h-20` con icono `Camera`: **`Tomar foto del recibo`** (`accept="image/*" capture="environment"`). Enlace debajo `48px`: `Elegir de la galería o PDF`. Al cargar: miniatura + `Recibo cargado` + botón `Cambiar`. | No | Ayuda si no hay foto: `"Puedes guardar sin foto, pero quedará marcado Sin soporte."` |
| 2 | ¿Cuánto pagaste? | Input numérico con `$`, `autoFocus` solo en escritorio (en móvil evita abrir el teclado antes de tomar la foto). | Sí (> 0) | Placeholder: `0`. Error: `"Escribe cuánto pagaste."` |
| 3 | ¿En qué se gastó? | Grilla 2 columnas de botones `min-h-14` (icono + palabra). Primeras 4 visibles: `Combustible (ACPM)`, `Repuestos`, `Reparaciones`, `Otros gastos`. Botón `48px` **`Más categorías`**: despliega `Parqueadero`, `Cuota de crédito`, `SOAT / seguro`, `Arriendo`, `Servicios`, `Impuestos`. (No incluye `Sueldos`). | Sí | Error: `"Elige en qué se gastó."` |
| 4 | ¿Para qué máquina? | Selector con búsqueda o chips grandes: `Ninguna / general` (default) + lista `"Nombre · PLACA"` (ej. `Excavadora CAT 320D · EX-01`). | No | Etiqueta: `¿Para qué máquina? (opcional)` |
| 5 | Nota | Input de texto. | Solo si NO hay foto (≥ 3 letras) | Etiqueta: `¿Qué compraste o pagaste?`. Ayuda si hay foto: `"Opcional porque ya subiste el recibo."`. Placeholder: `Ej: filtros hidráulicos o 40 galones de ACPM`. Error: `"Sube la foto del recibo o escribe qué se compró."` |
| 6 | Fecha y medio | Línea compacta tocable (`48px`): `Hoy · Transferencia · Cambiar`. Al tocar muestra: Fecha (`date`, default hoy) + botones `Transferencia`, `Efectivo`, `Otro`. | Sí (con defaults) | Error fecha futura lejana/mes cerrado del servidor. |

- **Botón principal:** `Guardar gasto de $ {monto}` (o `Guardar gasto` deshabilitado si monto = 0).
- **Confirmación (toast 8 s + botón `Deshacer`):**
  - Socio con foto: `"Gasto de $ {monto} guardado."`
  - Socio sin foto: `"Gasto de $ {monto} guardado sin soporte."`
  - Secretaria: `"Gasto de $ {monto} guardado. Quedó por revisar por un socio."`

### 4b) Algo por pagar (cuenta por pagar + recurrencia, D-008, D-022)
- **Título:** `Anotar algo por pagar`

| Orden | Campo | Tipo y comportamiento | Obligatorio | Textos / validación |
|---|---|---|---|---|
| 1 | ¿A quién le debes pagar? | Selector buscable de proveedores/terceros + botón fijo al pie **`+ Nuevo proveedor`** (sección 9). | Sí | Placeholder: `Buscar proveedor o tercero`. Error: `"Elige a quién le debes pagar."` |
| 2 | ¿Cuánto hay que pagar? | Input numérico con `$`. | Sí (> 0) | Error: `"Escribe el valor a pagar."` |
| 3 | ¿Cuándo vence? | Atajos `48px`: `Hoy`, `En 7 días`, `En 15 días`, `En 30 días` + selector `input type="date"`. | Sí | Error: `"Elige la fecha de vencimiento."` |
| 4 | Categoría | Grilla 2 columnas (botones `min-h-14`, icono + palabra): `Parqueadero`, `Cuota de crédito / leasing`, `SOAT / seguro`, `Arriendo`, `Servicios`, `Impuestos`, `Repuestos`, `Reparaciones`, `Combustible (ACPM)`, `Otros gastos`. | Sí | Error: `"Elige una categoría."` |
| 5 | Máquina | Selector `"Nombre · PLACA"` + `Ninguna / general`. Si la categoría es `Parqueadero`, `Cuota de crédito / leasing` o `SOAT / seguro`, mostrar ayuda: `"Elige la máquina para llevar su rentabilidad."` | No | Etiqueta: `Máquina (opcional)` |
| 6 | Concepto | Input de texto. Si se deja vacío al guardar, se llena automático con `"{Categoría}"` (o `"{Categoría} · {PLACA}"`). | No | Placeholder: `Ej: cuota mensual leasing o parqueadero enero` |
| 7 | ¿Se repite? | 4 botones radio `min-h-12` (`grid-cols-2`): `No, solo esta vez` (default), `Cada quincena`, `Cada mes`, `Cada año`. | Sí (default `No`) | Si elige quincena/mes/año, nota: `"Se crearán las próximas cuotas hasta 45 días antes de cada vencimiento."` (en `Cada mes` añade `"El día {N} de cada mes."`). |
| 8 | Foto de la factura o cuenta | Botón `min-h-14` con icono `Camera`: **`Tomar foto del soporte`** (opcional, cámara/galería/PDF). | No | Ayuda: `"Opcional. Puedes subirla después."` |

- **Botón principal:**
  - Socio: `Guardar pago por $ {monto}`
  - Secretaria: `Enviar pago de $ {monto} para aprobación`
- **Confirmación (toast 8 s):**
  - Socio (único): `"Pago de $ {monto} anotado para el {fecha}."`
  - Socio (recurrente): `"Pago de $ {monto} anotado. Se repetirá {frecuencia}."`
  - Secretaria: `"Pago de $ {monto} enviado. Un socio debe aprobarlo antes de pagarlo."`

### 4c) Me pagaron (abono o pago completo)
- **Título:** `Anotar que me pagaron`
- **Paso previo (solo si se abre desde `+ Anotar`):** lista `"¿Qué factura te pagaron?"` con buscador (`Buscar cliente o factura`) y las facturas con saldo > 0 ordenadas por atraso (vencidas primero). Cada fila muestra cliente, concepto, `dueLabel` y **`Falta $ {saldo}`**. Al tocar una, muestra el formulario (con enlace `Cambiar factura`). Si no hay facturas pendientes, muestra estado vacío `"Ningún cliente tiene saldo pendiente."` + botón `Anotar nueva factura`.
- **Resumen fijo arriba:** `{Cliente}`, `{Concepto}`, caja amarilla suave `Falta por cobrar: $ {saldo}` (subtexto: `Total de la factura: $ {total}`).

| Orden | Campo | Tipo y comportamiento | Obligatorio | Textos / validación |
|---|---|---|---|---|
| 1 | ¿Cuánto te pagaron? | Encima del input, 2 botones atajo `48px` lado a lado: **`La mitad ($ {mitad})`** y **`Todo el saldo ($ {saldo})`**. Debajo, input numérico con `$`. | Sí (> 0 y ≤ saldo) | Ayuda dinámica: si `monto === saldo`: `"Con esto la factura queda pagada completa."` Si `monto < saldo`: `"Quedarán faltando $ {saldo - monto}."` Error > saldo: `"Solo faltan $ {saldo}. El valor no puede ser mayor."` Error ≤ 0: `"Escribe cuánto te pagaron."` |
| 2 | Fecha y medio | Línea tocable `Hoy · Transferencia · Cambiar` (fecha default hoy + `Transferencia`, `Efectivo`, `Otro`). | Sí (defaults) | |
| 3 | Foto del comprobante | Botón `min-h-14`: **`Subir foto del comprobante`** (cámara/galería/PDF). | No | |
| 4 | Nota | Input de texto. | No | Placeholder: `Ej: transferencia Bancolombia` |

- **Botón principal:**
  - Si `monto === saldo`: `Anotar pago completo de $ {monto}`
  - Si `monto < saldo`: `Anotar abono de $ {monto}`
- **Confirmación (toast 8 s + botón `Deshacer`):**
  - Completo: `"Listo: {Cliente} pagó $ {monto}. La factura quedó al día."`
  - Abono: `"Abono de $ {monto} anotado. A {Cliente} le faltan $ {saldoRestante}."`
- **Atajo directo `Ya pagó todo` (en tarjeta/detalle de factura):** abre confirmación rápida con título `¿{Cliente} ya pagó todo?`, texto `"Se anotará un pago de $ {saldo} por la factura {reference}."`, botones `Cancelar` y **`Registrar pago de $ {saldo}`** (amarillo).

### 4d) Nueva factura (cuenta por cobrar)
- **Título:** `Nueva factura`

| Orden | Campo | Tipo y comportamiento | Obligatorio | Textos / validación |
|---|---|---|---|---|
| 1 | Cliente | Selector buscable de clientes + botón fijo al pie **`+ Nuevo cliente`** (sección 9). | Sí | Placeholder: `Buscar cliente`. Error: `"Elige el cliente."` |
| 2 | Concepto | Input de texto. | Sí (≥ 3 letras) | Etiqueta: `¿Qué trabajo se hizo?`. Placeholder: `Ej: Alquiler excavadora 120 horas en Rionegro`. Error: `"Escribe qué trabajo se hizo."` |
| 3 | Máquina | Selector `"Nombre · PLACA"` + `Ninguna / varias`. | No | Etiqueta: `Máquina (opcional)` |
| 4 | Valor total | Input numérico con `$`. | Sí (> 0) | Error: `"Escribe el valor de la factura."` |
| 5 | Fecha | Selector `input type="date"`, default `Hoy`. | Sí | Etiqueta: `Fecha de la factura` |
| 6 | Vence | Atajos `48px` (`Hoy`, `15 días`, `30 días`) + `input type="date"`, default `+30 días`. | Sí (≥ fecha) | Etiqueta: `¿Cuándo vence?`. Error si `< fecha`: `"El vencimiento no puede ser anterior a la fecha de la factura."` |
| 7 | Número del papel | Input de texto. Se guarda en `reference`. | No | Etiqueta: `Número de factura (opcional)`. Placeholder: `Ej: FAC-0190`. Ayuda: `"El número que aparece en el papel o PDF."` |
| 8 | Foto de la factura | Botón `min-h-14` con icono `Camera`: **`Tomar foto de la factura`** (cámara/galería/PDF). | No | |

- **Botón principal:** `Guardar factura por $ {monto}`
- **Confirmación (toast 8 s):** `"Factura por $ {monto} guardada para {Cliente}."`

### 4e) "Ya pagué" sobre algo por pagar
- **Cómo se abre:** botón `Ya pagué` en tarjeta de `Por pagar`, en `Para atender` o en la Campana.
- **Bloqueo D-014:** si es Secretaria y la obligación está `Por aprobar`, este flujo no abre; el botón muestra estado bloqueado `"Esperando aprobación de un socio"`. Si es Socio, puede pagar directo (aprobación implícita) o aprobar sin pagar todavía.
- **Título:** `Anotar pago hecho`
- **Resumen fijo arriba:** `{Proveedor}`, `{Concepto}` · `{Categoría}`, caja `Falta por pagar: $ {saldo}` (si ya tuvo abonos: `Pagado $ {pagado} de $ {total}`).

| Orden | Campo | Tipo y comportamiento | Obligatorio | Textos / validación |
|---|---|---|---|---|
| 1 | Foto del comprobante | Botón grande punteado `min-h-20` con icono `Camera`: **`Tomar foto del comprobante`** (`capture="environment"` + `Elegir de la galería o PDF`). | No | Ayuda si no hay foto: `"Sin foto quedará marcado Sin soporte."` |
| 2 | ¿Cuánto pagaste? | Prellenado con **`$ {saldo}`**. Encima, 2 atajos `48px`: **`Todo el saldo ($ {saldo})`** y **`La mitad ($ {mitad})`**. Editable para abono parcial. | Sí (> 0 y ≤ saldo) | Ayuda dinámica: si parcial `"Quedarán faltando $ {saldo - monto} por pagar."` Error > saldo: `"Solo faltan $ {saldo}. El valor no puede ser mayor."` Error ≤ 0: `"Escribe cuánto pagaste."` |
| 3 | Fecha y medio | Línea tocable `Hoy · Transferencia · Cambiar` (fecha default hoy + `Transferencia`, `Efectivo`, `Otro`). | Sí (defaults) | |
| 4 | Nota | Input de texto. | No | Placeholder: `Ej: transferencia Bancolombia #4421` |

- **Botón principal:** `Registrar pago de $ {monto}`
- **Confirmación (toast 8 s + botón `Deshacer`):**
  - Socio (completo): `"Pago de $ {monto} registrado. Cuenta al día."`
  - Socio (parcial): `"Pago parcial de $ {monto} registrado. Faltan $ {saldoRestante}."`
  - Secretaria: `"Pago de $ {monto} registrado. Quedó por revisar por un socio."`

---

## 5. Cobros y Pagos: pestañas, tarjetas, filtros y orden

### Cobros (`/cobros`)
- **Resumen superior:** móvil: caja destacada `bg-accent-100 border-ink` (`Me deben` + `$ X` + `{N} facturas · {V} vencidas`) + `StatCard` (`Cobrado en {mes}`). Escritorio: 3 tarjetas (`Me deben`, `Cobrado en {mes}`, `Facturado en {mes}`).
- **Pestañas (`Segmented`):** `Por cobrar ({N})` · `Cobradas ({N})` · `Clientes ({N})`.

| Pestaña | Filtros (`min-h-12`) | Orden por defecto | Contenido de tarjeta y acciones (Socio / Secretaria) |
|---|---|---|---|
| **Por cobrar** | `Todas` · `Vencidas ({N})` · `Por vencer ({N})` · `Con abono ({N})` | Vencidas primero (más atrasada arriba), luego `due_on ASC`. | Título: **Cliente** + `StatusBadge` (`Vencida`, `Vencida · abono`, `Vence pronto`, `Por cobrar`, `Abono parcial`). Debajo: concepto, placa de máquina (si tiene), `Factura {reference}`. Barra de progreso si tiene abono (`Abonó $ X de $ Y`). Pie: `Falta por cobrar` + **`$ {saldo}`** y `dueLabel`. Botones `48px`: fila 1 `[Abonaron]` (outline) + **`[Ya pagó todo]`** (amarillo); fila 2 `[Cobrar por WhatsApp]` (outline ancho completo). En escritorio: fila horizontal con los 3 botones + `Ver factura`. |
| **Cobradas** | Selector de periodo: `Este mes` · `Mes anterior` · `Todas` | `paid_on DESC` (más reciente primero). | Cliente + badge verde `Pagada`, concepto, `Factura {reference}`, `Pagada el {fecha}`, total. Sin botones de cobro; tocar abre detalle y comprobantes. |
| **Clientes** | Buscador (`Buscar cliente o teléfono`) + chips: `Todos` · `Deben ({N})` · `Al día ({N})` | Clientes con saldo > 0 primero (mayor saldo arriba), luego alfabético A–Z. | Tarjeta actual [client-card.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/clients/client-card.tsx) + botón superior **`+ Nuevo cliente`**. En la ficha ([client-detail-content.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/clients/client-detail-content.tsx)): agregar botón **`Cobrar por WhatsApp`** cuando `pendiente > 0`, junto a `Llamar a {nombre}`. |

### Pagos (`/pagos`)
- **Resumen superior:** móvil `grid-cols-2`: tarjeta negra (`Salió en {mes}` + `$ X`) + tarjeta `Debo pagar` (`$ Y` + `{N} vencidos`). Escritorio: 3 tarjetas (`Debo pagar`, `Salió en {mes}`, `Nómina · {quincena}`). Si Socio y hay pendientes de aprobación/revisión: banda amarilla arriba (`{N} esperan tu visto bueno` + botón `Ver`).
- **Pestañas (`Segmented`):** `Por pagar ({N})` · `Gastos ({N})` · `Nómina ({faltan})`.

| Pestaña | Filtros (`min-h-12`) | Orden por defecto | Contenido de tarjeta y acciones (Socio / Secretaria) |
|---|---|---|---|
| **Por pagar** | `Todos` · `Vencidos ({N})` · `Esta semana ({N})` · `Por aprobar ({N})` (Socio) / `Esperando aprobación ({N})` (Secretaria) · `Recurrentes ({N})` | Vencidos primero (`due_on ASC`), luego próximos a vencer. | Título: **Proveedor / tercero** + `StatusBadge` (`Vencido`, `Vence pronto`, `Por pagar`, `Por aprobar`, `No aprobado`). Debajo: icono + categoría · concepto · placa de máquina (si tiene) · etiqueta `Cada quincena/mes/año` (icono `Repeat`) si es recurrente. Barra de abono si tuvo pago parcial. Pie: `Falta por pagar` + **`$ {saldo}`** y `dueLabel`. Botón: **`Ya pagué`** (si aprobada o propia de socio) o **`Aprobar`** / `Rechazar` (Socio sobre pendiente de secretaria). |
| **Gastos** | Selector de mes + chips: `Todos` · `Sin soporte ({N})` · `Por revisar ({N})` (Socio, si > 0) · categorías presentes en el mes | `occurred_on DESC` (más reciente primero). | Icono de categoría (`CategoryIcon` ampliado a las 11 categorías), título (concepto o categoría + máquina), subtítulo (`{Categoría} · {fecha} · {PLACA} · {quien anotó}`), monto `- $ X`. Insignias/acciones: si sin foto -> badge rojo `Sin soporte` + botón `Subir foto`; si tiene foto -> `Ver soporte`; si `Por revisar` -> badge amarillo (Socio ve botón `Marcar revisado`). |
| **Nómina** | Navegador de quincena (`< 1ra quincena de diciembre >`, botones `48×48px`) | Operarios `Pendiente` primero (A–Z), luego `Pagado` (A–Z). | Tarjeta resumen (`Pagados {P} de {Total} · faltan $ {pendiente}`). Si faltan ≥ 1: botón amarillo `h-14` ancho completo **`Pagar quincena a los {F} que faltan ($ {pendiente})`** (abre hoja de confirmación con lista de operarios marcables con casillas, medio de pago, foto de comprobante opcional y botón **`Confirmar pago de $ {total}`**). Debajo: filas [payroll-row.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/expenses/payroll-row.tsx) con botón **`Pagar`** por operario (confirmación rápida con monto + comprobante opcional). Al pie: botón secundario **`+ Nuevo operario`**. |

---

## 6. Aprobaciones (D-014)

Dos bandejas/estados con significado distinto:
1. **`Por aprobar`** (pagos previstos anotados por la secretaria): la plata **no ha salido**. Bloquea `Ya pagué` hasta que uno de los 3 socios apruebe.
2. **`Por revisar`** (pagos ya hechos por la secretaria: gastos de contado, abonos a proveedores, nómina): la plata **ya salió**. Entra al balance de inmediato y espera el visto bueno de un socio.

### Cómo lo ve el socio (`owner`)
- **Acceso:** desde la banda amarilla del Inicio, desde la Campana o desde el filtro `Por aprobar` / `Por revisar` en Pagos.
- **Bandeja de aprobaciones** (hoja o vista dedicada con 2 secciones):
  - **Sección 1 · Pagos previstos por aprobar:** cada tarjeta muestra `Anotado por {Secretaria} · {fecha}`, proveedor, concepto, categoría, máquina, fecha de vencimiento, enlace `Ver soporte` (si adjuntó foto) y monto en grande.
    - Botones `48px`: **`Aprobar ($ {monto})`** (amarillo) y **`Rechazar`** (outline).
    - Al tocar `Rechazar`: pide motivo obligatorio (`"¿Por qué no se aprueba?"`, placeholder `Ej: valor diferente al acordado`, botón `Confirmar rechazo`).
    - Toast al aprobar: `"Pago de $ {monto} aprobado. Ya se puede pagar."` (registra `approved_by` y `approved_at`).
  - **Sección 2 · Pagos hechos por revisar:** cada tarjeta muestra `Pagado por {Secretaria} · {fecha}`, concepto/proveedor, categoría, monto, miniatura tocable de la foto del comprobante (o aviso rojo `Sin soporte`).
    - Botones `48px`: **`Marcar revisado`** (amarillo) y **`Anular pago`** (outline, abre anulación con motivo).
    - Toast al revisar: `"Pago de $ {monto} marcado como revisado."`

### Cómo lo ve la secretaria (`secretary`) mientras espera
- **Pago previsto sin aprobar (en `Pagos -> Por pagar`):** badge amarillo con reloj **`Por aprobar`** y línea `"Esperando aprobación de un socio"`. Botón `Ya pagué` deshabilitado con explicación debajo: `"Se habilita cuando un socio lo apruebe."` Sí puede abrir el detalle para subir o cambiar la foto del soporte.
- **Cuando un socio aprueba:** el badge pasa al estado normal de vencimiento con línea `"Aprobado por {Socio}"` y se activa el botón **`Ya pagué`**.
- **Cuando un socio rechaza:** aparece en su Campana y en `Por pagar` con badge rojo **`No aprobado`**, caja con `"Motivo ({Socio}): {motivo}"` y botón `Corregir y volver a enviar` (reabre 4b precargado).
- **Pago ya hecho sin revisar (en `Pagos -> Gastos` y `Nómina`):** badge discreto **`Por revisar`** (`"Pendiente de revisión de un socio"`). Al ser revisado por un socio, el badge desaparece y en el detalle queda `"Revisado por {Socio} el {fecha}"`.

---

## 7. "Cobrar por WhatsApp"

Abre `https://wa.me/57{10_digitos}?text={encodeURIComponent(mensaje)}`. Si el cliente no tiene teléfono guardado, el botón dice `Agregar teléfono para WhatsApp` y abre el campo de teléfono del cliente. Al abrir WhatsApp se muestra toast `"Abriendo WhatsApp con {Cliente}."` y se registra en el historial del cobro `"WhatsApp abierto por {usuario} · {fecha}"` (permite medir gestión según D-015).

### Textos exactos prellenados

- **Factura vencida (individual):**
  > Hola {primer_nombre_contacto}, te saluda {nombre_usuario} de EXCAVAL. Te escribo para recordar el saldo pendiente de {monto_saldo} por {concepto} (factura {reference}), que venció el {fecha_vencimiento}. Quedo atento al comprobante de pago. Muchas gracias.

- **Factura por vencer o vigente (individual):**
  > Hola {primer_nombre_contacto}, te saluda {nombre_usuario} de EXCAVAL. Te comparto el recordatorio del saldo de {monto_saldo} por {concepto} (factura {reference}), con vencimiento el {fecha_vencimiento}. Quedo atento. Muchas gracias.

- **Desde ficha de cliente con varias facturas pendientes:**
  > Hola {primer_nombre_contacto}, te saluda {nombre_usuario} de EXCAVAL. Te escribo para revisar el saldo pendiente de {nombre_cliente}, que a la fecha suma {monto_total_pendiente} en {N} facturas. Quedo atento para coordinar el pago. Muchas gracias.

*Reglas de reemplazo:* si no existe `contact`, iniciar con `"Hola, te saluda..."`; si no existe `reference`, omitir `"(factura {reference})"`; `{monto_saldo}` en formato completo `$ 18.400.000`; `{fecha_vencimiento}` en formato corto en español (`15 dic`).

---

## 8. Cambiar estado de máquina en 2 toques

- **Móvil (`MachineCard`):** además de tocar la tarjeta para ver la ficha completa, el control de estado en la tarjeta pasa a ser un botón dedicado de `48px` de alto (`[Icono · Estado actual · Cambiar ▾]`, separado del enlace de la ficha).
  - **Toque 1:** toca el botón de estado -> abre Sheet compacto **`Cambiar estado · {PLACA}`** con los 3 botones `min-h-14` ([machine-status-control.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-status-control.tsx)): `Trabajando`, `Disponible`, `En taller`.
  - **Toque 2:**
    - **`Disponible`:** aplica el cambio de inmediato (cliente = `Sin asignar`, ubicación = `Patio EXCAVAL`), cierra el Sheet y muestra toast `"{PLACA} ahora está Disponible."` (2 toques exactos).
    - **`Trabajando`:** en el mismo Sheet despliega el bloque **`¿Dónde va a trabajar?`** con:
      1. **Cliente** (obligatorio): selector buscable + **`+ Nuevo cliente`**. Error: `"Elige el cliente."`
      2. **Obra / ubicación** (obligatorio, ≥ 3 letras): input `Ej: Vía Rionegro–La Ceja, K12`. Error: `"Escribe dónde va a trabajar la máquina."`
      3. Si la máquina venía de `En taller`, aviso: `"Se marcará como terminado el mantenimiento en curso."`
      4. Botón amarillo `h-14`: **`Poner a trabajar`**. Toast: `"{PLACA} quedó trabajando con {Cliente}."`
    - **`En taller`:** abre `MaintenanceFormOverlay` (reemplazando el switch falso `"El taller dio factura en papel"` de [maintenance-form.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/maintenance-form.tsx) por el botón real **`Tomar foto de la factura del taller`**).
- **Escritorio (`MachineCardDesktop`):** conserva los 3 botones inline; tocar `Disponible` cambia en 1 toque, `Trabajando` abre el mini-diálogo de Cliente y Obra, y `En taller` abre el diálogo de mantenimiento.

---

## 9. "＋ Nuevo" desde selectores (cliente, proveedor, operario)

Se abre una mini-hoja sobre el formulario actual sin perder los campos ya escritos; al guardar, el nuevo tercero queda seleccionado automáticamente.

| Tipo | Título | Campos obligatorios | Campos opcionales | Botón principal | Errores de validación | Confirmación (toast) |
|---|---|---|---|---|---|---|
| **Cliente** (`client`) | `Nuevo cliente` | **Nombre o empresa** (`Ej: Constructora Andina`) | **Persona de contacto** (`Ej: Carlos Gómez`), **Teléfono / WhatsApp** (`inputMode="tel"`, `Ej: 314 552 8890`), **NIT o cédula** | `Guardar cliente` | Nombre vacío: `"Escribe el nombre del cliente."` · Duplicado: `"Ya existe {Nombre}. Búscalo en la lista."` · Teléfono inválido: `"Escribe un número de 10 dígitos."` | `"Cliente {Nombre} guardado."` |
| **Proveedor** (`supplier`) | `Nuevo proveedor` | **Nombre o empresa** (`Ej: Estación Texaco Rionegro`) | **Teléfono** (`inputMode="tel"`), **NIT o cédula** | `Guardar proveedor` | Nombre vacío: `"Escribe el nombre del proveedor."` · Duplicado: `"Ya existe {Nombre}. Búscalo en la lista."` | `"Proveedor {Nombre} guardado."` |
| **Operario** (`worker`) | `Nuevo operario` | **Nombre completo** (`Ej: Juan Muñoz`), **Sueldo por quincena** (`$`, `inputMode="numeric"`, > 0) | **Cargo o máquina** (`Ej: Operario excavadora EX-01`), **Teléfono** (`inputMode="tel"`), **Cédula** | `Guardar operario` | Nombre vacío: `"Escribe el nombre del operario."` · Sueldo ≤ 0: `"Escribe el sueldo por quincena."` · Duplicado: `"Ya existe {Nombre} en nómina."` | `"Operario {Nombre} agregado a nómina."` |

---

## 10. Estados vacíos, de carga y de error

### Estados vacíos (el botón se oculta para el Contador)

| Pantalla / sección | Título | Texto | Botón de acción |
|---|---|---|---|
| Inicio · Para atender | `Todo al día` | `No tienes cobros ni pagos vencidos ni próximos en los siguientes 3 días.` | Ninguno |
| Campana · Avisos | `Sin avisos pendientes` | `No hay nada vencido, nada por aprobar y todos los gastos tienen soporte.` | Ninguno |
| Bandeja de aprobaciones | `Nada por aprobar ni revisar` | `Estás al día con los pagos anotados por la secretaria.` | Ninguno |
| Cobros · Por cobrar | `Ningún cliente te debe` | `Cuando anotes una factura aparecerá aquí hasta que te paguen.` | `Anotar nueva factura` |
| Cobros · Cobradas | `Todavía no hay facturas cobradas` | `Cuando marques una factura como pagada pasará a esta lista.` | Ninguno |
| Cobros · Clientes | `Todavía no hay clientes` | `Agrega tu primer cliente para llevar sus facturas y cobros.` | `Agregar cliente` |
| Pagos · Por pagar | `No tienes pagos pendientes` | `Anota tus cuentas por pagar, cuotas o SOAT para que no se te pasen.` | `Anotar algo por pagar` |
| Pagos · Gastos | `No hay gastos en {mes}` | `Anota compras de combustible, repuestos o reparaciones con foto del recibo.` | `Anotar gasto` |
| Pagos · Nómina | `Todavía no hay operarios en nómina` | `Agrega tus operarios con su sueldo quincenal para llevar el control de pagos.` | `Agregar operario` |
| Cualquier lista filtrada sin resultados | `No hay resultados con este filtro` | `No encontramos registros que coincidan con lo que elegiste.` | `Ver todos` (o `Limpiar búsqueda`) |

### Estados de carga
- **Carga de pantalla / pestaña:** skeletons rectangulares (`bg-surface border border-divider`) con la misma altura de la tarjeta real (evita saltos de diseño) + `aria-busy="true"` y texto visible si supera 400 ms: `"Cargando datos de EXCAVAL..."`.
- **Guardado de formulario:** botón principal deshabilitado con spinner y texto `"Guardando..."`; campos bloqueados para evitar doble envío.
- **Subida de foto:** reemplaza el botón de foto por indicador `"Comprimiendo y subiendo foto..."`; el botón principal espera a que termine.
- **Apertura de foto firmada:** recuadro con altura reservada y texto `"Cargando foto..."`.

### Estados de error
- **Error al cargar datos de una pantalla:** caja `border-2 border-status-maintenance bg-status-maintenance-bg p-4`, icono `AlertTriangle`, título **`No se pudieron cargar los datos`**, texto `"Revisa tu conexión a internet e intenta de nuevo."`, botón `48px` **`Reintentar`**.
- **Error al guardar:** si el servidor envía mensaje de negocio (D-025), mostrarlo textual arriba del botón y en toast; en cualquier otro error: `"No se pudo guardar. Revisa la señal y vuelve a intentar."` + botón **`Reintentar`**.
- **Error al subir foto:** `"No se pudo subir la foto. Puede superar 10 MB o fallar la señal."` + botones `Intentar otra vez` y `Guardar sin foto`.
- **Sesión vencida:** `"Tu sesión se cerró por seguridad. Vuelve a entrar."` + botón `Iniciar sesión`.

---

## 11. Qué NO mostrarle al contador (`accountant`, solo consulta)

No se muestran controles deshabilitados que luego lanzan error (reemplaza el comportamiento temporal de Fase 2 en [use-excaval-actions.ts](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/use-excaval-actions.ts)):

| Zona | Ocultar completamente al Contador | Qué SÍ mantiene (solo lectura) |
|---|---|---|
| **Nav móvil y escritorio** | Botón **`+ Anotar`** (nav móvil pasa a 4 pestañas), enlace **`Cotizar`** en Sidebar, **Campana de avisos** en header/topbar. | `Inicio`, `Cobros`, `Pagos`, `Máquinas`, `Clientes`. |
| **Menú de perfil** | `Usuarios de la empresa`. | Su nombre, etiqueta `Contador · Solo consulta` y `Cerrar sesión`. |
| **Inicio** | Bloque **"Para atender ya"** (con sus botones), **banda de aprobaciones** y enlace `Ver los N avisos`. | Balance del mes, Entró/Salió, tarjetas resumen `Debo pagar` / `Me deben`, gráficas, últimos movimientos, resumen de máquinas y alertas. |
| **Cobros** | Botones `Abonaron`, `Ya pagó todo`, `Cobrar por WhatsApp`, `+ Nuevo cliente`, subir foto y anular en el detalle. | Listas `Por cobrar`, `Cobradas`, 
---
