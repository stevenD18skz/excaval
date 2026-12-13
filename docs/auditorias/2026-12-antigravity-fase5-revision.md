antislop activo: during (preferencia global).

### BLOQUEANTE

1. **Punto decimal borrado al anotar horómetro (multiplica por 10 en Android)**
   - **Dónde:** [operario-view.tsx:301](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L301), [horometro-form.tsx:27](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/horometro-form.tsx#L27)
   - **Qué sufre el usuario:** El teclado numérico Android (`inputMode="decimal"`) entrega `.` como separador decimal. Si el operario o socio escribe `14820.5`, `value.replace(/\./g, "").replace(",", ".")` elimina el punto y convierte la lectura en `148.205 h`, disparando falsas alertas de salto o corrompiendo el historial.
   - **Cambio exacto:** Tratar `.` como separador de miles solo si hay coma o si va seguido de 3 dígitos exactos: `const raw = value.includes(",") ? value.replace(/\./g, "").replace(",", ".") : value.replace(/\.(?=\d{3}(?!\d))/g, ""); const reading = Number(raw);`.

2. **Desbordamiento horizontal en tarjetas de máquina y pestañas del detalle en 360–375 px**
   - **Dónde:** [machine-extras.tsx:207-209](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L207-L209), [machine-detail-overlay.tsx:247-256](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx#L247-L256), [status-badge.tsx:40](file:///C:/Users/braya/Desktop/excaval/src/components/shared/status-badge.tsx#L40), [segmented.tsx:44](file:///C:/Users/braya/Desktop/excaval/src/components/shared/segmented.tsx#L44)
   - **Qué sufre el usuario:**
     - `DocBadge` concatena nombre largo y estado (`"Póliza todo riesgo vencido hace 12 días"`, además con error de género en `"Técnico-mecánica vencido"`) dentro de `StatusBadge` con `whitespace-nowrap`, en una columna móvil de ~210–223 px: el badge rompe el ancho de la tarjeta.
     - El `Segmented` de 3 pestañas (`Estado` / `Rendimiento` / `Documentos (2)`) usa `flex-1 whitespace-nowrap` a 15 px semibold: en 360–375 px (y más con zoom al 130 %) `"Documentos (2)"` desborda la barra.
   - **Cambio exacto:** En `DocBadge`, usar texto corto y concordante (`"SOAT vencido"`, `"Técnico-mecánica vencida"`, `"Póliza vence en 5 días"`) y permitir salto de línea en `StatusBadge` (`whitespace-normal max-w-full`). En `DetailBody`, contar solo urgentes (`≤ 7 días` o vencidos, especificación §2b) y quitar `whitespace-nowrap` en `Segmented` añadiendo `min-w-0 leading-tight px-2`.

3. **Pestaña `mtab` queda pegada al cerrar la ficha y `Comparar por hora` recarga toda la página**
   - **Dónde:** [maquinas-view.tsx:82-84](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/maquinas/maquinas-view.tsx#L82-L84), [machine-extras.tsx:414](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L414), [machine-extras.tsx:455](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L455), [aviso-item.tsx:111](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/aviso-item.tsx#L111), [aviso-item.tsx:122](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/aviso-item.tsx#L122)
   - **Qué sufre el usuario:** Al entrar desde un aviso (`?maquina=EX-01&mtab=documentos`) y cerrar la ficha, `closeDetail()` borra `maquina` pero conserva `mtab=documentos`: toda máquina que el usuario abra después se abre atrapada en `Documentos`. Además, los `<a href>` planos en `CompareByHour` disparan recarga completa del navegador y borran `vista=hora`, devolviendo al usuario a `Flota` al cerrar la ficha.
   - **Cambio exacto:** En `closeDetail()` borrar también `params.delete("mtab")`. Cambiar `<a href>` por `<Link>` de `next/link` en `CompareByHour` (con `?vista=hora&maquina=${m.code}&mtab=rendimiento`) y en `AvisoItem`.

---

### IMPORTANTE

4. **Sin selector de mes en `Rendimiento` ni en `Comparar por hora`**
   - **Dónde:** [machine-extras.tsx:60-63](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L60-L63), [machine-extras.tsx:380-382](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L380-L382)
   - **Qué sufre el usuario:** Ambos componentes fijan `mes = monthKey(today())`. Al inicio de cada mes el socio solo ve *"Faltan lecturas este mes"* y no puede retroceder al mes anterior para consultar la rentabilidad por hora.
   - **Cambio exacto:** Agregar selector `< Diciembre 2026 >` con botones `48×48` (tope en el mes actual) en `PerHourBlock` y `CompareByHour` (especificación §1d y §1e).

5. **Mensaje falso de "Faltan lecturas / Sin lecturas" cuando hubo `0 h` o 1 lectura en el mes**
   - **Dónde:** [rendimiento.ts:38-43](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/rendimiento.ts#L38-L43), [rendimiento.ts:52](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/rendimiento.ts#L52), [machine-extras.tsx:101-112](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L101-L112), [machine-extras.tsx:361-370](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L361-L370), [machine-extras.tsx:403](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L403), [machine-extras.tsx:451](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L451)
   - **Qué sufre el usuario:** Si la máquina no trabajó (`worked === 0`, permitido por `HorometroForm`), `perUnit` queda `null` y la interfaz dice *"Faltan lecturas"* y la lista bajo *"Sin lecturas en diciembre"*. Además, el texto exige *"al menos dos lecturas"* aunque ya exista lectura previa del mes anterior (`before`), y `MeterLine` dice *"sin lecturas este mes"* justo después de anotar la primera lectura del mes.
   - **Cambio exacto:** Separar `worked === 0` (*"Sin avance en {mes} (0 h): la máquina no registró horas trabajadas"*) de `worked === null` (*"Anota al menos una lectura en este mes para ver cuánto deja por hora"* cuando exista lectura anterior). En `MeterLine`, si `inside.length === 1 && !before`, mostrar `"1 lectura este mes"`.

6. **Aviso de novedad afirma "Máquina parada" cuando sigue trabajando, tiene error de género y omite hora**
   - **Dónde:** [avisos.ts:164](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts#L164), [avisos.ts:170-171](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts#L170-L171)
   - **Qué sufre el usuario:** Un `Accidente` con `stopped = false` muestra **"Accidente · Máquina parada"** (dato falso). Un `Daño` con `stopped = false` muestra **"Daño reportada"**. Tampoco muestra cuándo se reportó la novedad.
   - **Cambio exacto:** Mantener `tone: grave ? "danger" : "warn"`, pero escribir `status: \`${INCIDENT_LABEL[i.kind]} · ${i.stopped ? "Máquina parada" : "Sigue trabajando"}\`` y agregar fecha/hora en `detail` (`Reportó ${i.by}, ${cuando(i.at)}`).

7. **Novedades enviadas solo con foto muestran comillas vacías `""` y `AtenderForm` solo muestra el código**
   - **Dónde:** [operario-view.tsx:107](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L107), [avisos.ts:170](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts#L170), [machine-extras.tsx:323](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L323), [atender-form.tsx:22](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/atender-form.tsx#L22)
   - **Qué sufre el usuario:** Como `NovedadBody` permite enviar sin texto cuando hay foto, al guardar se ven `"Falla: "` en `/operario`, `"" · Reportó ...` en avisos, `""` en la ficha y `Falla · EX-01: ""` en `AtenderForm` (sin el nombre de la máquina, contra `DISENO.md §2`).
   - **Cambio exacto:** Si `!description.trim()`, mostrar `"Sin comentario (ver foto)"` en `operario-view.tsx:107` y `avisos.ts:170`, ocultar el `<p>` de comillas en `machine-extras.tsx:323`, y mostrar el nombre de la máquina junto a la placa en `atender-form.tsx:22`.

8. **Falta botón `Anotar horómetro` en la pestaña `Estado` y falta tope superior para fechas pasadas**
   - **Dónde:** [machine-detail-overlay.tsx:55](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx#L55), [machine-detail-overlay.tsx:67-101](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx#L67-L101), [horometro-form.tsx:26](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/horometro-form.tsx#L26), [horometro-form.tsx:33-39](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/horometro-form.tsx#L33-L39)
   - **Qué sufre el usuario:** Para anotar horómetro desde `/maquinas`, el socio/secretaria debe cambiar a `Rendimiento` y desplazarse al final; en `Estado` no hay acceso. En `HorometroForm`, al elegir una fecha pasada entre dos lecturas, no valida contra la lectura posterior (`next`), permitiendo enviar números mayores que los días siguientes.
   - **Cambio exacto:** Añadir botón `variant="outline"` `min-h-12` **`Anotar horómetro`** (o **`Anotar kilometraje`**) en `SemaforoTab` (oculto para Contador) usando `machine.meterUnit === "km"`. En `horometro-form.tsx`, buscar la lectura posterior más cercana (`next`) y bloquear si `reading > next.reading` con `"Para esa fecha la lectura debe estar entre {prev} y {next} {unit}."`.

9. **`HorometroOperario` dispara falsas alertas de salto y omite fecha de ayer, foto del tablero y `shrink-0`**
   - **Dónde:** [operario-view.tsx:214](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L214), [operario-view.tsx:304](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L304), [operario-view.tsx:334](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L334), [horometro-form.tsx:80](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/horometro-form.tsx#L80)
   - **Qué sufre el usuario:** `delta > 24` no multiplica por los días transcurridos desde `lastReading.read_on`: si el operario reporta cada 3 días, siempre aparece la advertencia y se acostumbra a ignorarla. Tampoco puede registrar una lectura de ayer si estuvo sin señal ni subir foto opcional del tablero (tampoco en `horometro-form.tsx`). El `<input type="checkbox">` sin `shrink-0` se aplasta cuando el texto envuelve en pantallas de 360 px.
   - **Cambio exacto:** Pasar `lastDate={lastReading?.read_on}` y calcular `dias = Math.max(1, daysBetween(lastDate, date))` antes de validar el salto; añadir alternador `Hoy` / `Ayer`, `SupportPicker` opcional `"Tomar foto del tablero"` y `shrink-0` al checkbox en ambos formularios.

10. **Faltan medio de pago y validación `> 300 gal` en `Anotar tanqueo` del operario**
    - **Dónde:** [operario-view.tsx:359-405](file:///C:/Users/braya/Desktop/excaval/src/app/operario/operario-view.tsx#L359-L405)
    - **Qué sufre el usuario:** El operario no indica si pagó en efectivo, transferencia o vale de estación, dejando al socio sin saber si salió plata de caja o quedó por pagar a la estación. Tampoco pide confirmación si digita por error un cero de más (`> 300 gal`).
    - **Cambio exacto:** Añadir `ChoiceGrid` obligatorio **`¿Cómo se pagó?`** (`Efectivo` · `Transferencia` · `Vale de estación`) y casilla de confirmación `min-h-12` cuando `gallons > 300` (`"Son {gallons} galones. Confirmo que el número está bien."`).

11. **Botón `"Subir foto o PDF del documento"` fuerza la cámara y aviso de vencido se ve gris**
    - **Dónde:** [documento-form.tsx:54-56](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/documento-form.tsx#L54-L56), [documento-form.tsx:85](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/documento-form.tsx#L85), [form-kit.tsx:478-482](file:///C:/Users/braya/Desktop/excaval/src/components/features/forms/form-kit.tsx#L478-L482)
    - **Qué sufre el usuario:** El botón principal promete PDF, pero `SupportPicker` usa `accept="image/*" capture="environment"` y abre directo la cámara en Android; quien quiere adjuntar el PDF del SOAT queda desconcertado. Además, la alerta de fecha ya vencida (`documento-form.tsx:85`) se renderiza como texto gris neutro y pasa desapercibida al sol.
    - **Cambio exacto:** Etiquetar el botón principal de `SupportPicker` como **`Tomar foto del documento`** y dar borde `border-border-control` al botón secundario **`Elegir PDF o foto de la galería`**. Renderizar el aviso de fecha pasada en caja amarilla (`border-2 border-status-available-border bg-status-available-bg p-3 text-ink`).

12. **Dos tarjetas héroe negras en `Rendimiento` y falta el total del periodo cuando no hay lecturas**
    - **Dónde:** [machine-detail-overlay.tsx:121-150](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-detail-overlay.tsx#L121-L150), [machine-extras.tsx:84-113](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L84-L113)
    - **Qué sufre el usuario:** Con lecturas, la pestaña muestra dos tarjetas negras idénticas (`PerHourBlock` y `"Desde el inicio"`), compitiendo por el foco. Sin lecturas del periodo (`s.perUnit === null`), oculta el balance en pesos del mes seleccionado y solo deja el acumulado histórico abajo, mezclando periodos.
    - **Cambio exacto:** Cuando `s.perUnit === null`, mostrar arriba la tarjeta negra con `s.neta` del periodo elegido (`Facturó más de lo que gastó en {mes}`) seguida de la caja amarilla de lecturas faltantes (especificación §1d). Bajar el bloque `"Desde el inicio"` a tarjeta secundaria (`border border-divider bg-surface p-4 text-ink`).

13. **Documentos a 4–7 días salen bajo `"Vence en los próximos 3 días"` y falta `"Enviar a taller"` en avisos de novedad**
    - **Dónde:** [avisos.ts:44](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts#L44), [avisos.ts:186](file:///C:/Users/braya/Desktop/excaval/src/lib/excaval/avisos.ts#L186), [aviso-item.tsx:118-129](file:///C:/Users/braya/Desktop/excaval/src/components/features/anotar/aviso-item.tsx#L118-L129)
    - **Qué sufre el usuario:** En la campana, un documento que vence en 6 días aparece agrupado bajo el encabezado contradictorio **`Vence en los próximos 3 días`**. En el aviso de novedad de Inicio/Campana falta el botón directo **`Enviar a taller`**, obligando a dar rodeos en medio de una parada.
    - **Cambio exacto:** Cambiar `AVISO_GROUP_LABEL.pronto` a **`Vence pronto`**. En `aviso-item.tsx:120-128`, agregar botón `variant="outline"` **`Enviar a taller`** enlazando con `<Link>` a `/maquinas?mantenimiento=${aviso.incident!.machineCode}`.

---

### MENOR

14. **Botones secundarios sin borde en `Documentos` y sin acción `Subir foto` cuando falta soporte**
    - **Dónde:** [machine-extras.tsx:262](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L262), [machine-extras.tsx:280-291](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L280-L291)
    - **Qué sufre el usuario:** `¿Ya pagaste una renovación? Anotar el pago` y `Documentos anteriores ({N})` usan `variant="ghost"` sin borde ni icono de despliegue, pareciendo texto plano bajo el sol (contra `DISENO.md §4`), y el pago abre el gasto sin prellenar máquina ni categoría `SOAT / seguro`. Además, si un documento quedó `Sin foto`, no existe botón `Subir foto` para adjuntarla después.
    - **Cambio exacto:** Usar `variant="outline"` en ambos botones (con `ChevronDown`/`ChevronUp` en `Documentos anteriores`), prellenar máquina y categoría `SEGURO_SOAT` al abrir el gasto, y ofrecer botón `Subir foto` junto al badge `Sin foto`.

15. **Tercera lectura sin avance `(+ h)` y botón `Cotizar un trabajo` colado en `Comparar por hora`**
    - **Dónde:** [machine-extras.tsx:68-71](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L68-L71), [machine-extras.tsx:155-166](file:///C:/Users/braya/Desktop/excaval/src/components/features/machines/machine-extras.tsx#L155-L166), [maquinas-view.tsx:177-182](file:///C:/Users/braya/Desktop/excaval/src/app/(administrador)/maquinas/maquinas-view.tsx#L177-L182)
    - **Qué sufre el usuario:** `ultimas` recorta `.slice(0, 3)` antes de calcular `ultimas[i + 1]`, dejando la 3.ª fila siempre sin su avance `(+ X h)` aunque haya lecturas previas. En móvil, el botón `Cotizar un trabajo` queda visible al pie de `Comparar por hora` por no estar condicionado a la vista `flota`.
    - **Cambio exacto:** Guardar la lista ordenada completa `sorted`, iterar `sorted.slice(0, 3)` usando `const prev = sorted[i + 1]`, y en `maquinas-view.tsx:177` cambiar la condición a `vista === "flota" && actions.canWrite`.
