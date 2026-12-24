# EXCAVAL — Guía de diseño UI/UX

> Reglas de interfaz para un público de **30 a 50 años, con conocimientos tecnológicos básicos, que usa el celular en la obra**.
> Toda pantalla nueva o modificada se revisa contra la [lista de chequeo](#9-lista-de-chequeo-por-pantalla) del final.
> Contexto de producto: [PRODUCTO.md](./PRODUCTO.md). Decisiones y su porqué: [DECISIONES.md](./DECISIONES.md).

---

## 1. Diagnóstico del prototipo inicial (dic 2026, ya corregido)

> Historia: esto es lo que se encontró antes de la Fase 1. La identidad vigente es la de D-043.

La identidad está bien lograda, pero **está diseñada para verse bien en un portafolio, no para leerse a pleno sol con presbicia**. Lo medimos en el código:

| Hallazgo | Medición | Impacto |
|---|---|---|
| Texto diminuto | 170 usos de `text-[9–12.5px]`; el tamaño más usado de toda la app es **11px** (59 veces) | Ilegible para mayores de 40 sin gafas |
| Etiquetas en MAYÚSCULAS espaciadas | 66 usos de `uppercase` con `tracking-[.08–.16em]`, casi siempre a 10–11px | Las mayúsculas se leen ~10–15 % más lento; combinadas con letra pequeña y condensada, peor |
| Tipografía condensada en tamaños pequeños | Barlow Condensed se usa en etiquetas de 10–12px | La condensada solo es legible en tamaños grandes |
| Grises de bajo contraste | `text-4 #8a8a86` sobre blanco = **3,47:1** (no pasa AA); `text-3 #6c6c68` = 5,27:1 (pasa AA, no AAA) y es el gris de 100 textos | Información secundaria que no se ve con reflejo |
| Amarillo como texto sobre blanco | `accent-700 #a87c00` sobre blanco = **3,79:1** (18 usos) | Falla AA para texto normal |
| Códigos crípticos como información principal | 21 `<Plate>` con FAC-0182, REP, REPÁ, CMB, PTO, SUE | Hay que memorizar un código para entender una pantalla |
| Ornamento repetido | 19 tarjetas `<Blueprint>` con marcas `+`, tramas `doc-hatch`/`egreso-hatch` | Ruido visual que compite con los datos |
| Barra inferior | Etiquetas a 10,5px en mayúscula sobre negro | Las pestañas se adivinan por el icono |
| Botones pequeños | `ui/button.tsx` por defecto `h-8` (32px); cerrar `X` de sheet/dialog 28×28; chips 36–40px | Toques fallidos con dedos gruesos o guantes |
| Bordes y foco invisibles | Borde de inputs ≈ 1,7:1; foco amarillo sobre blanco 1,6:1 (WCAG 1.4.11 pide 3:1) | No se ve dónde se puede escribir ni dónde está el foco |
| Inputs a 15px | `login-form.tsx`, `clientes-view.tsx` | iOS hace zoom al tocar el campo |
| Pesos de fuente faltantes | Barlow solo carga 400; 500/600 se simulan | Negritas borrosas en Android |
| Controles falsos | Foto del recibo, lupa, buscador de escritorio: no hacen nada | Pérdida de confianza en la herramienta |

_Auditorías completas: [auditorias/](./auditorias/)._

**Lo que funciona y se conserva:** contraste amarillo sobre negro (11,4:1), bloques de estado con fondo tintado (≈ 7,4–7,9:1), la intención de guiar el registro (aunque el asistente de 3 pasos se reemplaza por una sola pantalla, D-010), toast con "Deshacer", montos con cifras tabulares, áreas táctiles de 44px en la mayoría de botones.

## 2. Principios

1. **Legible a un brazo de distancia, a pleno sol.** Si dudas entre dos tamaños, usa el grande.
2. **Una pantalla, una pregunta.** Cada pantalla responde una pregunta del dueño ("¿quién me debe?") y la responde arriba.
3. **Palabras antes que códigos, códigos antes que iconos solos.** Un icono nunca va solo: siempre con su palabra.
4. **El color refuerza, no informa solo.** Todo estado lleva color **+ icono + palabra** (≈ 8 % de los hombres tiene alguna forma de daltonismo).
5. **El siguiente paso es obvio.** Cada pantalla tiene **un** botón principal, negro, grande. En las hojas va abajo, al alcance del pulgar. El amarillo es del encabezado y de ＋ Anotar.
6. **Errores imposibles antes que mensajes de error.** Teclado numérico para montos, fechas con selector, opciones en botones en vez de texto libre.
7. **Todo se puede deshacer.** Acciones sobre plata: confirmar con el monto escrito en el botón ("Registrar pago de $ 1.200.000") y ofrecer "Deshacer" 8 segundos. "Deshacer" genera un **reverso auditado** hecho por el mismo autor, sin aprobación; pasada la ventana, la corrección es una anulación con motivo (D-018).

## 3. Tipografía

**Barlow Condensed** en títulos y cifras (la ponen sola los tokens `hero`, `title`, `figure` y `section`) y **Barlow** en todo lo demás (D-051). Nacieron de los letreros y placas de carretera.

| Rol | Token | Móvil | Escritorio | Peso | Notas |
|---|---|---|---|---|---|
| Cifra de la franja | `text-hero` | 48px | 56px | 700 | Una amarilla por pantalla |
| Título de pantalla (`<h1>`) | `text-title` | 31px | 34px | 700 | "Cobros", no "COBROS" |
| Título de grupo, de hoja y de gráfica | `text-figure` | 26px | 28px | 700 | |
| Pestañas, montos de tarjeta | `text-section` | 21px | 21px | 600 a 700 | |
| **Texto base**, título de fila, botones | `text-body` | **17px** | 16px | 400 a 600 | Mínimo para contenido |
| Inputs | `text-field` | **18px** | 16px | 400 | Nunca < 16px (zoom de iOS) |
| Texto secundario | `text-meta` | 15px | 14px | 400 a 600 | Fechas, ubicación |
| Insignia, etiqueta | `text-label` | 14px | 14px | 500 a 600 | Mínimo absoluto para información |
| Pestaña de la nav inferior | `text-nav` | 13px | | 500 a 700 | **Única** excepción |

Reglas:
- **Mayúsculas** solo en la marca "EXCAVAL" y en placas de máquina (EX-01).
- Usar los tokens, **nunca** `text-[11px]` sueltos. Ver §8.
- La placa, el teléfono y el monto no se parten entre dos renglones (`formatMoney` y `ListRow` ya lo cuidan).

## 4. Color

**Negro y amarillo, como la maquinaria** (D-051). La franja negra lleva el encabezado y la cifra; la cinta la cierra; debajo, superficies blancas con línea sobre gris de concreto.

| Token | Valor | Uso |
|---|---|---|
| `--ink` | `#141414` | Franja, menú, texto principal, borde de botones y placas |
| `--accent-500` | `#FFC20A` | La marca, la cifra de la pantalla, dónde estás, la acción principal. Sobre negro 11:1 |
| `--surface` | `#EFEFEA` | Suelo |
| `--text-2` / `--text-3` | `#3A3A38` / `#4D4D4A` | Apoyo / secundario (AAA) |
| `--text-4` | `#6B6B67` | Solo deshabilitado y placeholder, nunca información |
| `--text-on-dark` | `#D6D6D0` | Texto secundario sobre negro |
| `--border-control` | `#595955` | Borde de campos |
| Amarillo como texto sobre blanco | **prohibido** | Sobre claro, el amarillo es fondo y lleva borde negro |
| Foco | Anillo doble: negro + amarillo | Todo elemento enfocable |
| `--chart-in` / `--chart-out` / `--chart-loss` | amarillo / negro / rojo | Entró / salió / perdió |

`.on-ink` cambia los papeles de color cuando un componente va sobre negro.

**Semántica de plata (nueva, explícita):**

| Significado | Color | Icono | Palabra |
|---|---|---|---|
| Entra plata / pagado / al día | Verde `--status-working` `#1c7a4b` | ↓ flecha entrando / ✓ | "Me pagaron", "Al día" |
| Sale plata / vencido / urgente | Rojo `--status-maintenance` `#b3341f` | ↑ flecha saliendo / ⚠ | "Pagué", "Vencida" |
| Pendiente / por vencer | Amarillo fondo `--accent-100` + borde `#8A6500` + texto `--accent-ink` | 🕒 reloj | "Vence en 3 días" |

**Semántica de máquina (se conserva):** Trabajando = verde, Disponible = amarillo, En taller = rojo. Cambiar la palabra "Mantenimiento" por **"En taller"** en la etiqueta corta (más corto y más cercano a cómo hablan); "Mantenimiento" se mantiene en títulos y registros.

## 5. Espacio y toque

- **Área táctil mínima: 48 × 48 px.** Botón principal: **56px** de alto, ancho completo en móvil.
- Separación mínima entre dos objetivos táctiles: 8px.
- Márgenes laterales móvil: 16px hasta la superficie blanca y 16px dentro de ella.
- Escala de espaciado: 4 · 8 · 12 · 16 · 24 · 32 · 48.
- La barra inferior respeta `env(safe-area-inset-bottom)` en vez del `pb-[22px]` fijo.

## 6. Componentes

| Componente | Para qué | Regla |
|---|---|---|
| `PageShell` | Armazón de toda pantalla | Un solo árbol para celular y escritorio |
| `.band` + `HazardTape` | La franja negra y la cinta que la cierra | `Segmented`, `ChipFilter` y `Hero` se vuelven franja con `band` |
| `Hero` / `DebtPanel` | La cifra que responde la pantalla y su reparto | Uno por pantalla. Sus casillas pueden filtrar la lista |
| `CardGroup` + `ItemCard` | Facturas, pagos y gastos | Quién y cuánto arriba, etiquetas en medio, acciones del día a día abajo. Una sola en amarillo, si urge (D-052) |
| `MachineCard` + `TrafficLight` | Cada máquina | Foto a lo ancho, placa, semáforo, horómetro, papeles y los tres botones de estado. Franja roja si hay un papel vencido |
| `ExcavalIcon` / `MachineGlyph` | Iconos propios y siluetas de máquina | Para lo que es del negocio. Siempre con su palabra. Lucide solo para acciones comunes |
| `ActionTile` | Elegir entre pocas opciones | Icono grande y palabra. Anotar y accesos de Buscar; los resultados siguen en filas |
| `DetailColumns` + `FactTiles` | Las fichas | Dos columnas en escritorio, una en celular. Un dato, un icono, una casilla |
| `DueTimeline` | La vida de una cuenta | Sobre negro, bajo la cifra. Atraso en rojo |
| `PapersStrip` / `PapersGrid` | Papeles de una máquina | Icono, barra y estado en palabras |
| `FilePreview` | Un recibo o documento guardado | Se ve ahí mismo; tocarlo lo abre completo |
| `.cards` / `.board` | Repartir el ancho | Agregan columnas solas; nada queda con media pantalla vacía |
| `Chip` / `DueChip` | Un dato corto / cuándo vence | Icono + palabra. `DueChip`: rojo vencido, ámbar esta semana, neutro después |
| `ChipFilter` | Filtrar una lista o elegir periodo | Hasta 5 pasan al otro renglón; con más, la fila se desliza. No repite lo que ya filtran las casillas de `Hero` |
| `charts/DayChart` | El mes día a día | Entró y salió acumulados. Se desliza para ver cada día |
| `charts/MonthColumns` | Mes a mes | Tocar un mes muestra sus cifras |
| `charts/RankBars` | De mayor a menor | Un solo color; cifra siempre escrita |
| `charts/DivergingBars` | Gana o pierde | Derecha gana, izquierda pierde, con signo |
| `ListGroup` + `ListRow` | Las demás listas | La fila completa se toca. Máximo una acción a la vista |
| `CollapsibleGroup` | Lo que no urge | 5 filas y "Ver N más" |
| `FormOverlay` + `FormHeader` + `FormBody` | Toda hoja o ventana | `ground` si adentro hay listas. Nunca dos encimadas |
| `ActionBar` / `SubmitBar` | Acciones de una hoja | Fijas abajo. El botón lleva el monto escrito |
| `DetailFigure` + `FactList` | Detalle | Una cifra; `FactList` solo para la ficha técnica. Los vacíos no se muestran |
| `Segmented` | Vistas de una pantalla | Máximo 3 opciones |
| `Plate` | **Solo** placas de máquina | Los números de factura van como texto secundario |
| `StatusBadge` | Estado | Color + icono + palabra |

## 7. Lenguaje (copy)

Acordado en D-012.

| En vez de | Usar |
|---|---|
| Cuentas (pestaña) | **Cobros** |
| Salidas (pestaña) | **Pagos** |
| Por cobrar / Cartera | **Te deben** |
| Cuentas por pagar / Obligaciones | **Debes** |
| Ingresos / Egresos | **Entró** / **Salió** |
| Ganancia neta · Libre | **"Este mes entró más de lo que salió"** + diferencia (D-005) |
| Abono | **Abono** (sí se usa en Colombia) |
| Marcar cobrada | **Ya pagó todo** |
| Registrar transacción / salida | **Anotar gasto** / **Anotar pago** |
| REP / REPÁ / CMB / PTO / SUE | Repuestos / Reparación / Combustible (ACPM) / Otros gastos / Sueldos, siempre con icono ("gastos de punto" se eliminó, D-013) |
| Ver papel | **Ver factura** / **Ver recibo** |
| Sin soporte | **Sin foto** (del recibo) |
| Rendimiento | **Cuánto deja** |
| FAC-0182 como título | Nombre del cliente como título; número de factura como dato secundario |
| "Vencida 12 días" | **"Venció hace 12 días"** |
| "Vence 28 jul" | **"Vence el viernes 28 jul (en 3 días)"** |
| Mantenimiento (etiqueta corta) | **En taller** |

Reglas: tú; frases ≤ 12 palabras; verbos de acción en botones ("Anotar gasto", nunca "Aceptar"); números siempre con separador de miles (`$ 1.200.000`); fechas en español con día de la semana cuando sea ≤ 7 días.

## 8. Implementación

1. Tokens tipográficos en `globals.css` (`@theme`): `text-hero`, `text-title`, `text-figure`, `text-section`, `text-body`, `text-field`, `text-meta`, `text-label`, `text-nav`, con su `line-height`. Los tamaños móvil/escritorio salen de variables `--fs-*` que cambian a partir de 1024px. (Se llaman `field` y `meta`, no `input` y `secondary`, porque esos nombres ya los usa shadcn para colores; D-023.)
2. Reemplazar los `text-[Npx]` por tokens, empezando por componentes compartidos (`shared/`, `layout/`) — eso arregla la mayor parte de las pantallas de una vez.
3. Ajustar los grises en `:root` (§4). Es un cambio de 4 variables que mejora toda la app.
4. Regla de lint en `eslint.config.mjs` (`no-restricted-syntax`): falla con `text-[Npx]` < 13px, `text-xs` o `text-text-4` en `src/app` y `src/components/{features,layout,shared}`. `placeholder:text-text-4` sí se permite.

## 9. Lista de chequeo por pantalla

- [ ] ¿Responde una pregunta del dueño, y la respuesta está en la parte de arriba?
- [ ] ¿Ningún texto informativo < 14px? ¿Texto base ≥ 17px en móvil?
- [ ] ¿Todo texto pasa 4,5:1 (AA), y el secundario 7:1?
- [ ] ¿Todo objetivo táctil ≥ 48px?
- [ ] ¿Un solo botón principal, con verbo de acción?
- [ ] ¿Estados con color + icono + palabra?
- [ ] ¿Cero códigos internos como información principal?
- [ ] ¿Montos completos con `$` y separador de miles?
- [ ] ¿Estado vacío con explicación y botón de acción? ¿Estado de carga? ¿Estado de error con qué hacer?
- [ ] ¿Se probó a 375px de ancho y con zoom del sistema al 130 %?
- [ ] ¿Usa todo el ancho a 1366, 1920 y 2540px? (D-052)
- [ ] ¿Conserva los datos y acciones que ya tenía? Si se quita algo, se pregunta antes (D-052)
- [ ] Lighthouse (accesibilidad) en 100 y axe-core sin hallazgos, también con hojas abiertas y errores a la vista (D-048)
- [ ] ¿Un solo `h1` visible, también mientras carga? ¿Título propio en la pestaña ("Cobros · EXCAVAL")? (D-055)
- [ ] Si es pública: ¿descripción, dirección canónica, imagen para compartir y entrada en el mapa del sitio? Si es privada: ¿está en `RUTAS_PROTEGIDAS`?
- [ ] Con solo el teclado: se abre, se cierra con Escape y el foco vuelve a donde estaba

## 10. Pantallas clave

### Inicio: lo que el dueño ve en 3 segundos (D-005, D-009, D-051)
Responde, en este orden: **¿cuánto me deben y cuánto debo? → ¿qué atiendo hoy? → ¿cómo va el mes? → ¿dónde están las máquinas y cuánto dejan? → ¿en qué se fue la plata?**

1. Franja negra: "Te deben" y "Debes", cada uno con su barra y lo vencido.
2. Accesos a Resultados, Clientes y Cotizar (solo celular: no están en la barra de abajo).
3. Pendientes de hoy: pocos, y el resto en "Ver todos los avisos".
4. Cómo va el mes: resultado y gráfica día a día.
5. Dónde están las máquinas, qué dejó cada una y cuáles tienen alerta.
6. A dónde se fue la plata y mes a mes.
7. Últimos movimientos.

### Resultados (D-050, D-053)
**Empresa:** entró menos salió, comparado con el mes anterior a la misma fecha; las dos cuentas (la plata que se movió y el trabajo del mes); día a día; mes a mes; en qué se fue; quién pagó. **Máquinas:** cuánto dejó cada una, en total y por hora, y cuáles trabajaron sin facturar; tocar una abre su ficha. **Detalle:** lo que falta revisar, descargas y cierre.

### Anotar gasto (D-010, D-053)
Una pantalla: monto → **[Tomar foto] [Galería o PDF]** → categoría (botones grandes) → máquina (opcional) → nota (opcional) → **[Guardar gasto de $ 1.200.000]**. Meta: ≤ 4 toques + el monto, < 60 s.

### Tarjeta de factura o de pago (D-050, D-052, D-053)
Arriba, **quién** y **cuánto falta**; debajo, el concepto. Si hay abonos, barra con "Abonó $ X de $ Y". Etiquetas: cuándo vence, placa, número de factura o "Cada mes". Abajo, las acciones completas: "Cobrar", "Ya pagó todo", "Abonaron", "Ver factura". La que urge va en amarillo; las demás, en gris con icono. El teléfono y lo que debe en total van a la vista. Tocar la tarjeta abre la ficha.
