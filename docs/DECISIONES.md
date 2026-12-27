# EXCAVAL — Registro de decisiones

> Cada decisión que cambia el producto, el diseño o los datos queda aquí: qué se decidió, qué propuso cada agente y por qué.
> Agentes: **Claude** (coordinación y producto), **Codex** (arquitectura y datos), **Antigravity** (UX/UI).
> Estado: ✅ decidida · 🔄 en revisión · ❓ requiere respuesta del cliente.
> Informes completos (dic 2026): [auditorias/](./auditorias/). Ronda 1: auditorías independientes. Ronda 2: cada agente objetó la síntesis; las decisiones revisadas llevan **(rev. ronda 2)**.

---

### D-001 · Identidad visual: se conserva, se hace legible (reemplazada por D-043)
**Decidido por el cliente.** Amarillo `#FFC20A` + negro + esquinas rectas + Barlow. Los tres agentes coinciden en que la identidad funciona y en que el problema es de legibilidad, no de marca.
**Consecuencia:** se retiran las marcas `+` (`Blueprint`) del panel interno, salvo la tarjeta héroe del Inicio. También se retiran las tramas de datos. La cinta de peligro queda solo en el header y en el login.

### D-002 · Usuarios y roles: dueño, secretaria y contador ✅
**Decidido por el cliente:** dueños + secretaria/contador. Operarios fuera de esta etapa.
Codex señaló que el README dice "un único tipo de usuario: Gerencia", lo que contradice esto. **El README se actualiza.** Una sola interfaz; las acciones aparecen según el rol (ver [DATOS.md §5](./DATOS.md#5-permisos-rls)).

### D-003 · Escala tipográfica ✅
| | Claude | Antigravity | **Decisión** |
|---|---|---|---|
| Texto base móvil | 17px | 16px | **17px**. 16px es el mínimo para inputs (evita el zoom de iOS); para lectura, el público pide más |
| Inputs | 18px | 16px | **18px** |
| Etiquetas / metadatos | 14px | 14px | **14px** |
| Nav inferior / badges | 14px | 13px | **13px solo en la nav inferior** (5 ítems a 375px no caben a 14px); badges a 14px |
| Cifra héroe | 44px | 36px | **40px** |
| Título de pantalla | 30px | 26px | **28px** |
| Condensada | ≥ 20px | ≥ 24px | **≥ 20px** (cifras de tarjeta a 24px la necesitan) |

Barlow se carga en 400/500/600/700 (hoy solo 400; el resto es negrita simulada, borrosa en Android, hallazgo de Antigravity).

### D-004 · Modelo de datos: obligación + movimiento, no "transacción con estado" ✅
**Propuesta de Codex, aceptada.** La tabla única `transactions PAID|PENDING` del README no representa abonos, pagos parciales ni correcciones. Se separa lo que se debe (`obligations`, en ambos sentidos) de la plata que se movió (`settlements`). Saldo, estado y mora se calculan. Ver [DATOS.md](./DATOS.md).

### D-005 · La cifra principal del Inicio ✅
**El problema (lo detectaron Antigravity y Codex por separado):** "Ganancia neta · Libre" = facturado − gastado. Le dice al dueño que tiene $ 53 M libres cuando $ 39 M siguen en la calle. **Es el error más peligroso de la app**: lo induce a gastar plata que no tiene.

| Propuesta | Problema |
|---|---|
| Antigravity: "Plata libre en caja" = cobrado − pagado | Codex: sin saldo inicial y sin conciliar con el banco, eso **no** es la caja; llamarlo así es otra mentira |
| Codex: mostrar facturado, cobrado, pagado y flujo neto | Son cuatro cifras; demasiado para los "3 segundos" |

**Decisión (Claude, rev. ronda 2):**
- Cifra héroe: el **balance del mes**, que es lo que entró menos lo que salió (base caja, solo movimientos reales).
- La etiqueta dice lo que pasó, no lo que hay. Codex objetó que "Quedó este mes" todavía suena a plata disponible. Por eso la etiqueta es **"Diciembre: entró más de lo que salió"** con `+ $ 14.290.000` en verde, o **"Diciembre: salió más de lo que entró"** con `− $ …` en rojo. Debajo, dos cifras: **Entró** / **Salió**.
- Lo facturado se ve en "Me deben", no en la cifra héroe.
- Si la empresa configura un **saldo inicial** (Debería), aparece una cuarta línea "Plata en caja (aprox.)" con una nota de cómo se calcula.

### D-006 · Avisos: canales por fase ✅
| | Codex | Antigravity | **Decisión** |
|---|---|---|---|
| Primer canal | Bandeja en la app + correo | Campana + WhatsApp para cobrar | **Etapa A (ROADMAP Fase 3):** campana y "Para atender" en el Inicio, y el botón **"Cobrar por WhatsApp"** con `wa.me` y el mensaje prellenado (gratis, sin API) |
| Alertas con la app cerrada | Correo | Push, con cuidado en iPhone | **Etapa B (ROADMAP Fase 4):** notificaciones push (PWA). Todos usan Android (D-019); el correo diario solo llegará si después usan iPhone |
| WhatsApp automático | Podría | Recomendado | **Etapa C (ROADMAP Fase 5):** WhatsApp Business API. Tiene costo por mensaje y requiere verificación de Meta, así que va después de validar que los avisos sirven |

**Por qué push antes que correo como canal principal:** este público abre WhatsApp y las notificaciones del celular, rara vez el correo.

### D-007 · Saldo inicial de caja ✅
Codex: "cuánta plata hay" no se puede saber sin saldo inicial. Se agrega `opening_cash_cop` opcional a la empresa (Debería). Sin él, la app no afirma cuánta plata hay en el banco.

### D-008 · Pagos recurrentes: "Debe", generados por calendario ✅ (rev. ronda 2)
Codex lo clasificó como "Podría". **Claude lo sube a "Debe"**: las cuotas de crédito o leasing, el SOAT, los seguros y la quincena son exactamente lo que "se les olvida pagar".
La primera versión decía "al pagarla, se crea la siguiente". **Codex y Antigravity objetaron lo mismo por separado:** si no pagan junio, julio nunca aparece y la mora queda oculta.
**Decisión:** al anotar algo por pagar, se elige "Se repite cada mes / cada año". Cada cuota se genera **por fecha**, con un horizonte de 45 días, sin depender de que la anterior esté pagada. Hay una sola cuota por serie y fecha, con la llave única `(org_id, recurrence_id, due_on)`.

### D-009 · Navegación ✅ (la barra del celular cambió en D-056)
**Propuesta de Antigravity, aceptada con ajuste de nombres (Claude).**

| Hoy | Nuevo (móvil) |
|---|---|
| Inicio · Cuentas · Salidas · Máquinas · Clientes | **Inicio · Cobros · [＋ Anotar] · Pagos · Máquinas** |

- **Cobros:** Por cobrar · Cobradas · Clientes.
- **Pagos:** Por pagar · Gastos · Nómina.
- **＋ Anotar** (botón central amarillo, 56px): Anotar gasto · Algo por pagar · Me pagaron (abono/cobro) · Nueva factura · Cotizar.
- **Máquinas:** incluye Cotizar y rentabilidad.
- Escritorio: barra lateral con Inicio, Cobros, Pagos, Máquinas, Clientes, Cotizar y el botón "＋ Anotar" arriba.
- La lupa sin función del header se reemplaza por la campana de avisos. "Cerrar sesión" pasa a un menú de perfil, para que no se toque por accidente.

### D-010 · Flujo "Anotar gasto": una pantalla, foto primero ✅
Antigravity: el asistente actual de 3 pasos son 8–9 toques, y el paso 2 tiene 3 campos aunque dice "un dato por pantalla".
**Decisión:** una sola pantalla, en este orden:
1. Botón grande **Tomar foto del recibo**: cámara real, `capture="environment"`.
2. Monto (teclado numérico, 18px+).
3. Categoría en botones grandes con icono y palabra.
4. Máquina con nombre ("Excavadora CAT 320D · EX-01"), opcional.
5. Nota, opcional si hay foto.

Sin foto se puede guardar, pero queda marcado **"Sin soporte"**, y aparece en "Para atender" hasta que se suba.

### D-011 · Grises y bordes ✅
| Token | Hoy | Claude | Antigravity | **Decisión** |
|---|---|---|---|---|
| Texto secundario | `#6c6c68` (5,3:1) | `#575753` (7,3:1) | `#4D4D4A` (8,5:1) | **`#4D4D4A`** |
| Inactivo sobre negro | `#8f8f8a` (5,7:1) | `#b8b8b2` (9,2:1) | `#D6D6D0` (12,6:1) | **`#D6D6D0`**. El activo se distingue por el amarillo y el fondo |
| Borde de controles | `rgba(20,20,20,.24)` (1,7:1) | — | `#595955` (7:1) | **`#595955`**. WCAG 1.4.11 exige 3:1 |
| Foco | amarillo sobre blanco (1,6:1) | — | anillo doble negro + amarillo | **Anillo doble** |
| Borde "Disponible" sobre blanco | `#ffc20a` (1,6:1) | — | `#8A6500` (5:1) | **`#8A6500`** |

### D-012 · Lenguaje ✅ (con una pregunta abierta)
Acordado: Cobros / Pagos / Me deben / Debo pagar / Entró / Salió / "entró más (o salió más) de lo que…" / En taller / nombres en vez de códigos (REP, PTO, FAC-0182).
Antigravity propuso "ACPM" en lugar de "Combustible". **Decisión:** el botón dice **"Combustible (ACPM)"**, porque "ACPM" solo no lo reconoce la secretaria nueva.

### D-013 · "Gastos de punto": se elimina ✅ (respuesta del cliente, dic 2026)
Antigravity propuso renombrarlo y se dejó abierto hasta preguntar. **Respuesta:** serían gastos de una sucursal o "punto" físico, y **la empresa no tiene**. Se quita la categoría. Lo que estaba ahí (papelería, alimentación de cuadrilla, dotación) pasa a **"Otros gastos"** (`OTRO`). Ya aplicado en el prototipo.

### D-014 · Aprobación de pagos por el dueño ✅ (rev. con el cliente, dic 2026)
Codex propone que el dueño apruebe los desembolsos que anota la secretaria. **Claude:** en una empresa pequeña, aprobarlo todo genera fricción y se abandona. **Decisión:** está desactivado por defecto. Se activa por un tope configurable (ej. pagos > $ 2.000.000), y las anulaciones siempre requieren al dueño.
**Ajuste (Codex, ronda 2):** el tope aplica a los **pagos previstos** (algo por pagar que la secretaria va a desembolsar). Un pago **ya hecho** se anota de inmediato, porque la plata ya salió, y queda marcado "Por revisar" para el dueño. Nunca se bloquea el registro de algo que ya pasó.
**Decisión del cliente:** aprobación **para todos los montos**, es decir, tope = $ 0. Esto reemplaza "desactivado por defecto" y la sube a **Debe**. Queda así:
- Todo pago previsto que anota la **secretaria** necesita la aprobación de **uno de los tres socios** antes de marcarse como pagado.
- Todo pago ya hecho que anota la secretaria entra de inmediato con la marca **"Por revisar"**, hasta que un socio lo revise.
- Lo que anota un **socio** no necesita aprobación de otro socio. Es una suposición de Claude, pendiente de confirmar con el cliente: si quieren aprobación cruzada entre socios, es un cambio de configuración, no de diseño.
- El tope sigue siendo configurable (`approval_threshold_cop`) por si más adelante quieren subirlo.

### D-015 · Métrica principal de éxito ✅
Codex: "medir por aperturas" está mal, porque la alerta debe servir aunque el dueño casi no entre. **Aceptado.** La métrica principal pasa a ser **cero obligaciones vencidas sin gestión** y **el tiempo desde el aviso hasta la acción**.

### D-016 · Primero arreglar lo que miente, después embellecer ✅
Orden acordado por los tres. Primero las cifras falsas, los controles falsos y los clientes "Al día" que deben. Después la legibilidad (tokens y componentes compartidos). Ver D-017 para lo que sigue.

### D-017 · Datos reales antes que flujos nuevos ✅ (ronda 2)
**Objeción de Antigravity:** construir "Por pagar", recurrencias, terceros y nómina sobre `sessionStorage` y los tipos viejos, y reescribirlos después sobre `obligations`/`settlements`, duplica el trabajo.
**Decisión (Claude):** se acepta. El nuevo orden es: Fase 0 (lo que miente) → Fase 1 (legibilidad) → **Fase 2 (Supabase + modelo nuevo)** → Fase 3 (navegación y flujos nuevos, ya sobre datos reales). Las fases 0 y 1 son casi solo de presentación y se pueden mostrar al cliente mientras se construye la Fase 2. Las **fotos reales** pasan de la Fase 0 a la Fase 2: guardarlas en `sessionStorage` lo revienta (≈ 5 MB, `QuotaExceededError`).

### D-018 · "Deshacer" sobre plata = reverso auditado ✅ (ronda 2)
Codex: el "Deshacer" de 8 s contradice que la secretaria no pueda anular.
**Decisión:** "Deshacer" dentro de la ventana de 8 s crea un **reverso automático hecho por el mismo autor**, sin aprobación, y queda en el historial. Pasada la ventana, corregir es una anulación con motivo: la secretaria la solicita y el dueño la aprueba.

### D-019 · Android o iPhone ✅ (respuesta del cliente, dic 2026)
Antigravity: en iPhone las notificaciones push exigen instalar la app desde Safari en la pantalla de inicio, y muchos usuarios no lo harán.
**Respuesta:** **todos usan Android.** Las notificaciones push (PWA) son el canal de la Etapa B. El resumen por correo queda solo como mensual para el contador.
**iPhone:** podría llegar después. Queda anotado como **mejora futura** (ROADMAP Fase 5: correo diario o instrucciones de instalación en iOS) y no se trabaja más por ahora.

### D-020 · Criterios para empezar la Fase 0 ✅ (ronda 2)
Pedidos por Codex y Antigravity:
- **Reloj de prueba:** una función `today()` en `America/Bogota` que en desarrollo se puede fijar. Nada usa `"26 jul"` en el código.
- **Semilla coherente:** cada factura `PAID` tiene su `Payment`. Los ejemplos cubren un abono parcial, una factura liquidada, un cambio de mes y una quincena.
- **"Ya pagó todo"** crea un `Payment` por el saldo, y "Deshacer" lo elimina.
- **Nómina:** pagar a un operario crea un `Expense` `SUELDO`. Sin esto, "Salió" seguiría mintiendo.
- **`persist` versionado** (`version` + `migrate`) cada vez que cambien los tipos, para no romper la demo de quien ya la abrió.

### D-021 · Tres socios ✅ (respuesta del cliente, dic 2026)
Hoy hay **3 socios**. Los tres entran con rol `owner` (dueño): ven todo, aprueban pagos (D-014), anulan y cierran el mes. Además entran la secretaria (`secretary`) y el contador (`accountant`). Son 5 usuarios iniciales. Cualquiera de los tres socios puede aprobar; no hace falta que aprueben todos.

### D-022 · Pagos recurrentes de ejemplo ✅ (provisional)
El cliente no tiene la lista todavía. Mientras tanto, la Fase 3 usa estos **ejemplos** para diseñar y probar, y se confirman en la carga inicial con la secretaria:

| Ejemplo | Cada cuánto | Por máquina |
|---|---|---|
| Parqueadero de cada máquina | Mensual | Sí, uno por máquina |
| Nómina de operarios | Quincenal | No (por operario) |
| Cuota de crédito o leasing de una máquina | Mensual | Sí |
| SOAT de volquetas | Anual | Sí |
| Revisión técnico-mecánica de volquetas | Anual | Sí |
| Póliza todo riesgo de la maquinaria | Anual | Sí |
| Arriendo del patio de máquinas | Mensual | No |
| Servicios públicos e internet del patio u oficina | Mensual | No |
| Planes de celular de los operarios | Mensual | No |

**Consecuencia en el modelo:** la regla de repetición necesita **quincenal**, además de mensual y anual (ver [DATOS.md](./DATOS.md)).

### D-023 · Detalles de la Fase 1 (legibilidad) ✅ (dic 2026)
- **Nombres de tokens:** `text-meta` (secundario) y `text-field` (inputs), porque `text-secondary` y `text-input` chocan con colores de shadcn. Escritorio usa los tamaños de la columna "Escritorio" de DISENO §3 mediante variables `--fs-*`.
- **Etiquetas de estado:** siempre icono + palabra. Se quitó el borde lateral de color de las tarjetas de factura, de la ficha del cliente y de la fila activa de clientes: repetía el estado solo con color.
- **Categorías:** un icono por categoría (`CategoryIcon`) en vez de las placas REP, CMB, PTO y SUE. `Plate` queda solo para placas de máquina.
- **Máquinas:** la etiqueta corta "Mantenimiento" pasa a **"En taller"**, con icono de llave.
- **Títulos:** Inicio, Cuentas, Salidas, Máquinas, Clientes y Cotizar (antes "Libro de cuentas", "Control de salidas", "Semáforo de flota", "Clientes y archivo CRM", "Simulador de presupuesto"). El cambio de pestañas a Cobros/Pagos sigue en la Fase 3 (D-009).
- **Toast con "Deshacer":** dura 8 s, porque 4,2 s no alcanzan para leerlo y tocarlo.
- **Error encontrado y corregido:** la hoja (celular) y el diálogo (escritorio) se abrían los dos y uno se escondía con CSS. En el celular, el fondo borroso del diálogo oculto tapaba la hoja, y los dos modales peleaban por el foco (Codex: TalkBack podía perder los botones de cobro). Ahora `useIsDesktop()` monta solo uno, y mientras carga no se abre ninguno. El fondo es oscuro, sin desenfoque.
- **Revisión de Codex (Fase 1):** también corrigió que `tailwind-merge` borraba los tamaños nuevos (`cn("text-label", "text-ink")` dejaba solo el color), que botones e inputs perdían el anillo de foco por `outline-none`, que había IDs duplicados en formularios montados dos veces (ahora `useId`) y que al anotar un gasto se mostraban solo placas de máquina (ahora nombre + placa).
- **Portada pública:** se le aplicó la escala de letra y los toques mínimos, pero conserva las marcas `+` y sus códigos de servicio, porque es material de marca y no un panel de datos.

### D-024 · Esquema de la Fase 2 ✅ (dic 2026)
Lo que se construyó a partir de [DATOS.md](./DATOS.md), y en qué se apartó del diseño:
- **Tablas:** `organizations`, `memberships`, `parties` (clientes, proveedores y operarios en una sola tabla, con `kind`), `machines` + `machine_status_log`, `obligations`, `settlements`, `void_requests`, `attachments`, `maintenance_records`, `quotes`, `monthly_closures` y `audit_events`. El saldo sale de la vista `obligation_balances` (`security_invoker`): no se guarda.
- **Sin tablas de recurrencias ni recordatorios** todavía. Llegan cuando haya pantalla que las use (Fases 3–4, D-008, D-022). Crear tablas vacías ahora obligaría a migrarlas otra vez.
- **Nómina:** cada pago de quincena es una obligación `SUELDO` con `payroll_period` (`[1, 16)` o `[16, 1 del mes siguiente)`). Un índice único impide pagar dos veces la misma quincena a la misma persona.
- **Categorías nuevas** (parqueadero, cuota de crédito, SOAT/seguro, arriendo, servicios, impuestos) ya existen en la base. Hasta la Fase 3 la pantalla las muestra como "Otros". `GASOLINA` pasa a llamarse `COMBUSTIBLE`, porque también cubre el ACPM.
- **Factura:** el número del papel (`FAC-0182`) es `reference` y se muestra; el identificador interno es un uuid y nunca se muestra.

### D-025 · Cómo se lee y se escribe ✅ (dic 2026)
- **Leer:** el layout del panel lee todo con la sesión del usuario (RLS) y lo pasa a las pantallas por contexto, en los mismos tipos de la Fase 1. Hoy son pocas filas. Con varios miles de movimientos habrá que paginar o leer por pantalla.
- **Escribir:** nadie escribe directo en las tablas. `authenticated` solo tiene `SELECT`. Toda escritura pasa por funciones `SECURITY DEFINER` en `public` que revisan el rol (`private.require_role`), validan, bloquean la fila, escriben y auditan en una transacción. El asesor de seguridad de Supabase avisa (WARN) que `authenticated` puede ejecutar esas funciones: **es intencional**, son la API, y cada una revisa el rol por dentro. A `anon` se le quitó el permiso.
- **Reintentos sin duplicar:** el navegador genera un `request_id` por intento. Si la red falla y se toca "Reintentar", la base devuelve el mismo movimiento en vez de crear otro.
- **Mensajes:** los errores de las funciones están escritos para el usuario ("El valor es mayor que lo que falta ($ 18.400.000).") y se muestran tal cual. Cualquier otro error se muestra como "No se pudo guardar. Revisa la señal y vuelve a intentar.".
- Zustand y `sessionStorage` se retiraron: los filtros y paneles ya vivían en la URL. Sin aviso de demostración ni "Reiniciar simulación".

### D-026 · Permisos por rol en la práctica ✅ (dic 2026)
- **Socio (`owner`):** todo, incluso anular, aprobar anulaciones, revisar pagos y cerrar o reabrir un mes.
- **Secretaria (`secretary`):** anota cobros, abonos, gastos, nómina, estados de máquina, taller y fotos. Puede **deshacer lo suyo durante 2 minutos** (el "Deshacer" del aviso). Después, para anular, debe pedirlo (`request_void`) y lo aprueba un socio. Lo que paga queda "por revisar" (D-014, umbral 0); la bandeja de revisión llega en la Fase 3.
- **Contador (`accountant`):** solo consulta. Si toca un botón de anotar, se le explica que su usuario solo consulta. Ocultar esos botones queda para la Fase 3.
- **Mes cerrado:** nadie anota ni anula con fecha de un mes cerrado. Solo se puede cerrar un mes que ya terminó.
- **Fotos:** buckets privados `maquinas` y `soportes`, con carpeta por empresa y 10 MB máximo. Socio y secretaria suben; todos ven. Las fotos se muestran con URLs firmadas de 1 hora.
- **Usuarios:** no hay registro abierto. Se crean en Supabase y se les da rol con `private.add_member` (ver README). **Pendiente del dueño del proyecto Supabase:** desactivar "Allow new users to sign up" en Auth.

### D-027 · Entorno de desarrollo ✅ (dic 2026)
- El proyecto Supabase `EXCAVAL` se reactivó y es **de pruebas**: tiene los datos de ejemplo (`supabase/seed.sql`) y tres usuarios de prueba (socio, secretaria y contador). Sus contraseñas están solo en `.env.local`, que no se sube al repositorio.
- **Antes de usarlo con datos reales:** crear un proyecto aparte para producción (recomendado), o borrar los datos de ejemplo y los usuarios de prueba. Después, hacer la carga inicial con la secretaria (D-007).
- `supabase/tests/permisos_por_rol.sql` prueba cada rol dentro de una transacción que se deshace al final.

### D-028 · Revisión de cierre de la Fase 2 ✅ (dic 2026)
Codex no estuvo disponible; la revisión técnica la hizo Claude. Se corrigió:
- **Redirección abierta en el login:** `?next=/\\sitio` pasaba el filtro (los navegadores leen `\` como `/`). Ahora solo se aceptan rutas que empiezan con `/` seguido de algo que no sea `/` ni `\`.
- **Datos inválidos:** si la base rechaza un dato por sus reglas (nombre vacío, vence antes de emitirse), el aviso dice "Revisa los datos…" en vez de "Revisa la señal…", que hacía pensar en un problema de conexión.
- **Aviso de "Deshacer":** cada acción usa un solo aviso que cambia en el mismo lugar (Guardando… → resultado con Deshacer → Deshaciendo… → Listo). Antes el aviso viejo podía quedarse en pantalla.
Queda anotado, sin cambio: si un socio anula una factura que ya tenía abonos, esos abonos dejan de contar en "Entró". Lo correcto será pedir primero reversar los abonos; se revisa cuando exista la pantalla de anulaciones.

### D-029 · Navegación de la Fase 3 ✅ (dic 2026)
Diseño de Antigravity ([auditoría](./auditorias/2026-12-antigravity-fase3.md)), construido así:
- **Celular:** Inicio · Cobros · **＋ Anotar** · Pagos · Máquinas. Clientes es una pestaña de Cobros y Cotizar está dentro de Máquinas. La pestaña de abajo sigue marcada cuando se entra a esas pantallas.
- **Escritorio:** barra lateral con "＋ Anotar" arriba, luego Inicio, Cobros, Pagos y Máquinas, y aparte Clientes y Cotizar.
- **Rutas:** `/cobros` y `/pagos`. `/cuentas` y `/salidas` redirigen, así los enlaces viejos siguen sirviendo.
- **Arriba:** la campana muestra el número de avisos y abre la lista completa. El cuadro con las iniciales abre el perfil, donde está "Cerrar sesión" (a 2 toques, para que no se toque por accidente). El socio ve ahí los usuarios de la empresa.
- **Contador:** no ve "＋ Anotar", la campana ni ningún botón de anotar, pagar o cambiar estado; ve los mismos datos. En su Inicio el balance del mes va primero. Así se cierra lo que D-026 dejó pendiente.

### D-030 · Algo por pagar y pagos que se repiten ✅ (dic 2026)
- **Tabla `recurrences`:** guarda la regla (quién, qué, cuánto, cada cuánto y desde qué fecha). Cada cuota es una cuenta por pagar normal, con la llave única `(org_id, recurrence_id, due_on)` (D-008).
- **Horizonte de 45 días:** las cuotas se crean por fecha, sin depender de que la anterior esté pagada. Mientras no exista el trabajo diario (Fase 4), el panel las genera cada vez que se abre (`ensure_installments`, idempotente). La Fase 4 llamará la misma función a las 6 a.m.
- **"Cada quincena":** dos fechas al mes separadas 15 días (por ejemplo, el 5 y el 20). "Cada mes" usa el mismo día del mes; en los meses cortos queda el último día.
- **Concepto automático:** si el concepto se deja vacío, se arma con la categoría y la placa ("Parqueadero · EX-01").
- **"No repetir más" (solo el socio):** detiene la serie. Las cuotas ya creadas siguen ahí.
- **Gasto con fecha:** "Anotar gasto" acepta otro día ("Hoy · Cambiar"), nunca uno futuro ni de un mes cerrado.
- **Salidas en base caja:** cada pago cuenta en la fecha en que salió la plata, aunque sea un abono a una cuenta vieja.

### D-031 · Aprobaciones en la práctica ✅ (dic 2026)
- **Lo que anota la secretaria** (una vez o una serie) queda **"Por aprobar"**. Ella no puede pagarlo hasta que un socio lo apruebe. Aprobar una cuota aprueba toda la serie.
- **Si lo paga un socio, pagarlo es aprobarlo** (D-014: no hace falta un segundo socio).
- **Rechazar exige un motivo:** la cuenta queda anulada, marcada como rechazada y con el motivo. Si es una serie, la serie se detiene. La secretaria ve "No aprobado · motivo" durante 30 días y puede "Corregir y volver a enviar" con el formulario ya lleno.
- **Pagos que hizo la secretaria:** quedan **"Por revisar"**. El socio los ve en la bandeja de aprobaciones (desde el Inicio, la campana o Pagos) y los marca revisados, o los anula con motivo.

### D-032 · Soportes (fotos y PDF) ✅ (dic 2026)
- **Subida:** la foto se reduce en el celular (≤ 1600 px) y se sube al bucket privado `soportes` en cuanto se elige, antes de tocar "Guardar". También se aceptan PDF de hasta 10 MB.
- **Dónde queda:** cada archivo cuelga de su cuenta o de su pago (`attachments`). Al subirlo, la cuenta deja de estar "Sin soporte".
- **"Sin soporte":** los gastos del último mes sin foto salen en "Para atender" y en la campana, con "Subir foto" directo a la cámara (D-010). Los sueldos no cuentan.
- **"Ver soporte":** abre un enlace temporal de 10 minutos. Lo puede ver cualquiera de la empresa, incluido el contador.
- **Taller:** la factura del taller ya no es un interruptor falso: se toma la foto y queda colgada del gasto de reparación.

### D-033 · Diferencias con la especificación de Antigravity ✅ (dic 2026)
- ~~"Ya pagó todo" sin diálogo de confirmación~~. Revertido en D-034: ahora confirma mostrando el monto.
- **"Cobrar por WhatsApp" no registra el envío en el historial.** Abre WhatsApp con el mensaje escrito y nada más. Medir el tiempo de aviso a acción (D-015) queda para la Fase 4.
- **"Pagar quincena":** paga a todos los que faltan, después de mostrar sus nombres y pedir confirmación. No tiene casillas por operario ni foto del comprobante. Para pagar a uno solo, cada operario tiene su botón "Pagar".
- **Facturas cobradas por periodo:** el filtro usa la fecha del último pago.
- **Factura nueva:** se deshace con el "Deshacer" del aviso, igual que un gasto.

### D-034 · Revisión de UX de Antigravity sobre la Fase 3 construida ✅ (dic 2026)
[Revisión completa](./auditorias/2026-12-antigravity-fase3-revision.md): 5 bloqueantes, 7 importantes y 3 menores. Se aplicó:
- **Botones con montos:** ahora pasan a dos líneas en vez de salirse de la pantalla. Los pares de botones (Aprobar/Rechazar…) se apilan en el celular, con la acción principal arriba.
- **Opciones con icono** (categorías): el icono va arriba y la palabra abajo. "Transferencia / Efectivo / Otro" van en una columna en el celular.
- **Confirmación con el monto:** "Ya pagó todo" y "Pagar" un sueldo muestran cuánto y piden confirmar antes de anotar. Un toque sin querer en la obra registraba millones. Reemplaza la decisión anterior de D-033.
- **"Subir foto"** ya no abre directo la cámara: Android ofrece cámara, galería o archivos, así se pueden subir capturas de transferencias y PDF. El foco del teclado se ve en esos botones.
- **Formularios:** mientras se guarda, el botón muestra "Guardando…" y no deja enviar dos veces. Si falta un dato, la pantalla baja hasta el primer error.
- **Aprobar a la vista:** "Por aprobar" muestra cuándo vence y su soporte. "Por revisar" avisa "Sin soporte" si no hay foto.
- **"No aprobados" de la secretaria:** salen en Pagos y con una franja roja en su Inicio.
- **"＋ Nuevo cliente"** directo en Cobros → Clientes. El buscador de personas ya no corta la lista en 8.
- **Textos y tamaños:**
  - Perfil sin jerga ("Supabase", "README") y "Cerrar sesión" grande.
  - La marca, las iniciales y los montos de la bandeja ya no usan la letra condensada por debajo de 20px.
  - El campo de motivo tiene el foco del sistema.
- **Estados vacíos** en Máquinas y Clientes cuando un filtro no deja nada. Una alerta de plata del Inicio abre la máquina en "Rendimiento". El contador ya no ve "Cotizar" en escritorio.
- **"Ver soporte":** si el celular bloquea abrir otra pestaña, la foto se abre en la misma. Si hay varios soportes, hay un botón para cada uno.
- **"Pagó una parte"** en el detalle de factura abre el flujo completo de "Me pagaron" (fecha, medio y comprobante). WhatsApp avisa "Abriendo WhatsApp con…".

No se aplicó: **registrar en el historial cada "Cobrar por WhatsApp"** (D-015), que queda para la Fase 4 junto con la medición de avisos.

### D-035 · Avisos con la app cerrada: cómo funcionan ✅ (dic 2026)
Diseño de Antigravity ([auditoría](./auditorias/2026-12-antigravity-fase4.md)).

**El trabajo diario.** Corre en Supabase con pg_cron todos los días a las 11:00 UTC, que son las 6:00 a.m. en Colombia (allá no se cambia la hora). Para cada empresa:
1. Genera las cuotas de lo que se repite (D-030).
2. Arma **una sola notificación por persona** con todo lo pendiente.
3. Llama la Edge Function `enviar-avisos`, que la envía por Web Push.

No depende de Vercel ni de que alguien abra la app.

**Quién recibe qué:**
- **Socios:** lo vencido, lo que vence hoy y lo que hay por aprobar o revisar.
- **Secretaria:** lo no aprobado, lo que vence hoy y lo que vence en 3 días.
- **Contador:** nada.

**Responsable de los avisos de vencimiento:** la secretaria, porque las cuentas no tienen un campo de "responsable" (objeción 2 de agy). Si no hay secretaria activa, los avisos de 3 días les llegan a los socios. Si a una persona le coinciden 2 o más cosas, recibe un resumen: "EXCAVAL · 2 para atender hoy".

**"No aprobado" llega al instante:** cuando un socio rechaza un pago, la secretaria recibe el aviso en ese momento y no al día siguiente (objeción 1).

**Llaves y secretos.** Las llaves VAPID las genera la Edge Function dentro de Supabase y quedan en **Vault**. El secreto que comparten el trabajo diario y la función también está en Vault. Ninguno pasa por el repositorio, las variables de Vercel ni el navegador. La llave pública se pide con una función (`push_public_key`).

**El permiso** se pide solo al tocar "Activar avisos en este celular", nunca al entrar. Está en una tarjeta del Inicio (que se oculta 14 días con "Ahora no") y en el perfil. En Android, primero se invita a instalar la app (manifiesto + service worker); nunca se muestran las dos tarjetas a la vez. Al activar llega un aviso de prueba.

**Celulares que ya no existen:** si un celular desinstala la app o quita el permiso, su suscripción se borra sola (respuesta 404/410).

### D-036 · Resumen del mes, exportar y cierre ✅ (dic 2026)
**`/resumen`** está en la barra lateral, en el perfil y en el Inicio. Para el contador es la quinta pestaña del celular y el botón principal de su Inicio (objeción 4). Muestra, en orden:
1. El mes y su estado.
2. Las descargas.
3. Los pendientes del mes.
4. El balance de caja.
5. Lo facturado, lo cobrado y la cartera.
6. Las salidas por categoría.
7. La nómina por quincena.
8. Los movimientos.
9. El cierre.

Se imprime o se guarda en PDF desde el celular, con una cabecera propia y sin los menús.

**Excel:** es un CSV con BOM UTF-8, separador `;` y saltos `\r\n`, para que Excel en español lo abra con las tildes bien.
- Tiene 15 columnas, en el orden de agy.
- Los valores van con signo (las salidas en negativo), así que `=SUMA()` da el balance.
- Los textos que empiezan por `= + - @` llevan `'` delante, para que Excel no los tome como fórmulas.

**ZIP de soportes:** las fotos y PDF del mes, separados en `entradas/` y `salidas/`, con nombres legibles. Todo se lee con la sesión de quien descarga (RLS).

**Cierre de mes (solo socios).** Antes de cerrar se ven las advertencias. **No se puede cerrar con pagos de la secretaria sin revisar** (objeción 3; la base también lo impide). Un mes cerrado bloquea fechas de ese mes en los formularios. Reabrir exige un motivo.

### D-037 · Buscador y registro de cobros por WhatsApp ✅ (dic 2026)
**Buscador** (la lupa en el celular; en escritorio, el campo de arriba o `Ctrl+K`). Busca facturas, clientes, máquinas, cuentas por pagar y proveedores, sin importar tildes ni mayúsculas. Muestra hasta 4 resultados por grupo, guarda las 3 búsquedas recientes en el celular y ofrece atajos útiles.

**"Cobrar por WhatsApp"** queda registrado (D-015): "Le escribiste hoy", "Carlos le escribió hace 2 días" y, si está vencida, "Aún no se le ha escrito". El registro mide que se **abrió** WhatsApp, no que se envió el mensaje (objeción 5). Por eso el historial dice "abrió WhatsApp" y el botón pasa a "Escribir otra vez por WhatsApp". Dos toques seguidos en el mismo minuto cuentan una sola vez.

### D-038 · Operarios: acceso propio y aislado ✅ (dic 2026)
Nuevo rol **operario** (`operator`). Entra a `/operario`, una pantalla única sin menú: su máquina, tres botones grandes (**Anotar horómetro**, **Anotar tanqueo**, **Reportar novedad**) y sus últimos reportes. Si intenta abrir el panel, vuelve a `/operario`; un socio que abra `/operario` vuelve al panel.

**No ve plata.** La base solo le deja leer su máquina asignada (`memberships.machine_id`), su propia membresía y los soportes que él subió. Cuentas, pagos, clientes, nómina, cotizaciones, saldos y auditoría quedan fuera: las políticas de la oficina ahora usan `private.office_org_ids()` (socio, secretaria y contador). Cada función de escritura revisa que la máquina sea la suya (`assert_machine_access`).

**Tanqueo:** crea una cuenta por pagar de COMBUSTIBLE **por aprobar** ("Tanqueo 45 gal · EX-01"), con la foto del recibo. No cuenta en el balance hasta que un socio la apruebe y se pague. El operario ve si quedó "Por revisar", "Revisado" o "No aprobado".

**Novedad:** falla, daño o accidente, con foto, descripción y "¿La máquina puede seguir trabajando?". Un accidente o una máquina parada manda **push inmediato a los socios** ("Novedad urgente · EX-01") y queda arriba en "Para atender". La oficina la marca atendida con una nota, o manda la máquina al taller.

Pruebas: `operario.mjs` (20 casos) y la sección Fase 5 de `supabase/tests/permisos_por_rol.sql`.

### D-039 · Horómetro y rentabilidad por hora ✅ (dic 2026)
Tabla `meter_readings`: una lectura por máquina y día (anotarla otra vez el mismo día la corrige). La lectura **no puede bajar** respecto a un día anterior ni superar una posterior. El formulario muestra el avance ("+ 8 h desde la última lectura") y pide confirmar si son más de 24 h por día (1.000 km en volquetas).

**Lo que deja por hora** = (facturado − gastos de la máquina en el periodo) ÷ horas trabajadas. Las horas trabajadas son la última lectura del periodo menos la última antes de empezar. Con menos de dos lecturas se dice "Faltan lecturas" en vez de inventar. **No incluye el sueldo del operario** (se dice en pantalla), porque la nómina no está repartida por máquina.

Dónde se ve: pestaña **Rendimiento** de la máquina (este mes o últimos 3 meses), línea "Horómetro 14.720 h · 120 h este mes" en las tarjetas, y **Máquinas → Comparar por hora**, con maquinaria (por hora) y volquetas (por km) en bloques separados (objeción 4 de agy: no se comparan horas con km).

### D-040 · Documentos de máquina con vencimiento ✅ (dic 2026)
Tabla `machine_documents`: SOAT, técnico-mecánica, póliza u otro, con fecha de vencimiento y foto o PDF opcional. **Renovar** guarda el nuevo y deja el anterior en "Documentos anteriores" (no se borra). En pantalla no hay botón para borrar documentos; la base solo se lo permitiría a un socio.

Avisos: vencido, hoy y a 7 días van a "Para atender" y al push diario de todos; de 8 a 30 días solo en la campana ("Documentos que vencen en 30 días") y en el push de la secretaria (o de los socios si no hay secretaria), para no tapar cobros urgentes. Las tarjetas muestran "SOAT vence en 5 días". Pagar la renovación se anota aparte como gasto, con un botón directo desde la pestaña Documentos (objeción 3).

### D-041 · WhatsApp Business API: queda pendiente del cliente ⏳ (dic 2026)
No se construyó. Los avisos internos ya llegan por push (D-035). Para mandarlos también por WhatsApp hace falta que el cliente tenga:
1. Un número de celular **dedicado** (no puede seguir usándose en WhatsApp normal).
2. Una cuenta de **Meta Business verificada** a nombre de la empresa (NIT, cámara de comercio).
3. Una tarjeta para el cobro por conversación de Meta.
4. Tres **plantillas aprobadas** por Meta: resumen diario, novedad urgente, pago por aprobar.

Alcance cuando se haga: solo avisos internos a socios y secretaria. **No** se escribirá automáticamente a clientes; el cobro por WhatsApp sigue siendo manual (D-015, D-037).


### D-042 · Revisión de UX de agy sobre la Fase 5 ✅ (dic 2026)
agy revisó lo construido (`docs/auditorias/2026-12-antigravity-fase5-revision.md`). Se corrigió:
- **Horómetro con punto decimal:** "14820.5" (teclado de Android) ya no se lee como 148.205. Solo se toma el punto como separador de miles si va seguido de tres dígitos.
- Insignias de documentos cortas y sin género ("SOAT venció", "Póliza vence en 5 días"), que pueden partirse en dos líneas. Las pestañas del detalle se parten en dos líneas en vez de desbordarse a 360 px, y el número de "Documentos (N)" cuenta solo lo urgente (vencido o a 7 días).
- Al cerrar la ficha de una máquina se olvida la pestaña. "Comparar por hora" navega sin recargar y vuelve a la misma vista.
- El aviso de novedad dice la verdad ("Accidente · Sigue trabajando"), muestra cuándo se reportó y trae **Enviar a taller**. Una novedad enviada solo con foto dice "Sin comentario (ver foto)".
- El grupo de avisos "Vence en los próximos 3 días" pasa a "Vence pronto" (los documentos avisan a 7 días).
- Rendimiento sin lecturas suficientes muestra el balance del periodo en pesos. Se distingue "0 h" de "faltan lecturas". "Desde el inicio" pasa a tarjeta secundaria. La tercera lectura muestra su avance.
- Horómetro: botón también en la pestaña Estado. Al elegir una fecha pasada, se valida contra la lectura siguiente. El salto grande se mide por días transcurridos. El operario puede anotar la lectura de **ayer** si no tuvo señal.
- Tanqueo de más de 300 galones pide confirmar. El documento con fecha vencida se advierte en caja amarilla.

**Queda para después (no se hizo):** selector de mes en Rendimiento y en Comparar por hora (hoy: este mes o últimos 3 meses), medio de pago del tanqueo (el socio lo define al pagar), foto del tablero del horómetro, subir la foto de un documento después de guardado y llenar automáticamente la máquina en el pago de la renovación.


### D-043 · Identidad nueva: el letrero de obra ✅ (dic 2026)
**Autorizado por el cliente** ("si quieres o prefieres cambiar la identidad, hazlo"). Reemplaza a D-001 y las fuentes de D-003. Se conservan el amarillo `#FFC20A` y el negro; cambia cómo se usan.

- **El letrero** (`layout/sign.tsx`) es la firma: encabezado amarillo con marco negro y **una** cifra, la que responde la pregunta de esa pantalla ("Te deben $ 42.080.000", "Trabajando hoy 3 de 8"). Uno por pantalla. Porqué: es lo primero que se ve y se lee a pleno sol (negro sobre amarillo, 11,4:1).
- **Overpass** en vez de Barlow. Porqué: es la letra de las señales de carretera, hecha para leerse de lejos. Está alojada en `src/app/fonts` (licencia OFL) para corregirle dos defectos: el "·" no tiene ancho y las mayúsculas quedaban altas en los botones.
- **Suelo gris claro y listas blancas sin borde.** Porqué: agrupar por superficie se entiende más rápido que una caja por dato (ley de región común), y quita líneas.
- **Esquinas de 10 px** en vez de rectas. Porqué: lo que se toca se distingue de lo que solo se lee.
- **Amarillo solo en el encabezado y en ＋ Anotar; negro para la acción principal; rojo solo para lo vencido o perdido.** Porqué: si todo resalta, nada resalta (Von Restorff).
- Se retiran la cinta de peligro, las marcas `+`, las tarjetas con doble borde y el semáforo dibujado.

### D-044 · Filas que abren el detalle, con una sola acción a la vista ✅ (dic 2026)
Antes cada tarjeta traía 3 o 4 botones. Ahora **la fila completa se toca y abre el detalle**, y ahí están todas las acciones, abajo, al alcance del pulgar. En la lista solo queda **una** acción, y solo en lo vencido ("Cobrar por WhatsApp", "Ya pagué"). Porqué: menos opciones a la vez (Hick), blancos más grandes (Fitts).

- El botón negro es uno: el del primer cobro vencido. Los demás van con borde.
- **Nunca dos hojas encimadas.** Si desde la ficha de una máquina, un cliente o una factura se abre un formulario, la ficha se aparta y vuelve ya actualizada al cerrarlo (`shared/detail-overlay.tsx`).
- **Poner una máquina a trabajar** pide solo cliente y obra. Antes volvía a preguntar el estado que se acababa de tocar.
- **El letrero responde la pestaña.** En Pagos muestra lo que se debe, los gastos del mes o lo que falta de la quincena, según dónde se esté. Antes decía "Debes $ 3.300.000" encima de "Faltan $ 11.000.000".
- **Las fallas reportadas salen en Inicio** en una fila propia, y de primeras en la ficha de la máquina. Antes quedaban tapadas por los cobros vencidos.
- **Aprobar siempre se confirma** con el monto, y avisa si no hay foto: no se puede deshacer. Al resolver algo desde Avisos o Aprobaciones se vuelve a esa lista.
- **Dejar una máquina "Disponible" se confirma**, porque borra la obra actual. Tocar "Trabajando" en una que ya trabaja sirve para cambiarla de cliente u obra.
- **El número rojo de la campana cuenta solo lo urgente.** Los gastos sin foto y los papeles a 30 días siguen en la lista, sin sumar.
- Clientes y Cotizar tienen flecha para volver en el celular, porque no están en la barra de abajo.
- Se retira el enlace `/maquinas?mantenimiento=`: ya nada lo usa, el formulario del taller se abre encima de cualquier pantalla.
- "Atrás" de Android cierra la hoja, no la pantalla. Al faltar un dato, el foco va al campo con el error.
- Lo que no urge se muestra de a 5 filas, con "Ver N más".

### D-045 · Una sola versión de cada pantalla ✅ (dic 2026)
Celular y escritorio usan el mismo árbol (`layout/page-shell.tsx`); solo cambia la distribución. Antes cada vista estaba escrita dos veces y se podían contradecir. Clientes deja de tener panel fijo en escritorio: la ficha se abre igual que en el celular (esto último lo reemplaza D-052).

### D-046 · Palabras ✅ (dic 2026)
- "Te deben" y "Debes" en los letreros. **"Sin foto"** en vez de "Sin soporte" en toda la app. "Cuánto deja" en vez de "Rendimiento". "Papeles" en vez de "Documentos" en la ficha de la máquina.
- El balance del mes aclara siempre: "no es el saldo del banco".
- Si el gasto o el pago se guarda pero la foto falla, se dice eso y hay un botón para volver a subirla. Antes decía "No se pudo guardar" y se corría el riesgo de anotarlo dos veces.

### D-047 · Portada pública ✅ (dic 2026)
Qué máquinas hay, cómo se trabaja y cómo escribir. Se retiró lo que no se puede sostener con datos reales: la galería (una misma foto repetida como cuatro obras distintas), la etiqueta "Disponible ahora" (salía de datos de ejemplo) y misión, visión y valores (texto provisional). Vuelven cuando el cliente entregue fotos y textos.

**Pendiente del cliente:** confirmar que son ciertos "Operarios certificados" y "respuesta el mismo día", que ya estaban en la portada, y la lista de máquinas, que sale de los datos de ejemplo.

### D-048 · Accesibilidad medida con herramientas estándar ✅ (dic 2026)
Lighthouse, axe-core y recorrido solo con teclado, con el mismo método de PsySim. Informe y evidencia en [auditorias/2026-12-lighthouse-axe.md](./auditorias/2026-12-lighthouse-axe.md). Reglas que quedan:

- Al cerrar una hoja, el foco vuelve a lo que la abrió.
- El primer Tab ofrece "Saltar al contenido".
- El letrero va dentro del contenido principal (`main`).
- Si un botón muestra texto, su nombre para lectores de pantalla lo incluye ("SD, tu cuenta").
- Sin señal se dice "Sin conexión", también al entrar.

### D-049 · Las revisiones de accesibilidad quedan como pruebas ✅ (dic 2026)
`pnpm test:e2e` abre cada pantalla, ficha y formulario con cada rol, en celular (390 px) y escritorio (1366 px), y falla si aparece un problema de axe-core, un control pequeño, un título saltado, un campo sin etiqueta, algo que se sale de la pantalla o un foco de teclado perdido.

- **Solo miran:** fuera de iniciar sesión, las pruebas cortan todo envío antes de que salga. No guardan nada en la base.
- **Usuarios:** los `TEST_*` de `.env.local`. Sin ellos se omiten las pantallas privadas.
- **Datos:** si la base no tiene con qué abrir un estado (por ejemplo, nada por aprobar), esa prueba se omite y lo dice.
- **Una pantalla o ficha nueva** se agrega a `e2e/estados.ts`.

### D-050 · Tarjetas y gráficas ✅ (dic 2026; el aspecto lo reemplaza D-051)
**Pedido del cliente** tras probar la primera versión en el celular: texto muy denso, aspecto anticuado, pagos difíciles de leer y sin gráficas. Reemplaza de D-043 el letrero amarillo, Overpass y las medidas; el amarillo y el negro siguen siendo la marca.

- **El amarillo baja a acento:** la marca, las placas, ＋ Anotar y la acción principal sobre el panel oscuro. Porqué: un encabezado amarillo con marco grueso cansaba y competía con los datos.
- **Un panel oscuro por pantalla** (`layout/hero.tsx`) con la cifra que responde y una barra que la reparte. Porqué: es el único bloque oscuro, así que se mira primero. En Pagos, Cobros y Máquinas sus casillas también filtran la lista.
- **Archivo** en vez de Overpass, con tres pesos. Porqué: tiene cifras claras y más pesos útiles; con todo en 800 nada resaltaba.
- **Cada factura y cada pago es una tarjeta** (`shared/item-card.tsx`): arriba quién y cuánto, debajo etiquetas (cuándo vence, placa, si se repite) y una barra si hay abonos. El concepto ocupa un renglón y se lee completo en la ficha. Porqué: antes eran cuatro renglones de texto seguidos y el dato se perdía. Los gastos ya hechos siguen en filas, porque son muchos y solo se consultan.
- **Resultados** (`/resumen`) reemplaza a "Resumen del mes", con tres pestañas: **Empresa** (día a día, mes a mes, en qué se fue, quién pagó), **Máquinas** (cuánto dejó cada una, en total y por hora) y **Detalle** (lo que ya usaba el contador, con descargas y cierre). El contador entra directo a Detalle.
- **La ficha de cada máquina** muestra lo que facturó y gastó, mes a mes, por hora y en qué gastó, en el mes, 3 meses o desde el inicio.
- **La comparación con el mes anterior es justa:** si el mes va por el día 23, se compara con los primeros 23 días del anterior.
- **Colores de las gráficas:** verde entró, ámbar oscuro salió, rojo solo pérdida. Pasan la prueba de daltonismo, y siempre van con palabra, cifra y signo.
- **Las gráficas empiezan en el primer mes con datos.** No se dibujan meses vacíos ni cifras supuestas.

### D-051 · Vuelve la identidad de Excaval ✅ (dic 2026)
**Rechazo del cliente a D-050:** "perdió la identidad de Excaval y se volvió una página genérica". Tenía razón: por hacerla sobria se quitó la marca. **Se restituye D-001**, que era decisión suya, y se conservan las tarjetas, los filtros y las gráficas de D-050. Reemplaza el aspecto de D-043 y D-050.

**Lo que hace que sea Excaval, y no se quita sin que el cliente lo pida:**
1. **Negro arriba y abajo, con EXCAVAL en amarillo** en todas las pantallas.
2. **La cinta de peligro**, la misma del ícono de la app, cierra la franja negra. Una por pantalla (en escritorio, otra bajo la marca del menú).
3. **Barlow Condensed** en títulos y cifras; **Barlow** en el texto.
4. **Esquinas casi rectas y líneas**, sin sombras ni píldoras.
5. **Placas amarillas con borde negro** para las máquinas. El botón principal y las barras de lo que entra usan el mismo recurso.

**Cómo se usa el color:** el amarillo marca la cifra de la pantalla, dónde estás y qué hacer. Rojo, solo lo vencido o perdido. Verde, solo máquina trabajando o cuenta pagada.

**Gráficas con la marca:** lo que entra, amarillo con borde negro; lo que sale, negro (gris sobre fondo negro); lo que se pierde, rojo. Se distinguen por claridad y no solo por tono, así que sirven con daltonismo, y siempre llevan palabra y cifra.

**La franja** (`.band` en `globals.css`): encabezado, pestañas, mes y cifra forman un solo bloque negro. Las franjas seguidas se unen solas y la última lleva la cinta.

**Prueba antes de cambiar el aspecto:** si se tapa el nombre, ¿todavía se nota que es la empresa de la maquinaria amarilla? Si no, no se publica.

### D-052 · Tarjetas completas y pantalla ancha ✅ (dic 2026)
**Pedido del cliente** tras ver D-051: gustaron los colores y el menú, pero al simplificar se perdieron funciones que valoraba, las vistas quedaron casi vacías y en un monitor grande el contenido ocupaba solo la mitad izquierda. Reemplaza "una acción por tarjeta" (D-044 y D-050) y el cliente sin panel en escritorio (D-045). La identidad de D-051 no cambia.

**Tarjetas completas.** Lo que se consulta o se hace a diario va en la tarjeta, sin abrir la ficha:
- **Máquina:** foto con cámara, semáforo, línea de color por estado, placa, desde cuándo, horómetro y lo del mes, ubicación, cliente, alertas, los tres botones de estado y "Ver cuánto deja".
- **Factura:** Cobrar, Ya pagó todo, Abonaron y Ver factura, más cuándo se le escribió.
- **Pago:** Ya pagué, foto del recibo, No repetir más y Ver detalle, más quién anotó y quién aprobó. Si falta aprobar: Aprobar y No aprobar.
- **Gasto y nómina** también son tarjetas, con foto, quién anotó y su acción.
- **Solo una acción va en amarillo**, y solo si urge. Las demás van con borde.

**Clientes en escritorio:** lista a la izquierda y ficha a la derecha, con lo que debe, lo facturado, lo pagado y el historial. En el celular la ficha se abre encima.

**Pantalla ancha:** el contenido usa todo el ancho. Las tarjetas agregan columnas (`.cards`), Inicio pasa a dos y tres columnas (`.board`) y desde 1792 px la letra crece un poco. Se revisa a 390, 1366, 1920 y 2540 px; `e2e/pantalla-ancha.spec.ts` falla si una pantalla vuelve a quedar a medias.

**Antes de quitar algo de una pantalla** se compara con la versión publicada y se pregunta. Simplificar es ordenar, no borrar.

### D-053 · Se entiende de una mirada ✅ (dic 2026)
**Pedido del cliente:** que los tres agentes usaran la app como socios que la abren por primera vez, comentaran entre ellos y la mejoraran: menos renglones de texto, más elementos gráficos, mejor jerarquía, vacíos aprovechados e iconos propios. Informes y votación: [tres socios](./auditorias/2026-12-tres-socios.md). La identidad de D-051 y las tarjetas completas de D-052 no cambian: **no se quitó ningún dato ni acción**.

- **Fichas en dos columnas** (una en el celular). La cifra sobre negro con su barra y una **línea de tiempo**: cuándo empezó, cuándo vence y dónde vamos hoy, con los abonos como rombos y el atraso en rojo. Al lado, a quién llamar, la máquina con su foto y el recibo a la vista.
- **Tarjetas de cobro y pago:** siguen las cuatro acciones. La que urge va en amarillo; las demás, en gris con su icono. Se agregan el teléfono y "Debe $ X en N facturas", que abre al cliente.
- **Tarjeta de máquina:** foto a lo ancho con placa, semáforo grande y los tres estados. Si trabaja con un papel vencido, **franja roja** antes que cualquier otro dato. Los papeles van con icono, barra y estado.
- **El horómetro se compara con el mes pasado de la misma máquina.** Porqué: unas miden horas y otras kilómetros; compararlas entre sí engaña. Sin mes pasado no hay barra.
- **Papeles:** SOAT y póliza siempre tienen su casilla (en volquetas, también técnico-mecánica). Si falta, se ve y se puede subir ahí. La barra es una ayuda sobre 365 días; lo que manda es la fecha escrita.
- **"Puede estar repetido":** avisa si hay otro pago igual cercano. No bloquea, porque dos tanqueos iguales pueden ser reales. En Aprobaciones los recibos se ven lado a lado.
- **Inicio y Pagos cuentan igual:** vencido es lo aprobado que ya pasó de fecha; lo que espera aprobación se dice aparte.
- **Dos cuentas en Resultados:** la plata que se movió (entró menos salió) y el trabajo del mes (se facturó menos se gastó). Pueden dar distinto y las dos son ciertas. Ninguna se llama utilidad. Se dice lo que falta de la quincena.
- **"Trabajaron sin facturar":** máquinas con horas anotadas y ninguna factura en el periodo. Antes salían como "$ 0".
- **Anotar gasto:** primero cuánto, enseguida la foto (una fila), luego la categoría y la máquina con su silueta. Si no hay foto, el botón dice "sin foto". Cambia el orden de D-010.
- **Filtros:** las casillas de la franja ya filtran, así que abajo solo queda lo que ellas no tienen. Máquinas gana "Con alertas".
- **Iconos propios** (`components/icons`): 29 iconos y 6 siluetas de máquina, dibujados por Codex para Excaval. Negro y amarillo; sobre negro, blanco y amarillo. Los de Lucide quedan para acciones comunes (cerrar, buscar, cámara).
- **Los archivos se abren por `/api/archivo/…`:** revisa la sesión, la empresa y los permisos cada vez (sin caché), y redirige a un enlace temporal. Así una foto se puede mostrar en la página sin hacerla pública.
- **Datos de prueba:** fotos de máquina marcadas "FOTO DE PRUEBA (IA)", y PDF y recibos marcados como prueba, sin validez. Se reemplazan por los reales antes de operar.

**No se hizo, y por qué:** agrupar Cobros por cliente (Clientes ya lo hace), pasar acciones a "Más" (contradice D-052) y quitar los botones de estado de la tarjeta (se usan a diario; "Disponible" pide confirmación).

### D-054 · Revisión general: reglas de plata y conexión ✅ (dic 2026)
**Pedido del cliente:** revisar la lógica del negocio, la API y la conexión con la base, buscando errores. Los fallos de la base se reprodujeron en una transacción que se deshace. Migración: `20261224191154_correcciones_revision.sql`. Aplicada en Supabase el 24 de diciembre de 2026.

**Plata**
- **"Anular pago" de un gasto de contado o de un sueldo anula el gasto completo.** Antes quedaba una cuenta abierta y vencida, y esa quincena no se podía volver a pagar. Una cuenta por pagar normal no cambia: si se anula su pago, vuelve a quedar pendiente. Se distinguen porque el gasto de contado y su pago nacen en la misma transacción (igual `created_at`).
- **Lo deshecho no se revisa.** Un gasto que la secretaria deshacía seguía contando como "sin revisar" y ese mes no se podía cerrar.
- **Un mes cerrado no cambia por anular una cuenta de otro mes:** para anularla, también deben estar abiertos los meses de sus pagos. Sigue pendiente lo de D-028: pedir que se reversen los abonos antes de anular una factura.
- **No se aprueba lo ya anulado o rechazado,** ni entra al taller una máquina que ya está en el taller.
- **El Excel del mes no trae lo anulado:** así `=SUMA()` da el balance de la pantalla (D-036). Si algo no se pudo leer, no se entrega un archivo incompleto.
- **Volver a tocar "Guardar" con los mismos datos** en los 10 minutos siguientes a un envío que falló repite su id: si ya había quedado guardado, no se anota dos veces.

**Conexión y acceso**
- **Sin señal no es lo mismo que sin permiso:** si falla la lectura del acceso, se reintenta una vez y luego sale "Intentar de nuevo". Antes decía "Tu usuario todavía no tiene acceso".
- **Cerrar sesión** solo cierra ese equipo, y ese celular deja de recibir los avisos de plata. Al volver a entrar se ofrece activarlos otra vez.
- **El aviso de error se puede cerrar:** en el celular tapaba "Guardar", y "Reintentar" manda lo de antes, no lo corregido.
- **El aviso de las 6:00 a. m.** no cuenta como vencido lo que espera aprobación (igual que D-053).
- **El operario no lee los datos de la empresa** (saldo inicial, tope de aprobación), como pide D-038.

### D-055 · Reglas de página terminada ✅ (dic 2026)
**Pedido del cliente:** que la página no parezca una plantilla. Se tomaron las reglas de calidad de su proyecto PsySim que aplican aquí. Muchas ya se cumplían y se medían (D-048, D-049). Lo que faltaba:

- **Encontrarla y compartirla:** descripción, dirección canónica, `robots.txt`, mapa del sitio, datos de la empresa para buscadores (JSON-LD), `llms.txt` e imagen propia al pegar el enlace en WhatsApp. Todo sale de `lib/sitio.ts` y de los textos de la portada, sin copias aparte. La administración y la entrada no se indexan.
- **Título propio por pantalla:** "Cobros · EXCAVAL" en la pestaña. Antes casi todas decían "Administración".
- **Siempre hay un `h1`,** también en "Cargando…" y en la pantalla del operario sin máquina.
- **Ícono de la pestaña de EXCAVAL.** Era el de la plantilla de Next; también se borraron sus imágenes sin uso.
- **Portada:** cada máquina con su silueta, y títulos de verdad para máquinas y servicios.
- **Cabeceras de seguridad:** permisos del navegador cerrados, y sin complementos ni formularios hacia otros sitios.
- **El reintento de D-054 al leer el acceso ahora sí vuelve a preguntar.** Next devolvía la respuesta del primer intento.
- **La descripción ya no dice "operario certificado":** es una de las afirmaciones por confirmar de D-047.

Lo vigila `e2e/pagina-profesional.spec.ts`.

**No se tomó de PsySim:** la política de contenido con una clave por visita (obligaría a armar la portada en cada visita y a perder su velocidad), ni la guía de redacción (la de Excaval es DISENO §7).

**Pendiente del cliente:** confirmar teléfono, correo y dirección, que ahora también leen los buscadores, y lo de D-047. El aviso de tratamiento de datos (Ley 1581) necesita la razón social, el NIT y un responsable.

### D-056 · Rápida, Resultados a un toque y "Tu cuenta" en tarjetas ✅ (dic 2026)
**Pedido del cliente:** la app se siente pesada, llegar a Resultados toma dos pasos, y el panel del usuario gustaba más antes. Referencia que pasó: la Ley de Miller, un tema por tarjeta.

**Rendimiento.** Pesaba por cómo pedía las cosas, no por cuántas tiene:
- **Moverse no pasa por el servidor.** Los datos llegan completos al entrar, pero cada pestaña, filtro y ficha esperaba una respuesta. Ahora las pantallas se traen por adelantado, y lo que va después del "?" cambia en el celular. En el panel se usa `components/shared/enlace.tsx`, no `next/link`.
- **Al abrir, las consultas van a la vez.** Solo las cuentas esperan a que se generen las cuotas (D-008).
- **El servidor queda en Ohio (`vercel.json`), junto a la base.** Estaba en Virginia.
- **El enlace de las fotos de máquina dura el día.** Cambiaba en cada visita y el celular las bajaba otra vez. A cambio, un enlace copiado sirve hasta 2 días, no 1 hora. Los recibos y documentos siguen igual (D-053).
- **La librería para subir archivos se baja al subir uno,** no al entrar.

**Navegación.** En el celular la barra queda: Inicio · Cobros · Pagos · ＋ Anotar · Máquinas · Resultados. Son seis; el ancho de cada una sale de su nombre, y caben enteras a 320px.

**Tu cuenta.** Una tarjeta por tema, con icono y lo que hay adentro: Resultados, Detalle y cierre, Avisos, Instalar, Quién puede entrar y Cerrar sesión. Los pasos y las listas se abren al tocarlas; antes salían todos de corrido.

Lo vigila `e2e/navegacion.spec.ts`.
