# EXCAVAL — Guía de diseño UI/UX

> Reglas de interfaz para un público de **30 a 50 años, con conocimientos tecnológicos básicos, que usa el celular en la obra**.
> Toda pantalla nueva o modificada se revisa contra la [lista de chequeo](#9-lista-de-chequeo-por-pantalla) del final.
> Contexto de producto: [PRODUCTO.md](./PRODUCTO.md). Decisiones y su porqué: [DECISIONES.md](./DECISIONES.md).

---

## 1. Diagnóstico del prototipo actual (dic 2026)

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
5. **El siguiente paso es obvio.** Cada pantalla tiene **un** botón principal, amarillo, grande, abajo al alcance del pulgar.
6. **Errores imposibles antes que mensajes de error.** Teclado numérico para montos, fechas con selector, opciones en botones en vez de texto libre.
7. **Todo se puede deshacer.** Acciones sobre plata: confirmar con el monto escrito en el botón ("Registrar pago de $ 1.200.000") y ofrecer "Deshacer" 8 segundos. "Deshacer" genera un **reverso auditado** hecho por el mismo autor, sin aprobación; pasada la ventana, la corrección es una anulación con motivo (D-018).

## 3. Tipografía

Valores decididos en D-003 ([DECISIONES.md](./DECISIONES.md)).

| Rol | Token | Familia | Móvil | Escritorio | Peso | Notas |
|---|---|---|---|---|---|---|
| Cifra héroe (balance del mes, D-005) | `text-hero` | Barlow Condensed | 40px | 48px | 700 | Cifras tabulares |
| Título de pantalla (`<h1>`) | `text-title` | Barlow Condensed | 28px | 32px | 700 | Sentence case: "Me deben", no "ME DEBEN" |
| Cifra en tarjeta / fila | `text-figure` | Barlow Condensed | 24px | 26px | 700 | Cifras tabulares |
| Título de sección / tarjeta | `text-section` | Barlow | 18px | 20px | 600 | Nombre del cliente, máquina o gasto |
| **Texto base** | `text-body` | Barlow | **17px** | 16px | 400–500 | Mínimo para contenido |
| Inputs | `text-field` | Barlow | **18px** | 16px | 500 | Nunca < 16px (zoom de iOS) |
| Botones | — | Barlow | 17px | 16px | 600 | Sentence case |
| Texto secundario | `text-meta` | Barlow | 15px | 14px | 400–500 | Fechas, ubicación, notas |
| Etiqueta / badge / chip | `text-label` | Barlow | 14px | 14px | 600 | Mínimo absoluto para información |
| Pestaña de la nav inferior | `text-nav` | Barlow | 13px | — | 600 | **Única** excepción, por espacio (5 ítems a 375px) |
| Prohibido | — | — | < 13px | < 13px | — | — |

Reglas:
- **Barlow Condensed solo ≥ 20px** (cifras y títulos). Todo lo demás en Barlow normal.
- Cargar Barlow 400/500/600/700 y Barlow Condensed 600/700 en `src/app/layout.tsx`.
- **Mayúsculas** solo en la marca "EXCAVAL" y en placas de máquina (EX-01). Nada más en mayúscula sostenida.
- **`line-height`** ≥ 1.45 en texto corrido, 1.1–1.2 en cifras y títulos.
- Usar la escala con tokens (`text-body`, `text-label`…), **nunca** `text-[11px]` sueltos. Ver §8.

## 4. Color

Se conserva la paleta; se cambian los grises y se fijan reglas de uso.

| Token | Hoy | Nuevo | Contraste | Uso |
|---|---|---|---|---|
| `--text` | `#141414` | `#141414` | 18,1:1 | Texto principal |
| `--text-2` | `#3a3a38` | `#3a3a38` | 11,4:1 | Texto de apoyo importante |
| `--text-3` | `#6c6c68` | **`#4D4D4A`** | 8,5:1 (AAA) | Texto secundario (fechas, notas) |
| `--text-4` | `#8a8a86` | **solo deshabilitado/placeholder** | 3,47:1 | Nunca para información |
| `--text-on-dark` | `#a3a39e` | **`#D6D6D0`** | 12,6:1 | Texto secundario sobre negro |
| `--nav-inactive` | `#8f8f8a` | **`#D6D6D0`** | 12,6:1 | Pestañas inactivas (la activa: amarillo + fondo `ink-soft`) |
| `--border-control` (nuevo) | `rgba(20,20,20,.24)` ≈ 1,7:1 | **`#595955`** | 7:1 | Borde de inputs, chips y botones secundarios |
| `--status-available-border` | `#a87c00` | **`#8A6500`** | 5:1 | Borde/punto "Disponible" sobre blanco |
| Amarillo como texto sobre blanco | `accent-700 #a87c00` (3,8:1) | **prohibido** → `--text` o `accent-800 #6E5100` (7,4:1) | — | El amarillo es **fondo**, no texto, sobre claro |
| Foco | `outline` amarillo (1,6:1 sobre blanco) | **anillo doble**: 2px `#141414` + 2px `#FFC20A` por fuera | 18:1 | Todo elemento enfocable |

Los `--divider` (hairlines) se conservan para separar **contenido**; nunca para delimitar algo tocable.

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
- Márgenes laterales móvil: 16px (hoy 14px).
- Escala de espaciado: 4 · 8 · 12 · 16 · 24 · 32 · 48.
- La barra inferior respeta `env(safe-area-inset-bottom)` en vez del `pb-[22px]` fijo.

## 6. Componentes: qué cambia

| Componente | Cambio |
|---|---|
| `SectionLabel` | 11px MAYÚS tracking .14em → **14px sentence case, peso 600, `--text-2`**; la línea hairline se conserva |
| `StatCard` | Etiqueta 10px → 14px; sub 11px → 15px; agregar icono + flecha de tendencia con palabra ("subió 12 % vs junio") |
| `StatusBadge` | 11px → 14px, siempre con icono |
| `Plate` | Solo para **placas de máquina** (EX-01, VQ-02). Los códigos de factura/categoría dejan de ser placa: se muestran como texto secundario pequeño o no se muestran |
| `Blueprint` (marcas `+`) | Solo en la tarjeta héroe del Inicio. Se retira de listas y tarjetas de datos |
| Tramas (`doc-hatch`, `egreso-hatch`) | Se retiran de datos. Placeholder de foto: icono de cámara + "Sin foto" |
| `BottomNav` | Nueva estructura (D-009): Inicio · Cobros · **＋ Anotar** (centro, amarillo, 56px) · Pagos · Máquinas. Etiquetas 13px sentence case; inactivo `#D6D6D0`; padding con safe-area |
| `MobileHeader` | `<h1>`; lupa sin función → campana de avisos con contador; "Cerrar sesión" → menú de perfil |
| `ui/button.tsx` | Alto por defecto 48px (móvil), principal 56px; sin `uppercase` |
| `ui/sheet`, `ui/dialog` | Botón cerrar 48×48 |
| `Segmented` | 12,5px MAYÚS → 15px sentence case |
| Inputs | Alto 56px, texto 18px, etiqueta visible **arriba** (no solo placeholder), ayuda/errores 15px |
| `Money` | Se conserva. Formato largo por defecto; el corto (`$ 38,4 M`) solo en gráficos y ejes |

## 7. Lenguaje (copy)

Acordado en D-012.

| En vez de | Usar |
|---|---|
| Cuentas (pestaña) | **Cobros** |
| Salidas (pestaña) | **Pagos** |
| Por cobrar / Cartera | **Me deben** |
| Cuentas por pagar / Obligaciones | **Debo pagar** / "Tengo que pagar" |
| Ingresos / Egresos | **Entró** / **Salió** |
| Ganancia neta · Libre | **"Este mes entró más de lo que salió"** + diferencia (D-005) |
| Abono | **Abono** (sí se usa en Colombia) |
| Marcar cobrada | **Ya pagó todo** |
| Registrar transacción / salida | **Anotar gasto** / **Anotar pago** |
| REP / REPÁ / CMB / PTO / SUE | Repuestos / Reparación / Combustible (ACPM) / Otros gastos / Sueldos, siempre con icono ("gastos de punto" se eliminó, D-013) |
| Ver papel | **Ver factura** / **Ver recibo** |
| Semáforo de flota · 8 ACTIVOS | **Máquinas · 8 equipos** |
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

## 10. Pantallas clave

### Inicio: lo que el dueño ve en 3 segundos (D-005, D-009)
Responde, en este orden: **¿qué tengo que atender ya? → ¿cómo va el mes? → ¿dónde están mis máquinas?**

```
┌──────────────────────────────────────┐
│ EXCAVAL            Diciembre ▾   🔔3 │  header negro + cinta
├──────────────────────────────────────┤
│ PARA ATENDER                         │
│ ┌────────────────┐┌────────────────┐ │
│ │ Debo pagar     ││ Me deben       │ │  2 tarjetas tocables
│ │ $ 6.850.000    ││ $ 39.080.000   │ │
│ │ 3 esta semana  ││ 2 vencidas     │ │
│ └────────────────┘└────────────────┘ │
│ ⚠ Venció hace 12 días                │  3 vencimientos más urgentes,
│   Constructora Andina · $ 18.400.000 │  mezclando cobros y pagos,
│   [Cobrar por WhatsApp]              │  cada uno con su acción
│ 🕒 Vence el viernes (en 2 días)      │
│   Quincena operarios · $ 5.550.000   │
│   [Pagar]                            │
├──────────────────────────────────────┤
│ DICIEMBRE: ENTRÓ MÁS DE LO QUE SALIÓ │  tarjeta héroe negra
│ + $ 14.290.000                       │  (única con marcas +)
│ Entró $ 82,3 M   ·   Salió $ 68,0 M  │  (abreviado solo en el boceto)
├──────────────────────────────────────┤
│ Máquinas                             │
│ [4 Trabajando][2 Disponible][2 Taller]│
├──────────────────────────────────────┤
│ Máquinas con alerta (pierden plata,  │  debajo del pliegue
│ mantenimiento largo)                 │
│ Ver resumen y gráficas del mes →     │
└──────────────────────────────────────┘
        Inicio  Cobros  [＋]  Pagos  Máquinas
```

### Anotar gasto (D-010)
Una pantalla: **[📷 Tomar foto del recibo]** → monto → categoría (botones grandes) → máquina (opcional) → nota (opcional) → **[Guardar gasto de $ 1.200.000]**. Meta: ≤ 4 toques + el monto, < 60 s.

### Tarjeta de "Me deben"
Título: **nombre del cliente**. Cifra grande: **lo que falta**, no el total. Debajo: "de $ 28.400.000 · abonó $ 10.000.000". Estado con color + icono + palabra. Acciones de 48px: **Abonaron** · **Ya pagó todo** · **WhatsApp**.
