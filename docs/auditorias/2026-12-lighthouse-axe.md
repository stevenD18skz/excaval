# Auditoría con Lighthouse, axe-core y teclado (23 de diciembre de 2026)

Mismo método que la auditoría de PsySim del 21 de noviembre de 2026, sobre la compilación de producción en local (`pnpm build` + `pnpm start`). Se usaron las cuentas de prueba, y todo envío quedó bloqueado: no se guardó nada en la base.

**Qué se evaluó:** el rediseño "letrero de obra" (D-043 a D-048), aún sin confirmar en git sobre `079ea23`.

## Resultado

| Medición | Antes | Después |
|---|---|---|
| Lighthouse 13.9.1, accesibilidad | 98 de 100 estados en 100; dos en 98 | **104 de 104 en 100** |
| Lighthouse, buenas prácticas | 100 de 100 en 100 | **104 de 104 en 100** |
| axe-core 4.14.1 (WCAG 2.0, 2.1 y 2.2 A/AA, y buenas prácticas) | 38 estados con hallazgos, 3 reglas | **0 hallazgos** |
| Solo teclado, 13 comprobaciones por ancho | 4 fallas en cada ancho | **13 de 13 en celular y en escritorio** |
| Contraste de texto (se exige 4,5:1) | sin fallas | **mínimo 6,12:1** en 3.237 textos |
| Recorrido de clics | 68 de 68 | **68 de 68** |

Un "estado" es una pantalla, ficha o formulario abierto, también con sus errores a la vista. Son 52 estados distintos, a 390 px y a 1366 px, con socio, secretaria, contador, operario y sin sesión. "Antes" son 100 porque la prueba de "Me pagaron" no llegó a abrirse en la primera pasada; se corrigió la prueba.

## Hallazgos corregidos

| Hallazgo | Regla | Corrección |
|---|---|---|
| Al cerrar una ficha o Buscar, el foco del teclado se perdía | WCAG 2.4.3 | Vuelve a la fila o al botón que la abrió (`forms/return-focus.ts`) |
| Sin internet, "Entrar" mostraba la pantalla de error general | Nielsen 9 | "Sin conexión. Revisa la señal y vuelve a intentar.", y se conserva el correo |
| La página 404 era la de Next, en inglés | axe `landmark-one-main` | Página propia con dos salidas (`app/not-found.tsx`) |
| El botón de la cuenta muestra "SD" y se llamaba "Tu cuenta" | WCAG 2.5.3 | "SD, tu cuenta" |
| La cifra del letrero quedaba fuera del contenido principal | axe `region` | El letrero va dentro de `main` |
| No había cómo saltar el menú con teclado | WCAG 2.4.1 | "Saltar al contenido" en el primer Tab |
| El campo de buscar cliente o proveedor medía 21 a 23 px de alto | WCAG 2.5.8 | 56 px |

## Velocidad

**Chrome real, celular de 390 px, sin limitar** (mediana de 3 cargas):

| Pantalla | LCP | CLS |
|---|---|---|
| Portada | 44 ms | 0 |
| Entrar | 24 ms | 0 |
| Inicio | 524 ms | 0 |
| Cobros, Pagos, Máquinas, Clientes, Resumen | 464 a 488 ms | 0 |
| Operario | 352 ms | 0 |

**Lighthouse, celular lento simulado** (CPU 4 veces más lenta, 4G lento, primera visita, una carga por pantalla):

| Pantalla | Rendimiento | Accesibilidad | Buenas prácticas | SEO | LCP |
|---|---|---|---|---|---|
| Portada | 99 | 100 | 100 | 100 | 2,3 s |
| Entrar | 100 | 100 | 100 | 60 | 0,8 s |
| Inicio | 83 | 100 | 100 | 60 | 4,5 s |
| Cobros | 85 | 100 | 100 | 60 | 3,9 s |
| Pagos | 88 | 100 | 100 | 60 | 3,8 s |
| Máquinas | 86 | 100 | 100 | 60 | 3,9 s |
| Resumen | 86 | 100 | 100 | 60 | 3,9 s |
| Operario | 91 | 100 | 100 | 60 | 3,5 s |

- El SEO de 60 es a propósito: esas pantallas son privadas y piden no aparecer en Google.
- El LCP simulado del panel supera los 2,5 s recomendados. La cifra principal espera la sesión y la lectura de los datos; mientras tanto se ve el encabezado con "Cargando…". Bajarlo exige cambiar cómo se leen los datos.

## Límites

- **Lector de pantalla:** no se probó. NVDA no está instalado en este equipo.
- **Extensión axe DevTools:** no se usó; se corrió su motor, axe-core.
- **Contraste:** axe dejó 22 textos sin decidir porque algo los tapa. Usan los mismos dos colores de texto (`ink` y `text-2`) que pasan en el resto.
- **Teclado:** "antes" se midió con la mayoría de las correcciones ya puestas; las 4 fallas son las del foco al cerrar.
- **Velocidad:** se midió en local. Falta en Vercel y con usuarios reales.
- Las herramientas automáticas no reemplazan una prueba con los dueños en obra.

## Evidencia

Los informes HTML de Lighthouse y los resultados de axe, antes y después (14,5 MB, con capturas), están solo en el equipo donde se hizo la auditoría, en `docs/auditorias/2026-12-lighthouse-axe/`. No se suben a git: pesan y el repositorio es público.

## Pruebas permanentes

axe-core, las reglas de UX medibles, el recorrido con teclado y el inicio de sesión quedaron en `e2e/` y se corren con `pnpm test:e2e` (D-049). Lighthouse, el rendimiento y el recorrido de clics se miden aparte, a mano.
