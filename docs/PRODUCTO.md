# EXCAVAL — Documento de producto

> Fuente de verdad de **qué** construimos, **para quién** y **por qué**.
> Si una decisión de código o diseño contradice este documento, gana el documento (o se actualiza primero, con su entrada en [DECISIONES.md](./DECISIONES.md)).

---

## 1. En una frase

**EXCAVAL es la libreta de cuentas y el tablero de la flota de una empresa de maquinaria pesada, en el celular: para que a los dueños nunca más se les olvide cobrar, pagar ni saber qué máquina deja plata.**

## 2. El problema

La empresa alquila excavadoras, volquetas y otra maquinaria pesada en el oriente antioqueño. Hoy la administración vive en la cabeza de los dueños, en cuadernos, chats de WhatsApp y papeles sueltos. En palabras del cliente:

> "La verdad todo: a veces se les olvida pagar cosas, o que les deben, todo por no tener control."

Esto se traduce en pérdidas reales y concretas:

| Lo que se pierde | Cómo pasa hoy | Lo que cuesta |
|---|---|---|
| **Plata que les deben** | Una factura se entrega y nadie hace seguimiento; los abonos parciales se anotan en cualquier parte. | Cartera que se vuelve incobrable. |
| **Pagos que ellos deben** | Proveedores, cuotas de crédito/leasing, SOAT, seguros, impuestos y nómina no tienen un lugar ni un recordatorio. | Intereses, multas, máquinas paradas, operarios molestos. |
| **Soportes de gastos** | El recibo del repuesto o del combustible se queda en la guantera o se moja. | Gastos que no se pueden justificar ante el contador ni la DIAN. |
| **Nómina de operarios** | No queda claro a quién se le pagó, cuánto y cuándo. | Pagos dobles o reclamos sin respaldo. |
| **Rentabilidad por máquina** | Nadie cruza lo que factura cada máquina contra lo que gasta (repuestos, reparaciones, combustible, operario). | Se mantienen máquinas que pierden plata. |

**El problema de fondo no es contable, es de memoria y de hábito.** Si registrar algo toma más de un minuto o requiere sentarse en un computador, no se registra. Y si la app no avisa, nadie la abre.

## 3. Para quién es

### 3.1 Dueño / socio — usuario principal (hoy son 3, D-021)
- **Edad:** 30 a 50 años.
- **Tecnología:** maneja WhatsApp, fotos, banca en el celular. No usa Excel con soltura ni software contable.
- **Contexto de uso:** en la obra, de pie, con sol, a veces con guantes o manos sucias, con señal intermitente. En la noche, en la casa, revisa cómo va el mes.
- **Lo que quiere saber en 3 segundos:** ¿Qué tengo que pagar esta semana? ¿Quién me debe? ¿Cómo va el mes? ¿Dónde están mis máquinas?
- **Lo que NO quiere:** tablas densas, palabras de contador ("débito", "causación", "CxC"), códigos que tenga que memorizar, pasos de más.
- **Vista:** a partir de los 40 años la presbicia es casi universal: letra pequeña y grises claros son, literalmente, ilegibles para él.

### 3.2 Secretaria / auxiliar administrativa — usuaria de registro
- Registra facturas, gastos, abonos y pagos; sube las fotos de los soportes.
- Trabaja más en computador, pero también desde el celular.
- Necesita rapidez y que el sistema no la deje equivocarse (montos, fechas, duplicados).
- **No** debe poder borrar historia: corrige con anulaciones que quedan registradas.

### 3.3 Contador (externo) — usuario de consulta
- Entra una o dos veces al mes.
- Necesita exportar movimientos y soportes del mes para su trabajo.
- Solo lectura.

### 3.4 Operario — fuera del alcance de esta etapa
Los operarios **no** usan la app por ahora. Sus datos (horas, novedades, ubicación) los registra la secretaria o el dueño. Ver [ROADMAP.md](./ROADMAP.md) fase futura.

## 4. Principios de producto

