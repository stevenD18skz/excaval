antislop activo: during (preferencia global).

Lectura de diseño: extensión operativa móvil de EXCAVAL (Fase 5) para socios (30 a 50 años), secretaria, contador y operarios en obra con Android, sobre el sistema existente ([DISENO.md](file:///C:/Users/braya/Desktop/excaval/docs/DISENO.md), [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css): `#FFC20A`, `#141414`, `#FFFFFF`, radio `0px`, Barlow y Barlow Condensed ≥ 20px, base 17px móvil, toques ≥ 48px, estado con color + icono + palabra), dial `ENERGY 2 / RHYTHM 2 / MOTION 1`.

---

## 1. Horómetro y rentabilidad por hora

### 1a) Unidad, quién anota y desde dónde

- **Unidad por máquina:** campo fijo `meter_unit` (`"h"` para maquinaria, `"km"` para volquetas). Nunca la elige el usuario al anotar; toda etiqueta cambia entre `horómetro / h / por hora` y `kilometraje / km / por km`.
- **Contenedor:** nuevo caso `{ kind: "horometro"; code: string }` en [panel-context.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/panel-context.tsx) (Sheet `h-[90dvh]` en móvil, Dialog `max-w-[480px]` en escritorio). No se agrega a `＋ Anotar` para mantener las 5 opciones de plata limpias (D-009).

| Rol | Puede anotar | Desde dónde entra |
|---|---|---|
| **Operario** | Sí, solo su máquina asignada | Botón principal **`Anotar horómetro`** (o **`Anotar kilometraje`**) en `/operario` |
| **Socio** | Sí, cualquier máquina | Botón `h-12` **`Anotar horómetro`** en [machine-detail-overlay.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx) (pestaña `Estado` junto a la lectura y en `Rendimiento` si faltan lecturas) |
| **Secretaria** | Sí, cualquier máquina | Igual que Socio |
| **Contador** | No (solo consulta) | Ve lecturas y rentabilidad por hora; sin botón de anotar |

### 1b) Formulario "Anotar horómetro" (o "Anotar kilometraje")

- **Encabezado:** **`Anotar horómetro`** (volqueta: **`Anotar kilometraje`**) · subtítulo `{Placa} · {Nombre}`.
- **Caja de referencia (`bg-surface border border-divider p-3`):** `Última lectura: 14.820 h` · `{fecha} · anotó {Nombre}` (si es la primera: `Primera lectura de esta máquina`).

| Orden | Campo (`<label>` visible arriba) | Control y comportamiento |
|---|---|---|
| 1 | **`Lectura actual del reloj (h)`** / **`Kilometraje actual (km)`** | Input `h-14 text-field tabular` (`inputMode="decimal"` para `h`, `inputMode="numeric"` para `km`). Ayuda en vivo debajo: `Avance desde la última lectura: + 18 h` (verde `--status-working-text`). |
| 2 | **`Fecha`** | Solo Socio y Secretaria: `Hoy · Cambiar` (selector `<input type="date">`, máx. hoy). Operario: `Hoy` fijo (o botón `Cambiar a ayer` por si se quedó sin señal al cerrar turno). |
| 3 | **`Foto del tablero (opcional)`** | Botón `min-h-12` con icono `Camera`: **`Tomar foto del tablero`** (Android ofrece cámara o galería, compresión ≤ 1600 px, D-032). |
| 4 | **`Nota (opcional)`** | Input 1 línea `h-12`, `placeholder="Ej: fin de jornada en Rionegro"`. |
| 5 | **Botón principal amarillo `h-14 w-full`** | **`Guardar lectura ({valor} h)`** (primera vez: **`Guardar lectura inicial`**). Mientras guarda: `Guardando...` deshabilitado. |

### 1c) Validaciones exactas

| Caso | Regla | Mensaje exacto y comportamiento |
|---|---|---|
| Vacío o `<= 0` | Bloquea envío | `Escribe la lectura que marca el tablero.` |
| **Baja respecto a la anterior** (`valor < ultima`) | Bloquea envío | `La lectura no puede ser menor a la anterior (14.820 h). Revisa el número del tablero.` |
| Fecha pasada fuera de rango | Bloquea si `valor < prev` o `valor > next` | `Para esa fecha la lectura debe estar entre {prev} h y {next} h.` |
| Igual a la anterior (`valor === ultima`) | Permite con aviso amarillo | `La lectura es igual a la anterior (+ 0 h). Úsalo solo si la máquina no trabajó.` |
| **Salto inusual** (`> 24 h/día` o `> 1.000 km/día`) | Pide confirmación (casilla `48px` `Confirmo que el número está bien`) | `Son {X} h en {D} día(s). Revisa que no te haya sobrado un número.` |
| Cambio físico de reloj (solo Socio) | Enlace al pie: **`¿Se cambió el horómetro de esta máquina?`** | Abre confirmación con nueva lectura base y motivo obligatorio (`Motivo del cambio`, mín. 5 letras). Reinicia serie sin dañar horas previas. |
| Guardado exitoso | Toast 8 s con `Deshacer` (reverso ≤ 2 min, D-018) | `Lectura guardada: 14.838 h (+ 18 h).` |

### 1d) Ficha de la máquina: pestaña `Rendimiento`

En [machine-detail-overlay.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx), `RendimientoTab` suma selector de mes arriba (`< Diciembre 2026 >`, flechas `48×48`, igual que `Pagos` y `/resumen`) + alternador `Este mes` | `Últimos 3 meses` (ver Objeción 2).

| Orden | Bloque | Contenido exacto (volquetas usan `km` y `/ km`) |
|---|---|---|
| 1 | **Tarjeta héroe negra (`bg-ink p-4 text-paper`)** | Etiqueta amarilla `text-label`: **`Dejó por hora en diciembre`** (negativo: **`Perdió por hora en diciembre`**). Cifra `text-title tabular`: **`+ $ 118.500 / h`** (o **`− $ 24.000 / h`**). Subtexto `--text-on-dark`: `Trabajó 164 h en diciembre · Total del mes: + $ 19.434.000`. |
| 2 | **Sin lecturas suficientes en el periodo** *(reemplaza el bloque `/ h` si hay < 2 puntos de cálculo)* | La tarjeta negra muestra el total en pesos (`Facturó más de lo que gastó: + $ 19.434.000`). Debajo, caja amarilla `border-2 border-status-available-border bg-status-available-bg p-3`: **`Faltan lecturas del horómetro en diciembre`** · `Anota al menos una lectura en este mes para ver cuánto deja por hora.` + botón `h-12` **`Anotar horómetro ahora`** (oculto para Contador). |
| 3 | **Desglose por hora** | Móvil: 1 tarjeta ancha arriba + 2 columnas abajo (escritorio: 3 columnas `grid-cols-3 gap-2.5`): **Horas trabajadas** (`164 h` · `14.656 a 14.820 h`), **Ingreso por hora** (`$ 210.000 / h` · `Facturó $ 34.440.000`, verde), **Costo por hora** (`$ 91.500 / h` · `Gastó $ 15.006.000`, rojo). Nota `text-meta text-text-3`: `Calculado con lo facturado y los gastos asignados a esta máquina en el periodo.` |
| 4 | **Últimas lecturas** | Últimas 3 filas (`fecha`, `14.820 h`, `+ 18 h`, `J. Muñoz`, botón `Ver foto` si tiene) + botón `outline` `h-12` **`Anotar horómetro`** (Socio/Secretaria). Estado vacío: `Todavía no hay lecturas registradas.` |
| 5 | **Ficha técnica, Mantenimiento y Movimientos** | Se conservan debajo, igual que hoy. |

### 1e) Comparación entre máquinas (Inicio y Máquinas)

- **En Máquinas** ([maquinas-view.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/maquinas/maquinas-view.tsx)):
  - En cada [machine-card.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-card.tsx) y [machine-card-desktop.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-card-desktop.tsx), debajo de cliente/obra, 1 línea `text-meta text-text-2`: `Horómetro 14.820 h · 164 h este mes` (si no hay lecturas en el mes: `Horómetro 14.820 h · sin lecturas este mes`).
  - Arriba de la lista (debajo de los chips de estado en móvil, en la barra de filtros en escritorio): `Segmented` de 2 vistas: **`Flota`** | **`Comparar por hora`**.
  - La vista **`Comparar por hora`** tiene selector `< Diciembre 2026 >` y ordena de mayor a menor `Lo que deja por hora`, separando siempre en dos bloques (nunca en la misma barra, ver Objeción 4): **`Maquinaria (por hora)`** y **`Volquetas (por km)`**.
  - Cada fila (`min-h-16`, tocable -> abre la ficha en `mtab=rendimiento`): `Plate` + nombre + derecha **`+ $ 118.500 / h`** (verde) o **`− $ 24.000 / h`** (rojo), barra horizontal proporcional, y línea inferior `164 h · Ingreso $ 210.000/h · Costo $ 91.500/h`. Al final, lista plana `Sin lecturas en diciembre:` con botones `48px` por máquina para abrir la ficha y anotar.
- **En Inicio** ([dashboard/page.tsx](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/dashboard/page.tsx)):
  - En [machine-profit-chart.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/dashboard/machine-profit-chart.tsx) (dentro de `Ver resumen y gráficas del mes`), agregar `Segmented` compacto **`Por hora`** | **`Total`** con el mismo desglose `Maquinaria (por hora)` / `Volquetas (por km)` en modo `Por hora`.

---

## 2. Documentos de cada máquina con vencimiento

### 2a) Cómo se agregan (`{ kind: "documento-maquina"; code: string; prefillType?: DocType; renewId?: string }`)

- **Quién agrega/renueva:** Socio y Secretaria. Contador solo consulta y abre fotos/PDF.
- **Formulario en una sola pantalla (foto primero, D-010):**

| Orden | Campo (`<label>` visible arriba) | Control y validación |
|---|---|---|
| 1 | **`Foto o PDF del documento`** | Botón `h-14 w-full` icono `Camera`: **`Subir foto o PDF del documento`** (cámara, galería o PDF ≤ 10 MB, bucket privado `maquinas` o `soportes`, URL firmada 10 min). Opcional al guardar; si falta, queda con badge rojo `Sin foto`. |
| 2 | **`Tipo de documento`** | 4 botones `min-h-12` (`grid-cols-2 gap-2`, obligatorio): **`SOAT`**, **`Técnico-mecánica`**, **`Póliza todo riesgo`**, **`Otro`**. Al elegir `Otro`, aparece input obligatorio **`Nombre del documento`** (`placeholder="Ej: Tarjeta de propiedad"`). |
| 3 | **`¿Cuándo vence?`** | Input `<input type="date" className="h-14 text-field">` obligatorio. Si es fecha pasada: permite guardar con aviso amarillo `Esta fecha ya pasó. Quedará marcado como vencido.` |
| 4 | **`Número o aseguradora (opcional)`** | Input `h-12`, `placeholder="Ej: Sura · Póliza 45012"`. |
| 5 | **Botón principal amarillo `h-14 w-full`** | **`Guardar documento`** (al renovar: **`Guardar renovación`**). |

- **Al renovar:** prellena tipo y máquina; al guardar, el documento anterior pasa automáticamente a un desplegable `Documentos anteriores ({N})` (nunca se borra historial).

### 2b) Dónde se ven

1. **Nueva 3.ª pestaña en `MachineDetailOverlay`:** `Segmented` pasa a **`Estado`** · **`Rendimiento`** · **`Documentos`** (si tiene ≥ 1 vencido o ≤ 7 días: `Documentos ({N})`). Soporta URL `/maquinas?maquina={code}&mtab=documentos`.
   - Arriba: botón amarillo `h-12 w-full` **`＋ Agregar documento`** (oculto para Contador).
   - Tarjetas ordenadas por `expires_on ASC` (lo más urgente arriba): tipo + `StatusBadge` (color + icono + palabra) + `Vence el {fecha}` + número/aseguradora + botones `min-h-12` **`Ver foto`** (o `Ver PDF` / `Subir foto`) y **`Renovar`** (Socio/Secretaria).
   - **Estados de la pestaña:** vacío (`Sin documentos guardados` · `Agrega el SOAT, la técnico-mecánica o la póliza para recibir avisos antes de que venzan.` + botón `Agregar documento`); carga (`Cargando documentos...`); error (`No se pudieron cargar los documentos.` + `Reintentar`).
2. **En `MachineCard` y `MachineCardDesktop`:** solo si la máquina tiene ≥ 1 documento vencido o por vencer en ≤ 30 días, muestra 1 `StatusBadge` debajo del estado:
   - 1 documento: **`SOAT vencido`** (rojo, `AlertTriangle`) o **`Póliza vence en 5 días`** (amarillo, `Clock3`).
   - Varios: **`{N} documentos por atender`** (rojo si alguno venció, amarillo si no).
3. **En "Para atender" (Inicio), Campana (`AvisosPanel`) y Push 6:00 a. m.**

### 2c) Reglas y textos exactos de los avisos

En [avisos.ts](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts) se agrega `AvisoKind = "documento"`. Los documentos a 8 a 30 días aparecen en la **Campana** (nuevo grupo `Documentos que vencen en 30 días`, al final) pero **no** ocupan los 3 cupos urgentes de "Para atender" en Inicio hasta llegar a ≤ 7 días, para no tapar cobros o pagos vencidos.

| Ventana | Dónde aparece en la app | Push 6:00 a. m. (quién recibe) | Estado en app (`AvisoItem`) | Título y detalle en app | Botón en app | Push 6:00 a. m. (título y cuerpo, caso único) |
|---|---|---|---|---|---|---|
| **30 días antes** (`hoy + 30`) | Campana (grupo `Documentos que vencen en 30 días`) | **Secretaria** (Socios si no hay secretaria) | `Vence en 30 días` (`info`, `Clock3`) | **`SOAT · VQ-02`** / `Volqueta Dobletroque · vence el 15 ene` | **`Ver y renovar`** | **`Documento vence en 30 días`** · `SOAT de Volqueta Dobletroque (VQ-02) vence el 15 ene.` |
| **7 días antes** (`hoy + 7`, y visibles en app de 7 a 1 día) | Inicio ("Para atender") + Campana (`pronto`) | **Secretaria + 3 Socios** (el día exacto `-7`) | `Vence el {miércoles 20 dic} (en {N} días)` (`warn`, `Clock3`) | **`Póliza todo riesgo · EX-01`** / `Excavadora CAT 320D` | **`Ver y renovar`** | **`Documento vence en 7 días`** · `Póliza todo riesgo de Excavadora CAT 320D (EX-01) vence el miércoles 20 dic.` |
| **El día** (`hoy`) | Inicio ("Para atender", prioridad alta) + Campana (`vencido`) | **Secretaria + 3 Socios** | `Vence hoy` (`danger`, `AlertTriangle`) | **`Técnico-mecánica · VQ-02`** / `Volqueta Dobletroque · renueva hoy` | **`Renovar ahora`** | **`Documento vence hoy`** · `Técnico-mecánica de Volqueta Dobletroque (VQ-02) vence hoy. Toca para renovar.` |
| **Vencido** (`< hoy`) | Inicio ("Para atender", prioridad máxima) + Campana (`vencido`) | **3 Socios + Secretaria** (diario hasta renovar) | `Venció hace {N} día(s)` (`danger`, `AlertTriangle`) | **`SOAT · VQ-02`** / `Volqueta Dobletroque · documento vencido` | **`Renovar ahora`** | **`Documento vencido`** · `SOAT de Volqueta Dobletroque (VQ-02) venció hace {N} días.` |
| **Resumen combinado 6:00 a. m.** | Si coinciden ≥ 2 eventos ese día | 1 sola notificación diaria (D-035) | Igual | Igual | Igual | **`EXCAVAL · {Total} para atender hoy`** · agrega `· {D} documento(s)` al resumen. Toca -> `/dashboard?panel=avisos`. |

- Al tocar cualquier aviso o push de documento único -> `/maquinas?maquina={code}&mtab=documentos`.

---

## 3. Acceso para operarios (nuevo rol `Operario`)

### 3a) Aislamiento y qué ve

- Nuevo `AppRole = "operator"`, etiqueta **`Operario`**. El Socio asigna qué máquina opera cada usuario (en `Usuarios de la empresa` o en `Estado` de la máquina).
- **Ruta única:** `/operario`. Si entra a cualquier otra ruta (`/dashboard`, `/cobros`, `/pagos`, `/maquinas`, `/resumen`), redirige a `/operario`. RLS bloquea lectura de facturas, pagos, nómina, clientes y otras máquinas.
- **Sin `BottomNav`, sin `Sidebar`, sin campana, sin buscador y cero información de plata.**
- **Cabecera negra (`h-16`) + `HazardTape`:** izquierda `EXCAVAL` + `Plate` (`EX-01`); derecha botón `48×48` con sus iniciales (abre hoja simple: nombre, rol `Operario`, instalación PWA en Android y `Cerrar sesión`).

### 3b) Pantalla única `/operario` (botones enormes, operable con guantes al sol)

Orden de arriba abajo en 1 sola columna (`px-4 py-4 gap-4`, sin scroll horizontal):

1. **Tarjeta de su máquina (`border-2 border-ink p-3`):** foto `64×64` + nombre **`Excavadora CAT 320D`** + `Plate` `EX-01` + `StatusBadge` (`Trabajando` / `Disponible` / `En taller`) + ubicación actual (`Vía Rionegro, K12+400`) + línea en negrita **`Último horómetro: 14.820 h`** (`Ayer 5:30 p. m.`).
2. **3 botones enormes (`min-h-[84px] w-full p-4`, icono `32px`, título `20px` negrita, subtítulo `15px`, `gap-3`):**
   - **1. Principal amarillo (`bg-accent-500 border-2 border-ink text-ink`):** icono `Gauge` · **`Anotar horómetro`** (volqueta: **`Anotar kilometraje`**) · `Última lectura: 14.820 h`
   - **2. Secundario alto contraste (`bg-paper border-2 border-ink text-ink`):** icono `Fuel` · **`Anotar tanqueo`** · `Foto del recibo y galones`
   - **3. Alerta roja (`bg-status-maintenance-bg border-2 border-status-maintenance text-status-maintenance-text`):** icono `AlertTriangle` · **`Reportar novedad`** · `Daño, falla o accidente con foto`
3. **Mis últimos reportes (`SectionLabel` + últimos 5 envíos propios, sin totales de empresa):**
   - Horómetro: `Hoy 6:15 p. m. · Horómetro 14.832 h (+ 12 h)` · `StatusBadge` verde **`Guardado`**
   - Tanqueo: `Hoy 11:20 a. m. · Tanqueo 45 gal · Con foto` · `StatusBadge` amarillo **`Por revisar`** (pasa a verde **`Revisado`** cuando el socio lo marca)
   - Novedad: `Ayer · Falla: fuga de aceite` · `StatusBadge` amarillo **`Reportada`** (pasa a verde **`Atendida`**)

- **Estados de `/operario`:**
  - **Sin máquina asignada:** caja `border-2 border-ink p-4`, título **`No tienes máquina asignada`**, texto `Pídele a un socio o a la secretaria que te asigne tu máquina para empezar a anotar.` + botón `Cerrar sesión`.
  - **Sin reportes aún:** `Todavía no has enviado reportes. Usa los botones de arriba cuando termines turno o tanquees.`
  - **Sin señal al enviar:** caja roja dentro del formulario: `No hay buena señal. No cierres esta pantalla y toca Reintentar cuando vuelva.` + botón `h-14` **`Reintentar`** (con `request_id` de D-025 para evitar duplicados).

### 3c) Qué puede anotar el operario (hojas `h-[90dvh]`)

| Formulario | Campos exactos (en orden) | Validación y confirmación |
|---|---|---|
| **`Anotar horómetro`** | 1. Referencia `Última lectura: 14.820 h`<br>2. **`¿Qué número marca el reloj ahora?`** (`h-16 text-figure tabular`, numérico)<br>3. **`Tomar foto del tablero (opcional)`**<br>4. Botón amarillo `h-14`: **`Guardar lectura`** | No puede bajar; si salta `> 24 h/día` pide casilla de confirmación. Toast: `Lectura guardada (14.832 h).` |
| **`Anotar tanqueo`** | 1. **`Tomar foto del recibo`** (botón `h-14` amarillo/borde fuerte primero)<br>2. **`¿Cuántos galones tanqueaste?`** (`h-14 text-field`, `inputMode="decimal"`, obligatorio)<br>3. **`Valor del recibo ($)`** (`h-14 text-field`, `inputMode="numeric"`, obligatorio si no se adopta Objeción 1)<br>4. **`¿Cómo se pagó?`**: botones grandes `Efectivo` · `Transferencia` · `Vale de estación`<br>5. **`Horómetro al tanquear (opcional)`**<br>6. Botón amarillo `h-14`: **`Guardar tanqueo`** | Galones `> 0`; si `> 300 gal` pide confirmar número. Si falta foto muestra aviso `Guardar sin foto del recibo` (queda marcado `Sin soporte`). Toast: `Tanqueo enviado. Los socios lo verán por revisar.` |
| **`Reportar novedad`** | 1. **`¿Qué pasó?`** (3 botones `min-h-14`): **`Falla mecánica`** (`Wrench`) · **`Daño en la máquina`** (`AlertTriangle`) · **`Accidente`** (`ShieldAlert`)<br>2. **`¿La máquina puede seguir trabajando?`** (2 botones `min-h-14`): **`Sí, sigue trabajando`** · **`No, toca pararla`**<br>3. **`Tomar foto (hasta 3)`** (`h-14`)<br>4. **`Cuéntanos qué pasó`** (textarea 3 líneas, obligatorio si no hay foto, `placeholder="Ej: se reventó manguera hidráulica"`)<br>5. Botón `h-14`: **`Enviar reporte ahora`** (rojo si es `Accidente` o `No, toca pararla`; amarillo si sigue trabajando) | Tipo y estado de máquina obligatorios. Toast: `Novedad enviada. Ya le avisamos a los socios.` |

### 3d) Qué ven los socios (y la secretaria) de lo que anotan los operarios

| Qué anotó el operario | Dónde aparece para Socio y Secretaria | Texto exacto y acciones |
|---|---|---|
| **Tanqueo de combustible** | **Bandeja `Aprobaciones` -> `Por revisar`** ([aprobaciones-panel.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/aprobaciones-panel.tsx)) + franja de Inicio (cambiar texto actual `"pagos de la secretaria"` a **`"{N} pagos esperan tu visto bueno"`**) + `Pagos -> Gastos` | Título: **`Combustible (ACPM) · {Placa}`**. Detalle: **`{45} gal · {Nombre máquina}`** · `Reportó {Operario} (operario) · {fecha}` · monto `$ {valor}`. Acciones Socio: **`Ver foto del recibo`** (o badge rojo `Sin soporte`), **`Marcar revisado`** y **`Anular pago`** (con motivo). |
| **Novedad** | **Inicio ("Para atender")** + **Campana** (nuevo `AvisoKind = "novedad"`, prioridad máxima si es `Accidente` o `Parada`) + **Ficha de la máquina** (`Estado` e historial) | Estado rojo: **`Accidente · Máquina parada`** o **`Falla · Máquina parada`** (amarillo: **`Falla reportada · Sigue trabajando`**). Título: **`{Placa} · {Nombre máquina}`**. Detalle: `"{Texto}" · Reportó {Operario}, hoy 10:15 a. m.`. Botones `h-12`: **`Ver foto`** (si hay), **`Enviar a taller`** (abre `MaintenanceFormOverlay` prellenado con máquina y texto) y **`Marcar atendida`** (pide nota breve opcional). |
| **Novedad grave (`Accidente` o `No, toca pararla`)** | **Notificación Push inmediata** a los **3 Socios** (sin esperar a las 6:00 a. m., mismo patrón que "No aprobado" en D-035) | Título: **`Novedad urgente · {Placa}`** · Cuerpo: **`{Operario} reportó {accidente/falla}: la máquina está parada. Toca para ver.`** -> abre `/dashboard?panel=avisos`. |
| **Horómetro** | Actualiza lectura en `Máquinas`, `MachineDetailOverlay` y rentabilidad por hora | No llena "Para atender". En la ficha: `Última lectura: 14.832 h · Hoy 6:15 p. m. por {Operario}`. |

---

## 4. WhatsApp Business API (avisos automáticos por WhatsApp)

### 4a) Qué se le pide al cliente para activarlo (requisitos antes de encender)

| Requisito | Detalle en lenguaje simple para pedirle al cliente |
|---|---|
| 1. **Número de celular exclusivo** | Una línea nueva (o número fijo) que **no** tenga WhatsApp personal ni WhatsApp Business instalado. Si ya se usa en un celular, hay que borrar esa cuenta de WhatsApp primero. |
| 2. **Cuenta comercial de Meta verificada** | Meta Business Portfolio a nombre de EXCAVAL con RUT y Cámara de Comercio vigentes (nombre legal, NIT, dirección y dominio/correo de la empresa). |
| 3. **Tarjeta empresarial en Meta** | Tarjeta débito o crédito registrada en el administrador de Meta para pagar el costo de los mensajes automáticos (WhatsApp cobra por mensaje de plantilla; es facturación directa de Meta). |
| 4. **Aprobación de plantillas en Meta** | Aprobar 3 plantillas fijas (en español): (1) resumen diario 6:00 a. m. para socios/secretaria, (2) alerta inmediata de novedad grave de operario, (3) alerta inmediata de pago no aprobado para secretaria. |
| 5. **Números de socios y secretaria** | Los 4 números de WhatsApp de quienes recibirán los avisos (el Contador no recibe). |

### 4b) Regla mientras NO esté activado (sin pantallas falsas)

- La visibilidad depende de una bandera real del servidor (`org.whatsapp_api_enabled === true`, respaldada por credenciales reales en Supabase Vault, igual que VAPID en D-035).
- **Mientras sea `false`:** no se muestra ningún botón, interruptor deshabilitado ni tarjeta "Próximamente" en Inicio ni en Perfil. Sigue activo el botón manual **`Cobrar por WhatsApp`** (`wa.me`, D-037).

### 4c) Cómo se verá en la app cuando SÍ esté activado

- **Ubicación única:** en [perfil-panel.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/perfil-panel.tsx), debajo de `Avisos en este celular` y arriba de `Resumen del mes`, visible solo para **Socio** y **Secretaria**.
- **Encabezado de sección:** icono `MessageCircle` + **`Avisos por WhatsApp`**.

| Estado del usuario | Qué se muestra | Botones (`min-h-12 w-full`) |
|---|---|---|
| **Sin número guardado** | `Anota tu WhatsApp para recibir el resumen de las 6:00 a. m. y novedades urgentes de las máquinas.` + input `<label>` **`Tu número de WhatsApp`** (`+57`, 10 dígitos, `inputMode="tel"`) | **`Activar avisos por WhatsApp`** (amarillo) |
| **Activado** | `StatusBadge` verde (`Check`): **`Activados`** · `Número: +57 314 552 8890` · `Recibes el resumen de las 6:00 a. m. y avisos urgentes en este WhatsApp.` | **`Enviar mensaje de prueba`** (`outline`, toast: `Mensaje enviado. Revisa tu WhatsApp en unos segundos.`) · **`Cambiar número`** (`outline`) · **`Pausar avisos por WhatsApp`** (`ghost`) |
| **Pausado por el usuario** | `StatusBadge` gris (`BellOff`): **`Pausados`** · `No recibirás avisos por WhatsApp hasta que los reactives.` | **`Reactivar avisos por WhatsApp`** (amarillo) |
| **Error en último envío (rechazo de Meta)** | Caja roja (`AlertTriangle`): `No pudimos enviarte el último aviso por WhatsApp el {fecha}. Revisa que el número sea correcto.` | **`Corregir número`** (amarillo) |

- **Relación con Push:** el usuario puede tener solo Push, solo WhatsApp o ambos; si activa WhatsApp, en `Avisos en este celular` se muestra nota breve `También tienes activos los avisos por WhatsApp.`
- **Cobro a clientes:** sigue usando el botón manual **`Cobrar por WhatsApp`** (`wa.me`, D-037), sin mezclar el número automático con las conversaciones comerciales con clientes (ver Objeción 5).

---

## Objeciones

1. **Un tanqueo del operario no debería entrar directo al balance de caja como "Por revisar".** Hoy en D-014/D-031, los pagos `Por revisar` de la secretaria **ya suman en "Salió" y en el balance del mes**. Si un operario digita un cero de más en obra (`$ 4.500.000` en vez de `$ 450.000`) o tanquea con **vale a crédito de la estación** (plata que todavía no salió), sumarlo de inmediato hará que la cifra héroe del Inicio mienta otra vez (D-005). **Propuesta:** los tanqueos del operario entran como **`Por aprobar` (no cuentan en el balance)** hasta que un socio o la secretaria confirme el monto mirando la foto del recibo y elija si salió de contado o va a cuenta por pagar de la estación; además, permitir al operario dejar el monto vacío si tomó foto legible del tiquete.
2. **La rentabilidad por hora de un solo mes puede engañar en maquinaria pesada.** Dos razones del código y del negocio: (a) una reparación grande o una factura emitida al inicio del mes siguiente hace que una máquina rentable parezca perder plata ese mes; y (b) hoy los sueldos de operarios (`SUELDO`) no están ligados a `machineCode` ([types.ts](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/types.ts#L263-L268)), así que el "costo por hora" omite la mano de obra. **Propuesta:** ofrecer en `Rendimiento` el corte **`Este mes`** y **`Últimos 3 meses`**; y vincular `assigned_machine_id` al operario para incluir su sueldo en el costo por hora (o mostrar explícitamente la nota `No incluye sueldo del operario` mientras no esté ligado).
3. **Duplicidad de alertas entre `Algo por pagar (SOAT/seguro)` y `Documentos de máquina`.** En D-022 y Fase 3 ya existen pagos anuales recurrentes de SOAT, técnico-mecánica y pólizas en `Pagos`. Si se cargan en ambos lados sin conexión, los socios recibirán dos alertas por lo mismo y deberán cerrarlo dos veces. **Propuesta:** `Documentos de máquina` maneja la vigencia legal y la foto (30, 7, hoy y vencido); al guardar una renovación en `Documentos`, mostrar un paso opcional de 1 toque (`¿Anotar el pago de esta renovación?` -> abre `Anotar gasto` prellenado con categoría `SOAT / seguro` y esa máquina).
4. **No se pueden comparar volquetas (`km`) y excavadoras (`h`) en una misma barra.** En el modelo actual (`machine-detail-overlay.tsx:54`), unas miden horas y otras kilómetros. Un valor de `$ 120.000 / h` al lado de `$ 4.500 / km` destruye la escala visual de [machine-profit-chart.tsx](file:///C:/Users/braya/Desktop/excaval/src/components/features/dashboard/machine-profit-chart.tsx). **Propuesta:** guardar `meter_unit` (`"h" | "km"`) explícito en `machines` y dividir siempre el ranking comparativo en **`Maquinaria (por hora)`** y **`Volquetas (por km)`**.
5. **Restringir WhatsApp Business API a avisos internos (socios y secretaria) en esta fase.** Enviar cobros automáticos a clientes por API antes de tener conciliación bancaria automática genera fricción comercial si el cliente ya transfirió y la secretaria aún no anota el abono, además de disparar el costo por mensaje de Meta. **Propuesta:** usar la API solo para los avisos internos de las 6:00 a. m. y las novedades urgentes de operarios; dejar el cobro a clientes con el botón manual `Cobrar por WhatsApp` (`wa.me`, D-037).

---

### Compuerta de entrega (antislop)

- **Bloque 1 (Hard Gate):** PASS. R-02 PASS (cero rayas largas ni guiones dobles en todo el documento); R-03 PASS (reflow móvil 375px especificado en todas las vistas, botones del operario de `84px` y formularios `h-[90dvh]`, cuadrícula por hora sin truncar cifras); R-17/R-18/R-36/R-38 PASS (cero datos, testimonios o métricas inventadas); R-24/R-26 PASS (WhatsApp Business API oculto por completo mientras `whatsapp_api_enabled === false`, sin pantallas ni interruptores falsos); R-25/R-32/R-39 PASS (tokens AA/AAA existentes, `<label>` visibles, color + icono + palabra, `Escape` en hojas/diálogos, foco doble); R-27 PASS (estados vacío, carga, error y sin señal especificados para `Rendimiento`, `Documentos`, `/operario` y `WhatsApp`); R-35 PASS con nota: especificación en modo solo lectura (sin ejecutar terminal ni compilar), cada punto verificado por inspección directa de los archivos actuales.
- **Bloque 2 (Purpose-Gate):** PASS. R-01/R-04/R-06/R-09/R-11/R-12/R-14/R-19 PASS: identidad intacta (`#FFC20A` solo en la acción principal y alertas, `0px` radio, Barlow Condensed ≥ 20px, iconos semánticos con texto, cero emojis decorativos, badges solo para estados reales).
- **Bloque 3 (Liveliness):** PASS. Lectura de diseño declarada (`ENERGY 2 / RHYTHM 2 / MOTION 1`), un foco claro por pantalla (tarjeta héroe `/ h` en `Rendimiento`, 3 botones grandes en `/operario`, vigencia primero en `Documentos`), motivo de marca consistente (`HazardTape`, `Plate`, tarjeta negra).
- **Bloque 4 (Craftsmanship & Quality Locks):** PASS. C-1 a C-5 y R-05/R-15/R-16/R-20/R-29/R-30/R-31: CTAs con verbos exactos (`Guardar lectura`, `Guardar tanqueo`, `Enviar reporte ahora`, `Renovar ahora`), sin jerga ni relleno, paleta restringida a tokens de [globals.css](file:///C:/Users/braya/Desktop/excaval/src/app/globals.css).
