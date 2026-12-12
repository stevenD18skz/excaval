# Ronda 2 — objeciones a la síntesis (dic 2026)

> Respuestas originales. Resoluciones en [../DECISIONES.md](../DECISIONES.md): D-005, D-006, D-008, D-014, D-017 a D-020.

## Codex

1. **Objeciones**

   - **D-005.** «Quedó este mes» todavía suena a plata disponible. Usaría **«Entró menos de lo que salió»** cuando el flujo sea negativo y **«Entró más de lo que salió»** cuando sea positivo, con el importe de la diferencia y el mes visible.
   - **D-008.** Crear la siguiente cuota al pagar la anterior oculta vencimientos si hay mora. Generaría cada cuota por calendario, con una sola obligación por serie y fecha, aunque la anterior siga pendiente.
   - **D-014.** El tope mezcla autorizar un desembolso con registrar uno ya efectuado. Aplicaría la aprobación al pago previsto y permitiría registrar de inmediato la salida efectiva, con revisión posterior del dueño.

2. **Errores o contradicciones**

   - **DECISIONES.md, D-006 / PRODUCTO.md §6.5 / ROADMAP.md, fases 2, 4 y 5.** La secuencia de avisos no coincide. D-006 agrupa campana, «Para atender» y WhatsApp manual en fase 1. El roadmap reparte esas funciones entre fases 2 y 4, y ubica push/correo en fase 4 y WhatsApp automático en fase 5.
   - **DISENO.md §2 / DATOS.md §5 / DECISIONES.md, D-014.** «Deshacer» durante ocho segundos para acciones sobre plata permitiría revertir un registro que la secretaria solo puede solicitar que se anule. Falta definir si se deshace antes de confirmar el registro o se solicita una reversión auditada.
   - **PRODUCTO.md §§6.2–6.3 / ROADMAP.md, fases 0 y 2.** Crear facturas y liquidar cuentas por pagar son requisitos «Debe» sin tarea explícita. Fase 0 pide adjuntar fotos a facturas sin aclarar si se podrán editar las existentes.

3. **Lo que falta**

   - **Datos de prueba y resultados esperados para Fase 0.** Fijar un reloj de prueba en Bogotá y ejemplos fechados que cubran abono parcial, liquidación, cambio de mes y nómina. Precisar cómo tratar las facturas de ejemplo marcadas pagadas que carecen de movimiento.
   - **Criterio de aceptación de los adjuntos en la demo.** Definir qué debe sobrevivir a una recarga, qué se pierde al cerrar la pestaña y qué ve el usuario si un PDF o una foto supera el límite de almacenamiento local.

## Antigravity

1. **Objeciones**
- **D-008 (Pagos recurrentes):** Crear la siguiente cuota solo *al pagar la anterior* oculta mora acumulada si se atrasan (si no pagan junio, julio nunca aparece ni avisa) e impide prever pagos del mes siguiente. **Propuesta:** generar cuotas por fecha (cron diario con horizonte de 30 días), independientes del pago, con índice único `(org_id, recurrence_id, due_on)`.
- **D-006 (Push antes que correo):** En iOS Safari las push exigen instalar manualmente la PWA en pantalla de inicio; en usuarios de 30–50 años habrá alto abandono. **Propuesta:** verificar si el equipo usa Android o iPhone; si hay iPhone, mantener correo activo en paralelo desde esa misma fase.
- **D-016 (orden en [ROADMAP.md](../ROADMAP.md)):** Implementar Fase 2 (`Por pagar`, recurrencias, terceros, nómina) sobre `sessionStorage` para reescribirlo sobre `obligations`/`settlements` en Fase 3 duplica trabajo. **Propuesta:** mover el núcleo de Fase 3 (Auth + esquema Supabase) antes de Fase 2.

2. **Errores o contradicciones**
- **[DISENO.md](../DISENO.md) §1 vs [DECISIONES.md](../DECISIONES.md) (D-010) y §10:** §1 conserva el "formulario de gasto por pasos", pero D-010 y §10 lo reemplazan por una sola pantalla.
- **[DISENO.md](../DISENO.md) §3:** Encabezado de tabla roto y duplicado antes de la escala tipográfica.
- **[DISENO.md](../DISENO.md) §4 vs D-011:** La fila "Pendiente" usa `borde --accent-700` (`#a87c00`), ya prohibido líneas arriba en favor de `#8A6500`.
- **[DISENO.md](../DISENO.md) §6 y [ROADMAP.md](../ROADMAP.md) Fase 1 vs §5 y §9:** §5/§9 exigen mínimo **48×48px** en todo objetivo táctil, pero §6 y ROADMAP dejan el botón cerrar en **44×44px**.
- **[DECISIONES.md](../DECISIONES.md) (D-006) y [PRODUCTO.md](../PRODUCTO.md) §6.5 vs [ROADMAP.md](../ROADMAP.md):** D-006 numera avisos como "Fase 1/2/3", pero en ROADMAP caen en Fases 2, 4 y 5 (y Fase 0 pide poner la campana sin bandeja).
- **[DATOS.md](../DATOS.md) §4 vs §5 y D-014:** Faltan `approval_threshold_cop` en `organizations`, el modelo para solicitudes de anulación de secretaria y la FK/check de `reverses_id` en `settlements`.

3. **Lo que falta para empezar la Fase 0**
- **Semilla coherente con "Quedó este mes":** En [seed-data.ts](../../src/lib/excaval/seed-data.ts) todo está en julio 2026 y las facturas `PAID` no tienen `Payment`. Definir fechas relativas a hoy, crear `Payment` para cada `PAID` y revertirlo en `undoInvoicePaid`.
- **Fotos fuera de `sessionStorage`:** [ROADMAP.md](../ROADMAP.md) Fase 0 guarda fotos en [store.ts](../../src/lib/excaval/store.ts), que persiste en `sessionStorage` (~5 MB → `QuotaExceededError`). Definir almacenamiento temporal (Object URL excluido de `partialize` o IndexedDB) y versionar `persist` al cambiar tipos.
- **Nómina en Fase 0:** Aclarar si marcar pagado un operario crea un `Expense` (`SUELDO`) o solo cambia `paid` (sin gasto, "Salió" seguiría mintiendo).