1. **Si no se registra en menos de un minuto, no se registra.** Cada registro frecuente (gasto, abono, pago) cabe en una pantalla y se completa en ≤ 4 toques más el monto.
2. **La app recuerda por ellos.** Todo lo que tiene fecha (cobros, pagos, vencimientos de SOAT/seguros/mantenimientos) aparece en "Para atender" y genera aviso antes de vencer.
3. **Plata clara, siempre en pesos.** Montos completos (`$ 38.400.000`), nunca abreviaturas ambiguas en contextos de decisión. Verde = entra, rojo = sale, amarillo = pendiente.
4. **Cero jerga, cero códigos.** "Me deben", "Debo pagar", "Gasté", "Me pagaron". La placa de la máquina (EX-01) sí se usa porque **es** cómo ellos la llaman; los códigos internos (FAC-0182, REP, PTO) no se muestran como información principal.
5. **Nada se borra, todo se corrige.** Un error se anula con motivo; queda quién, cuándo y por qué. Es una herramienta de confianza entre socios y con la secretaria.
6. **Cada peso con su papel.** Pedir la foto del soporte en el momento del registro, sin bloquear si no la hay, pero marcando visiblemente "sin foto".
7. **Celular primero, computador cómodo.** Diseñamos para el celular a pleno sol; el escritorio aprovecha el espacio, no agrega funciones distintas.

## 5. Identidad

**Personalidad:** seria, robusta, confiable, de obra. Como una buena máquina: no adorna, funciona.

**Cómo se ve** (decidido, ver D-043 en [DECISIONES.md](./DECISIONES.md)): el letrero de obra.
- Amarillo industrial (`#FFC20A`) + negro tinta (`#141414`) + gris claro de fondo y blanco.
- Negro y amarillo, cinta de peligro y placas: la identidad de la empresa y del ícono de la app (D-001, D-051). Una cifra grande por pantalla.
- Tipografía Barlow y Barlow Condensed, de los letreros de carretera.
- La placa de máquina (EX-01) como elemento visual de reconocimiento.

**Lo primero es leer.** Ver [DISENO.md](./DISENO.md): letra grande, contraste AA/AAA, sin mayúsculas espaciadas ni ornamentos, palabras de todos los días.

**Voz:** como habla un dueño de obra en Antioquia con su gente de confianza: directo, corto, en "tú", sin regionalismos forzados.
- ✅ "Te deben $ 12.400.000. 3 facturas vencidas."
- ✅ "¿Cuánto pagaste?"
- ❌ "Cuentas por cobrar en mora: 3 registros"
- ❌ "Ingrese el valor de la transacción"

## 6. Funciones

> Prioridad MoSCoW: **Debe** (sin esto no resuelve el problema) · **Debería** (importante, no bloquea) · **Podría** (si hay tiempo) · **No ahora** (fuera de alcance explícito).
> Estado: ✅ existe (prototipo, datos locales) · 🟡 existe pero hay que rehacer/ajustar · ⬜ no existe.

### 6.1 Inicio
| Función | Prioridad | Estado | Nota |
|---|---|---|---|
| **Para atender**: Debo pagar / Me deben (totales reales con abonos descontados) | Debe | ⬜ | D-005 |
| 3 vencimientos más urgentes (cobros y pagos mezclados), cada uno con su acción | Debe | ⬜ | |
| **Balance del mes** = entró − salió (movimientos reales), con etiqueta "entró más / salió más de lo que…" | Debe | 🟡 | Hoy resta gastos de lo **facturado**: cifra falsa (D-005) |
| Resumen de máquinas por estado | Debe | ✅ | |
| Máquinas con alerta (pierden plata, taller largo) | Debería | 🟡 | Hoy es un ranking de 8 barras |
| Gráfico de 6 meses y desglose por categoría | Podría | 🟡 | Hoy feb–jun son datos inventados |
| Plata en caja (con saldo inicial) | Debería | ⬜ | D-007 |

### 6.2 Cobros (me deben)
| Función | Prioridad | Estado | Nota |
|---|---|---|---|
| Anotar factura (cliente, concepto, máquina, monto, fecha, vence, foto) | Debe | ⬜ | Hoy no se pueden crear facturas |
| Lista por cobrar ordenada por atraso, con **saldo que falta** | Debe | 🟡 | Hoy muestra el total original |
| Abonos parciales | Debe | ✅ | Falta validación en el servidor |
| "Ya pagó todo" registra el pago por el saldo | Debe | 🟡 | Hoy solo cambia el estado (no crea movimiento) |
| **Cobrar por WhatsApp** (mensaje prellenado) | Debe | ⬜ | D-006 |
| Historial de cobradas | Debe | ✅ | |
| Clientes: directorio, saldo, historial | Debe | 🟡 | Clientes con abonos parciales salen "Al día" (bug) |
| Crear / editar cliente | Debe | ⬜ | |

