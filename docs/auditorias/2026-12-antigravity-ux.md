# Auditoría UX/UI — Antigravity (ronda 1, dic 2026)

> Informe original, sin editar. Las decisiones tomadas a partir de él están en [../DECISIONES.md](../DECISIONES.md).


# Informe UX/UI: Rediseño EXCAVAL (móvil primero, 30 a 50 años)

---

## 1. Auditoría de legibilidad y accesibilidad

### 1.1 Tamaños de letra y tipografía

| Hallazgo actual | Archivo y líneas | Valor propuesto |
|---|---|---|
| Microtextos de `10px` en etiquetas KPI, badges y ejes | [stat-card.tsx](../../src/components/shared/stat-card.tsx#L27), [dashboard/page.tsx](../../src/app/(administrador)/dashboard/page.tsx#L153-L165), [cuentas-view.tsx](../../src/app/(administrador)/cuentas/cuentas-view.tsx#L124), [payroll-row.tsx](../../src/components/features/expenses/payroll-row.tsx#L38), [balance-chart.tsx](../../src/components/features/dashboard/balance-chart.tsx#L26) | Mínimo `14px` para etiquetas y `13px` solo para badges cortos en negrita |
| Navegación inferior y metadatos a `10.5px` y `11px` | [bottom-nav.tsx](../../src/components/layout/bottom-nav.tsx#L35), [section-label.tsx](../../src/components/shared/section-label.tsx#L22), [invoice-card.tsx](../../src/components/features/invoices/invoice-card.tsx#L41-L53), [expense-card.tsx](../../src/components/features/expenses/expense-card.tsx#L38) | `12px` a `13px` en nav inferior (sin condensar) y `14px` en metadatos de tarjetas |
| Campos de texto a `15px` (dispara auto-zoom en iOS Safari) | [clientes-view.tsx](../../src/app/(administrador)/clientes/clientes-view.tsx#L101), [login-form.tsx](../../src/components/features/auth/login-form.tsx#L71-L90) | Mínimo `16px` (`text-base`) en todos los `<input>` |
| Solo se cargan pesos `400` en Barlow y `600` en Barlow Condensed (genera faux-bold borroso en Android) | [layout.tsx](../../src/app/layout.tsx#L6-L16) | Cargar `Barlow` en `400, 500, 600, 700` para toda la interfaz y dejar `Barlow Condensed` (`600, 700`) solo para títulos `>= 24px` y montos |

### 1.2 Contraste WCAG 2.1 (ratios calculados)

| Combinación actual | Ratio actual | Estado WCAG | Donde aparece | Propuesta y ratio nuevo |
|---|---|---|---|---|
| `--text-4` (`#8a8a86`) sobre `--paper` (`#ffffff`) | **3.47:1** | FALLA AA (req. 4.5:1) | [machine-profit-chart.tsx](../../src/components/features/dashboard/machine-profit-chart.tsx#L80), [balance-chart.tsx](../../src/components/features/dashboard/balance-chart.tsx#L66), [machine-card-desktop.tsx](../../src/components/features/machines/machine-card-desktop.tsx#L91) | Reemplazar por `#4D4D4A` (**8.48:1** sobre blanco) |
| `--accent-700` (`#a87c00`) sobre `#ffffff` y `#f6f6f4` | **3.79:1** / **3.50:1** | FALLA AA (req. 4.5:1) | [dashboard/page.tsx](../../src/app/(administrador)/dashboard/page.tsx#L217), [expense-card.tsx](../../src/components/features/expenses/expense-card.tsx#L44), [presupuesto-view.tsx](../../src/app/(administrador)/presupuesto/presupuesto-view.tsx#L97), [button.tsx](../../src/components/ui/button.tsx#L20), [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L118) | Usar `--accent-800` `#6E5100` (**7.39:1** sobre blanco, **6.83:1** sobre `#f6f6f4`) |
| `:focus-visible` (`#ffc20a`) y borde/punto `AVAILABLE` (`#ffc20a`) sobre `#ffffff` | **1.62:1** | FALLA 1.4.11 (req. 3:1) | [globals.css](../../src/app/globals.css#L164-L167), [dashboard/page.tsx](../../src/app/(administrador)/dashboard/page.tsx#L231-L236), [maquinas-view.tsx](../../src/app/(administrador)/maquinas/maquinas-view.tsx#L150) | Foco con anillo doble `#141414` + `#FFC20A` (**18.4:1**). Borde/punto disponible en `#8A6500` (**5.0:1** sobre blanco) |
| `--divider-strong` (`rgba(20,20,20,0.24)` aprox. `#c7c7c7`) sobre `#ffffff` en inputs y chips | **1.69:1** | FALLA 1.4.11 (req. 3:1) | [globals.css](../../src/app/globals.css#L18-L72), [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L140), [abono-form.tsx](../../src/components/features/invoices/abono-form.tsx#L66) | Borde de inputs y botones secundarios en `#595955` (**7.0:1** sobre blanco) |
| `--text-3` (`#6c6c68`) sobre `#f6f6f4` y `#ffffff` | **4.87:1** / **5.27:1** | Pasa AA justo (débil al sol) | [globals.css](../../src/app/globals.css#L24), usado en todos los subtítulos | Subir a `#4D4D4A` (**7.84:1** en `#f6f6f4`, **8.48:1** en blanco) |
| `--nav-inactive` (`#8f8f8a`) sobre `#141414` | **5.67:1** | Pasa AA (débil a `10.5px` al sol) | [bottom-nav.tsx](../../src/components/layout/bottom-nav.tsx#L31), [sidebar.tsx](../../src/components/layout/sidebar.tsx#L54) | Subir a `#D6D6D0` (**12.62:1** sobre `#141414`) |

### 1.3 Áreas táctiles (< 44px) y semántica

- **Botones por defecto de `32px` (`h-8`) y `28px` (`size-7`)**: [button.tsx](../../src/components/ui/button.tsx#L23-L32). Esto deja en **32px** de alto los botones principales del detalle de factura ("Registrar abono", "Marcar cobrada", "Ver cliente", "Llamar" en [invoice-detail-overlay.tsx](../../src/components/features/invoices/invoice-detail-overlay.tsx#L173-L199)), en **32px** el botón "Atrás" de [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L244-L251) y en **28x28px** el botón cerrar `X` de todos los sheets y modales ([sheet.tsx](../../src/components/ui/sheet.tsx#L66-L70), [dialog.tsx](../../src/components/ui/dialog.tsx#L66-L70)). **Propuesta**: `min-h-12` (`48px`) por defecto en botones móviles y `size-11` (`44x44px`) mínimo en iconos de cierre.
- **Chips y selectores de `36px` y `40px`**: filtros en [salidas-view.tsx](../../src/app/(administrador)/salidas/salidas-view.tsx#L133) y [maquinas-view.tsx](../../src/app/(administrador)/maquinas/maquinas-view.tsx#L142) (`min-h-9`, 36px); selectores en [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L154) y [maintenance-form.tsx](../../src/components/features/machines/maintenance-form.tsx#L90) (`min-h-10`, 40px); botón de foto en [machine-photo-upload.tsx](../../src/components/features/machines/machine-photo-upload.tsx#L51) (`24x24px` compacto, `36px` normal). **Propuesta**: mínimo `44px` de alto con `8px` de separación entre elementos.
- **Enlaces inline sin altura táctil (~15px)**: "Ver flota" ([dashboard/page.tsx](../../src/app/(administrador)/dashboard/page.tsx#L215-L220)) y "Cambiar máquina" ([presupuesto-view.tsx](../../src/app/(administrador)/presupuesto/presupuesto-view.tsx#L94-L100)). **Propuesta**: botón texto con `min-h-11 px-2`.
- **Faltan `<h1>`, `prefers-reduced-motion` y controles reales**: [mobile-header.tsx](../../src/components/layout/mobile-header.tsx#L36) usa `<h2>` sin ningún `<h1>` en el panel; [globals.css](../../src/app/globals.css#L196-L219) no respeta `prefers-reduced-motion`; el botón de lupa en [mobile-header.tsx](../../src/components/layout/mobile-header.tsx#L25-L31) y el buscador de [desktop-topbar.tsx](../../src/components/layout/desktop-topbar.tsx#L14-L21) no tienen acción.

### 1.4 Mayúsculas, tracking y códigos crípticos

- **Exceso de `uppercase` + `tracking-[.08em..16em]`** sobre fuente condensada en [section-label.tsx](../../src/components/shared/section-label.tsx#L22), [stat-card.tsx](../../src/components/shared/stat-card.tsx#L27), [button.tsx](../../src/components/ui/button.tsx#L7), [bottom-nav.tsx](../../src/components/layout/bottom-nav.tsx#L35), [status-badge.tsx](../../src/components/shared/status-badge.tsx#L26). **Propuesta**: usar formato oración (`normal-case`, `tracking-normal`) en botones, navegación, estados y etiquetas.
- **Códigos que obligan a descifrar**:
  - `REP`, `REPÁ` (casi indistinguible de `REP`), `CMB`, `PTO`, `SUE` en [types.ts](../../src/lib/excaval/types.ts#L108-L117), [expense-card.tsx](../../src/components/features/expenses/expense-card.tsx#L32), [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L95) y [dashboard/page.tsx](../../src/app/(administrador)/dashboard/page.tsx#L267). **Propuesta**: ícono reconocible + palabra completa ("Repuesto", "Taller", "ACPM", "Obra/Oficina", "Sueldo").
  - `FAC-0182` protagonizando la tarjeta antes del nombre del cliente ([invoice-card.tsx](../../src/components/features/invoices/invoice-card.tsx#L38-L40)). **Propuesta**: cliente primero en `18px`; número `#182` en texto secundario discreto.
  - Selector de máquina por código puro (`EX-01`, `VQ-02`) sin nombre en [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L146-L163). **Propuesta**: mostrar "Excavadora CAT 320D" (y `EX-01` debajo o en paréntesis).

---

## 2. Auditoría de flujos (móvil)

| Tarea clave | Flujo actual (taps reales) | Fricciones / fallos detectados | Flujo ideal propuesto |
|---|---|---|---|
| **1. Registrar un gasto con foto** | **8 a 9 taps** (desde Inicio: `Salidas` > `Registrar salida` > elegir categoría > tap monto + escribir > tap descripción + escribir > elegir máquina > `Continuar` > tap foto > `Guardar`) | El wizard promete "un solo dato por pantalla" pero mete 3 campos en el paso 2 ([expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L115-L166)). **El botón de foto es falso**: solo cambia un booleano ([expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L192-L195)), no abre cámara. | **4 taps en 1 pantalla**: Botón central `+` > `Anotar gasto` > 1 sola vista con: botón grande de cámara real (`capture="environment"`), campo monto grande, 4 botones de categoría con nombre claro, descripción opcional si ya hay foto, selector de máquina con nombre > `Guardar`. |
| **2. Registrar cobro o abono** | **Abono: 6 a 7 taps + scroll.** **Cobro total: 4 a 5 taps + scroll** (`Inicio` > alerta > tarjeta factura > scroll al fondo > `Registrar abono` o `Marcar cobrada` > monto > `Guardar`) | En móvil no hay acción rápida en la tarjeta; los botones dentro del detalle miden `32px`; en escritorio [invoice-row.tsx](../../src/components/features/invoices/invoice-row.tsx#L70) oculta `Marcar cobrada` para facturas con abono parcial (`PARTIAL`). | **2 a 3 taps**: En Inicio ("Me deben") o en `Por cobrar`, cada factura pendiente muestra el **saldo que falta** y 2 botones abajo (`48px`): `Abonaron` (abre monto con atajos: mitad / saldo total) y `Ya pagó todo` (1 tap con deshacer 5 s). |
| **3. Ver qué me deben** | **1 a 2 taps** (alerta en Inicio > lista en `Cuentas`) | En Inicio no se ven los deudores. En [invoice-card.tsx](../../src/components/features/invoices/invoice-card.tsx#L65) el número grande es el **total original** (`$ 28.400.000`), obligando a restar mentalmente el abono de `$ 10.000.000`. En `Clientes` ([clientes-view.tsx](../../src/app/(administrador)/clientes/clientes-view.tsx#L33-L35)), las facturas `PARTIAL` se ignoran y muestra deudores como **"Al día"**. | **0 taps (visible en Inicio)**: Tarjeta "Me deben" con saldo real pendiente y top 3 clientes ordenados por días de atraso, con saldo exacto faltante y botón directo de WhatsApp/Llamar. |
| **4. Ver qué debo pagar** | **No existe (bloqueado)** | Solo existen gastos ya pagados. No hay registro de facturas de taller/proveedores a crédito, cuotas de bancos, SOAT ni recordatorios de quincena. Es el dolor #1 del cliente. | **0 taps (visible en Inicio)** + **1 tap** para lista completa en `Pagos > Por pagar`: muestra vencidos, esta semana y próximos 15 días con botón `Ya pagué` (adjunta comprobante y crea el gasto). |
| **5. Cambiar estado de una máquina** | **3 taps** (Trabajando/Disponible: `Máquinas` > tarjeta > estado). **6 a 7 taps** (Mantenimiento: abre segundo modal [maintenance-form.tsx](../../src/components/features/machines/maintenance-form.tsx)) | Al pasar a `WORKING`, [store.ts](../../src/lib/excaval/store.ts#L186) mantiene `client: "Sin asignar"` y nunca pregunta la obra. En mantenimiento, el botón de factura también es un toggle falso ([maintenance-form.tsx](../../src/components/features/machines/maintenance-form.tsx#L120-L124)). | **2 taps** en tarjeta móvil: botón `Cambiar estado` en la misma tarjeta abre 3 opciones grandes (`Trabajando`, `Libre`, `En taller`). Si elige `Trabajando`, sugiere clientes/obras recientes en 1 tap; si elige `En taller`, pide solo motivo corto y días estimados (el costo se puede agregar después cuando llegue la factura). |
| **6. Pagar nómina** | **Roto / 8 taps manuales** (`Salidas` > `Sueldos` > ver quién falta > `Registrar salida` > escribir todo a mano) | [payroll-row.tsx](../../src/components/features/expenses/payroll-row.tsx#L19-L42) es solo lectura y lee datos fijos de [seed-data.ts](../../src/lib/excaval/seed-data.ts#L143). Aunque se registre una salida de sueldo, Sebastián Ríos sigue saliendo "Pendiente". | **2 a 3 taps**: En `Pagos > Nómina` (o desde el recordatorio de quincena en Inicio), cada operario pendiente tiene botón `Pagar` (y un botón general `Pagar quincena`). Al tocar, confirma monto (editable por extras/adelantos) + foto de transferencia opcional > marca Pagado y asienta la salida. |

---

## 3. Sistema de diseño propuesto

### 3.1 Escala tipográfica (px)
Fuente principal: **Barlow** (`500, 600, 700`) para todo el texto de lectura y controles. **Barlow Condensed** (`600, 700`, `tabular-nums`) únicamente para cifras grandes y encabezados de página.

| Nivel | Tamaño | Peso | Fuente | Uso |
|---|---|---|---|---|
| Hero cifra | `36px` (móvil) / `44px` (PC) | `700` | Barlow Condensed | Plata libre en Inicio |
| Título pantalla (`h1`) | `26px` / `28px` | `700` | Barlow Condensed | Encabezado de cada vista |
| Cifra tarjeta / monto | `22px` a `26px` | `700` | Barlow Condensed | Saldos de factura, totales |
| Título de tarjeta | `18px` | `600` | Barlow | Nombre de cliente, máquina o gasto |
| Cuerpo / inputs / botones | `16px` | `500` / `600` | Barlow | Texto principal, campos de formulario, botones |
| Metadatos y subtítulos | `14px` | `500` | Barlow | Fechas, ubicación, conceptos, rótulos de sección |
| Etiquetas nav / badges | `13px` | `600` | Barlow | Pestañas inferiores, etiquetas de estado (mínimo absoluto) |

### 3.2 Espaciado y áreas táctiles
- **Base 4px**: padding lateral de pantalla `16px`; padding interno de tarjeta `16px`; separación entre tarjetas `12px`; separación entre bloques `24px`.
- **Botón primario / secundario móvil**: alto mínimo `48px` (`min-h-12`), ancho completo en formularios.
- **Controles pequeños (chips, iconos, cerrar `X`, pestañas)**: mínimo `44x44px` con separación mínima de `8px` entre controles vecinos.
- **Esquinas**: conservar `0px` (identidad industrial) en tarjetas, headers y bloques de resumen; usar borde claro de `2px` en controles interactivos para distinguir de un vistazo qué es tocable y qué es informativo.

### 3.3 Paleta alto contraste (mantiene identidad amarillo/negro)

| Rol | Token | Hex | Contraste verificado |
|---|---|---|---|
| Base oscura (header, nav, tarjeta hero) | `--ink` | `#141414` | 18.4:1 con blanco |
| Amarillo marca (CTA principal, acento sobre negro) | `--brand` | `#FFC20A` | **11.38:1** con `#141414` |
| Amarillo oscuro para enlaces/iconos sobre claro | `--brand-text` | `#6E5100` | **7.39:1** sobre `#FFFFFF` |
| Fondo principal / secundario | `--paper` / `--surface` | `#FFFFFF` / `#F5F5F2` | Base limpia para luz solar |
| Texto principal / secundario | `--text` / `--text-2` | `#141414` / `#4D4D4A` | **18.4:1** / **8.48:1** sobre blanco |
| Texto secundario sobre negro (nav inactiva) | `--text-dark-muted` | `#D6D6D0` | **12.62:1** sobre `#141414` |
| Borde de inputs y botones secundarios | `--border-control` | `#595955` | **7.0:1** sobre blanco |
| Estado OK (Trabajando / Pagado / Al día) | fondo / texto / borde | `#E4F2EA` / `#0F5334` / `#146C43` | **7.88:1** texto, **6.3:1** borde |
| Estado Atención (Por cobrar / Libre / Próximo) | fondo / texto / borde | `#FFF4CC` / `#5C4400` / `#8A6500` | **8.5:1** texto, **5.0:1** borde |
| Estado Urgente (Vencido / En taller) | fondo / texto / borde | `#FCE8E6` / `#8A1F11` / `#B3261E` | **7.8:1** texto, **6.4:1** borde |

### 3.4 Reglas de copy (lenguaje de dueño de obra en Antioquia)
1. **Hablar de plata real, no de contabilidad**: usar "Entró", "Salió", "Me deben", "Tengo que pagar", "Queda libre".
2. **Eliminar siglas y códigos del primer plano**: nada de `REP`, `REPÁ`, `CMB`, `PTO`, `SUE` ni `FAC-0182` en cajas negras. Mostrar el nombre real del cliente, la máquina o el tipo de gasto.
3. **Oraciones cortas y en formato normal**: nunca todo en mayúsculas con letras separadas; verbos directos en botones (`Cobrar`, `Pagar`, `Guardar gasto`, `Tomar foto`).

| Copy actual | Copy propuesto |
|---|---|
| `Ganancia neta · Libre` | `Plata libre en caja` (y debajo `Facturado`) |
| `Ingresos` / `Egresos` | `Entró` / `Salió` |
| `Libro de cuentas digital` | `Por cobrar` |
| `Control de salidas` | `Pagos y gastos` |
| `Gastos de punto` (`PTO`) | `Gastos de obra y oficina` |
| `2 quincenas asentadas` | `2 quincenas pagadas` |
| `Semáforo de flota · 8 ACTIVOS` | `Máquinas · 8 equipos` |
| `Clientes y archivo CRM` | `Clientes` |
| `Ver papel` | `Ver factura` |

---

## 4. Arquitectura de información

### Diagnóstico de las 5 pestañas actuales (`Inicio, Cuentas, Salidas, Máquinas, Clientes`)
- **"Cuentas" y "Salidas" confunden**: no deja claro dónde van las deudas propias ("Por pagar").
- **"Clientes" ocupa un lugar valioso en la barra inferior** que se usa poco frente a registrar un gasto o revisar vencimientos diarios.
- **No hay botón global de captura rápida**: anotar un gasto con foto exige navegar primero a Salidas.
- **El cotizador (`/presupuesto`) está escondido** al fondo de Máquinas ([maquinas-view.tsx](../../src/app/(administrador)/maquinas/maquinas-view.tsx#L186)).

### Navegación final propuesta (móvil: 4 destinos + botón central `+`)

| Posición | Etiqueta | Qué contiene |
|---|---|---|
| 1 | **Inicio** | Vencimientos urgentes (cobros y pagos), caja libre del mes, resumen de máquinas |
| 2 | **Cobros** | Pestañas internas: **Por cobrar** (facturas pendientes/vencidas), **Cobradas**, **Clientes** (directorio + historial por cliente) |
| 3 (centro) | **`+` Anotar** | Botón destacado amarillo `#FFC20A` con icono negro (`56x56px`): abre menú de 4 acciones grandes: **Anotar gasto (foto)**, **Programar algo por pagar**, **Registrar cobro/abono**, **Crear factura o cotización** |
| 4 | **Pagos** | Pestañas internas: **Por pagar** (deudas, talleres, cuotas, SOAT, recordatorios), **Gastos** (ya pagados con recibo), **Nómina** (quincenas de operarios) |
| 5 | **Máquinas** | Semáforo de flota, cambio rápido de estado, mantenimientos, rentabilidad por equipo y acceso directo a **Cotizar** |

- **Recordatorios**: viven arriba del todo en **Inicio** ("Para hoy / Esta semana") y en una campana con contador en el header (reemplazando la lupa inactiva).
- **Escritorio (sidebar)**: `Inicio`, `Cobros`, `Pagos y gastos`, `Máquinas`, `Clientes`, `Cotizar`, más botón amarillo fijo `+ Anotar` arriba del menú.

---

## 5. Pantalla de Inicio ideal (los primeros 3 segundos)

En móvil, el dueño debe responder tres preguntas sin pensar: **¿qué se vence ya?, ¿cuánta plata real tengo? y ¿cómo están las máquinas?**

1. **Barra superior compacta**: `EXCAVAL` + selector de mes (`Julio 2026`) + campana de recordatorios con badge numérico (quitar el botón de lupa roto y mover `Cerrar sesión` a un menú de perfil/configuración para evitar cierres por accidente).
2. **Bloque 1 (above the fold): "Para atender ya" (2 tarjetas de acción lado a lado)**:
   - **Tengo que pagar**: total que vence esta semana (incluye quincena pendiente, proveedores, cuotas/SOAT) + cuántas obligaciones vencen pronto. Tocar lleva a `Pagos > Por pagar`.
   - **Me deben**: total real en la calle (descontando abonos) + cuántas están vencidas. Tocar lleva a `Cobros > Por cobrar`.
3. **Bloque 2: Próximos 3 vencimientos accionables**: lista corta mezclando lo más urgente (ej. "Vencida 12 días: Constructora Andina, faltan $ 18,4 M" con botón `Cobrar / WhatsApp`; "Quincena pendiente: Sebastián Ríos, $ 1,85 M" con botón `Pagar`).
4. **Bloque 3: Plata del mes (tarjeta oscura compacta)**: cifra grande de **Plata libre en caja** (cobrado real menos gastado real), y debajo en 2 columnas: **Entró (cobrado)** y **Salió (gastado)**.
5. **Bloque 4: Estado de las máquinas**: 3 bloques tocables con color + ícono + número grande (`4 Trabajando`, `2 Libres`, `2 En taller`).
6. **Bloque 5 (debajo del pliegue)**: **Máquinas que dan pérdida o alerta** (en vez de un ranking largo de 8 barras) y enlace **"Ver resumen y gráficas del mes"** para balance de 6 meses y desglose por categoría.

---

## 6. Desacuerdos o alertas

1. **Error grave de negocio en la cifra principal del Dashboard ("Ganancia neta · Libre")**: en [aggregates.ts](../../src/lib/excaval/aggregates.ts#L76-L80), `neta` resta los egresos del total **facturado**, no del total **cobrado**. Hoy le muestra al dueño **$ 53.370.000 "libres"** cuando hay **$ 39.080.000 sin cobrar** en la calle (la caja real libre es **$ 14.290.000**). Para alguien sin formación contable, esa cifra induce a gastar plata que no existe en la cuenta. Debe mostrarse primero **Caja real (cobrado menos pagado)** y dejar lo facturado como dato secundario.
2. **Exceso de decoración "blueprint" contra la legibilidad real**: mantener amarillo `#FFC20A`, negro y esquinas rectas funciona muy bien como marca, pero las cruces `+` en cada esquina ([blueprint.tsx](../../src/components/shared/blueprint.tsx)), las tramas diagonales (`doc-hatch`, `egreso-hatch`) y usar `Barlow Condensed` para texto de interfaz añaden ruido visual a usuarios de 40 a 50 años bajo el sol. Conviene retirar `Blueprint` del panel interno, limitar `HazardTape` solo al header/login y pasar los textos de interfaz a `Barlow` regular/semibold.
3. **Controles falsos y bugs silenciosos antes de mostrar a usuarios**:
   - Subir foto de recibo en [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx#L192-L195), factura en [maintenance-form.tsx](../../src/components/features/machines/maintenance-form.tsx#L120-L124) y factura en [invoice-detail-overlay.tsx](../../src/components/features/invoices/invoice-detail-overlay.tsx#L155-L167) no abren cámara ni selector de archivo.
   - Los buscadores de [mobile-header.tsx](../../src/components/layout/mobile-header.tsx#L25-L31) y [desktop-topbar.tsx](../../src/components/layout/desktop-topbar.tsx#L14-L21) no hacen nada.
   - En [clientes-view.tsx](../../src/app/(administrador)/clientes/clientes-view.tsx#L33-L35) y [client-detail-content.tsx](../../src/components/features/clients/client-detail-content.tsx#L31-L33) solo se suman facturas `PENDING` e ignoran las `PARTIAL`, marcando como **"Al día"** a clientes que deben millones.
4. **Falta WhatsApp en cobros internos**: en Colombia el cobro a constructoras y maestros de obra pasa por WhatsApp con el soporte/saldo. La página pública usa `wa.me`, pero el panel interno solo ofrece llamada (`tel:`). Agregar botón **Cobrar por WhatsApp** con mensaje prellenado (cliente, máquina y saldo exacto) ahorra llamadas incómodas y acelera el recaudo.
5. **No existe creación de facturas ni de clientes, ni diferenciación de roles**: la secretaria necesita cargar facturas, gastos, obligaciones por pagar y recibos (y exportar a Excel para el contador); el dueño necesita aprobar pagos y consultar alertas rápidas. Conviene contemplar roles (`dueno`, `asistente`) y estados de aprobación desde el diseño del esquema Supabase.
6. **Aclaración técnica sobre persistencia actual**: el contexto indica `localStorage`, pero [store.ts](../../src/lib/excaval/store.ts#L270) usa `sessionStorage` (los cambios se pierden al cerrar la pestaña). Conviene tenerlo presente en las demos mientras entra Supabase.