### 6.3 Pagos (debo pagar + gastos + nómina)
| Función | Prioridad | Estado | Nota |
|---|---|---|---|
| **Anotar algo por pagar** (proveedor, cuota, SOAT, impuesto, con fecha) | Debe | ⬜ | El dolor nº 1 del cliente |
| **Se repite cada quincena / mes / año** (cuotas generadas por fecha; ej. parqueadero por máquina, nómina, leasing, SOAT) | Debe | ⬜ | D-008, D-022 |
| "Ya pagué" (con comprobante) → crea el gasto | Debe | ⬜ | |
| Anotar gasto de contado con **foto real** | Debe | 🟡 | El botón de foto es falso (solo un booleano) |
| Gastos por categoría y por máquina | Debe | ✅ | |
| "Sin soporte" visible y en "Para atender" | Debe | ⬜ | |
| Nómina: quién falta, "Pagar" por operario y "Pagar quincena" | Debe | 🟡 | Hoy es solo lectura con datos fijos |
| Proveedores y operarios como terceros | Debe | ⬜ | |

### 6.4 Máquinas
| Función | Prioridad | Estado | Nota |
|---|---|---|---|
| Semáforo (Trabajando / Disponible / En taller) | Debe | ✅ | |
| Cambiar estado en 2 toques; al trabajar, elegir cliente/obra | Debe | 🟡 | Hoy no pregunta la obra |
| Mantenimientos (motivo, días, costo, factura) | Debe | ✅ | La foto de la factura es falsa |
| Rentabilidad por máquina (facturado vs. gastos atribuidos) | Debería | ✅ | Mostrar también "gastos sin máquina asignada" |
| Cotizar (simulador) | Debería | ✅ | Escondido; pasa a ＋ Anotar y a Máquinas |
| Foto y ficha técnica | Podría | ✅ | |
| Vencimientos de documentos (SOAT, técnico-mecánica, pólizas) | Debería | ⬜ | Encaja en "Por pagar" recurrente |

### 6.5 Transversal
| Función | Prioridad | Estado | Nota |
|---|---|---|---|
| **Datos guardados en la nube** (Supabase) | Debe | ⬜ | Hoy en `sessionStorage`: se pierden al cerrar la pestaña |
| Usuarios reales y roles (dueño / secretaria / contador) | Debe | ⬜ | Hoy un usuario fijo en el código |
| Historial de cambios (quién, cuándo, por qué) | Debe | ⬜ | Principio 5 |
| Anular / corregir con motivo (nunca borrar) | Debe | ⬜ | |
| Botón **＋ Anotar** global | Debe | ⬜ | D-009 |
| Avisos en la app (campana, Para atender) | Debe | ⬜ | D-006 etapa A |
| Notificaciones push (PWA); todos usan Android | Debería | ⬜ | D-006 etapa B, D-019 |
| Buscador global (cliente, máquina, factura) | Debería | 🟡 | Hoy el botón existe pero no hace nada |
| Exportar mes para el contador (Excel + soportes) | Debería | ⬜ | |
| Cierre de mes | Debería | ⬜ | |
| Aprobación de los pagos de la secretaria por un socio (todos los montos) | Debe | ⬜ | D-014: decisión del cliente |
| WhatsApp automático | Podría | ⬜ | D-006 etapa C |
| Página pública / catálogo | ✅ ya existe | ✅ | Fuera del foco de esta etapa |

## 7. Cómo sabemos que funciona

Métrica principal (D-015): **la app tiene que servir aunque el dueño casi no la abra**. Lo que importa es que nada venza sin que alguien actúe.

| Señal | Meta |
|---|---|
| **Obligaciones vencidas sin gestión** (cobros o pagos sin abono, pago ni nota) | **0** |
| **Tiempo desde el aviso hasta la acción** | < 24 h |
| Gastos registrados con foto de soporte | ≥ 80 % |
| Facturas vencidas sin gestión (sin abono ni nota) por más de 15 días | 0 |
| Pagos propios que vencieron sin registrarse | 0 por mes |
| Tiempo para registrar un gasto con foto (prueba con un dueño) | < 60 s |
| El dueño entiende el Inicio sin explicación (prueba de 5 segundos) | Responde "qué pago, quién me debe, cómo va el mes" |

## 8. Fuera de alcance (por ahora)

- Facturación electrónica DIAN (la factura legal la sigue emitiendo su sistema/contador; aquí se **registra** y se le hace seguimiento).
- Contabilidad formal (PUC, causación, impuestos). EXCAVAL alimenta al contador, no lo reemplaza.
- App para operarios.
- Inventario de repuestos.
- Multiempresa.
