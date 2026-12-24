# Tres socios usan Excaval por primera vez (dic 2026)

Codex, Antigravity y Claude recorrieron la app con datos de prueba, como socios nuevos y a la vez expertos en UX. Cada uno escribió su informe sin ver el del otro. Claude juntó los hallazgos en 12 puntos y en la segunda ronda los otros dos votaron y objetaron. Lo que se decidió está en D-053.

## Ronda 1

### Codex

### 1. Mi primer día

1. **¿Cuánto me deben y a quién llamo?** Abro Inicio y encuentro $42.080.000. Entro a Cobros y veo que Constructora Andina tiene $18.400.000 vencidos. Quiero llamar a Carlos, pero tengo que buscarlo en Clientes. Allí descubro que realmente me debe $21.400.000 entre varias facturas.

2. **¿Qué máquina está parada?** Encuentro dos en taller, pero tengo que recorrer las tarjetas para identificarlas. Descubro que la VQ-01 está trabajando con la técnico-mecánica vencida. Me preocupa que ese aviso tenga menos protagonismo que el espacio para subir una foto.

3. **Aprobar un pago.** Entro por los pendientes de Inicio. Aparecen dos tanqueos de $650.000, ambos de 45 galones para la EX-01. Me detengo. ¿Son dos tanqueos o anotaron dos veces el mismo?

4. **Anotar un gasto.** Encuentro Anotar → Gasto. Quiero registrar rápidamente un parqueadero. Primero aparece un espacio enorme para el recibo y después tengo que buscar la categoría.

5. **¿Ganamos plata este mes?** Veo $19.890.000 positivos en Empresa y $5.050.000 en Máquinas. Termino entendiendo que miden cosas distintas. Todavía no puedo afirmar cuánto ganamos realmente.

### 2. Los 12 problemas más graves

Ordenados por riesgo de equivocación y esfuerzo de uso.

##### 1. Podría aprobar dos veces el mismo gasto
**M3, M6 y Pagos en PC · [Ley de semejanza](https://lawsofux.com/es/ley-de-la-semejanza/).**

Los tanqueos parecen copias exactas.  
**Celular:** destacar coincidencias con un aviso «Hay otro pago similar», mostrando juntos monto, máquina, autor y miniatura del recibo.  
**PC:** compararlos lado a lado antes de aprobar. Mantener decisiones individuales.

##### 2. Una máquina trabajando con papeles vencidos pasa desapercibida
**M3, W1, W5 · [Efecto Von Restorff](https://lawsofux.com/es/efecto-von-restorff/).**

La alerta queda enterrada debajo de la ubicación.  
**Celular:** franja roja superior con documento, icono de advertencia y días vencidos. En Papeles, tres filas gráficas con vencimiento y acceso al archivo.  
**PC:** columna permanente de alertas documentales junto a la flota.

##### 3. Los vencidos cambian según la pantalla
**M1, M2, W1, W3 · [Modelo mental](https://lawsofux.com/es/modelo-mental/).**

Inicio dice siete pagos vencidos. Pagos muestra cinco. Aparentemente los otros dos esperan aprobación.  
**Celular:** desglose visible «5 vencidos aprobados + 2 vencidos por aprobar».  
**PC:** misma barra segmentada con cantidades y valores. Cada segmento abre su listado.

##### 4. Puedo confundir caja con ganancia
**M5, W4, W7 · [Ley de proximidad](https://lawsofux.com/es/ley-de-proximidad/).**

Los dos resultados positivos utilizan prácticamente la misma presentación.  
**Celular:** distinguir «Movimiento de caja» y «Resultado de máquinas» mediante dos gráficos de resta con sus componentes y exclusiones.  
**PC:** ambos cálculos enfrentados, con entradas, salidas, facturación y gastos alineados. Evitar presentar cualquiera como utilidad neta.

##### 5. Cobrar exige reconstruir la deuda del cliente
**M1, M4, W2, W4 · [Ley de Miller](https://lawsofux.com/es/ley-de-miller/).**

Las facturas de Andina aparecen dispersas.  
**Celular:** agrupar por cliente con iniciales, deuda total grande, vencido, último contacto y botones Llamar y WhatsApp. Debajo, facturas desplegables.  
**PC:** clientes a la izquierda y cartera del seleccionado a la derecha, siguiendo Clientes.

##### 6. El estado de la máquina se repite y genera dudas
**M3, M6, W1 · [Ley de semejanza](https://lawsofux.com/es/ley-de-la-semejanza/).**

Hay semáforo, borde, etiqueta y tres botones. Además, EX-01 figura disponible mientras sus novedades dicen que sigue trabajando.  
**Celular:** un indicador dominante con estado actual y fecha. Separar visualmente el estado reportado en cada novedad.  
**PC:** columna de estado actual y otra de novedades pendientes. Conservar los cambios de estado en un selector.

##### 7. Los filtros importantes quedan fuera de la pantalla
**M1, M2, M3, W3 · [Ley de Fitts](https://lawsofux.com/es/ley-de-fitts/).**

«Esta semana 0» ocupa espacio mientras «Por aprobar» o «En taller» quedan escondidos.  
**Celular:** convertir los indicadores superiores en filtros táctiles y mostrar los restantes en una cuadrícula desplegable.  
**PC:** filtros completos agrupados por vencimiento, aprobación y frecuencia.

##### 8. Las tarjetas parecen formularios
**M1, M2, W2, W3 · [Ley de Hick](https://lawsofux.com/es/ley-de-hick/).**

Cada registro repite cuatro botones enormes. En PC aparecen doce decisiones simultáneas por fila.  
**Celular:** Cobrar y Me pagaron como acciones principales. Dentro de Me pagaron, saldo completo o abono. Abrir detalle tocando la tarjeta.  
**PC:** filas compactas con acciones principales al extremo derecho y las secundarias en «Más».

##### 9. Anotar un gasto empieza por lo opcional
**M5 · [Ley de Tesler](https://lawsofux.com/es/ley-de-tesler/).**

La fotografía consume el primer tercio del formulario.  
**Celular:** monto enfocado, categorías con pictogramas, máquina mediante placas seleccionables y recibo opcional al final. Mantener Guardar fijo.  
**PC:** formulario a la izquierda y zona de carga con previsualización a la derecha.

##### 10. Las fichas desperdician información visual
**M1, M2, W2 · [Conectividad uniforme](https://lawsofux.com/es/ley-de-conectividad-uniforme/).**

Fechas, concepto, máquina y abonos aparecen como etiquetas independientes.  
**Celular:** línea temporal vertical con emisión, abonos, vencimiento y contactos de WhatsApp. Placa junto al concepto.  
**PC:** cronología a la derecha y resumen económico con progreso a la izquierda.

##### 11. «Sin foto» ocupa demasiado espacio
**M3, M4, W1, W6 · [Ley de Prägnanz](https://lawsofux.com/es/ley-de-pr%C3%A4gnanz/).**

En Cotizar, un rectángulo vacío domina una columna completa.  
**Celular:** silueta del tipo de maquinaria con placa superpuesta, tarifa grande y cámara accesible.  
**PC:** ilustración compacta, características agrupadas con iconos y cálculo de horas × tarifa junto al formulario.

##### 12. El monitor grande se aprovecha mal
**M2, M5, W5, W6, W7 · [Ley de región común](https://lawsofux.com/es/ley-de-regi%C3%B3n-com%C3%BAn/).**

Nómina deja media pantalla vacía. Resultados dedica una columna completa a una volqueta.  
**Celular:** agrupar operarios por pendientes y pagados. Integrar rendimiento por hora o kilómetro en cada máquina.  
**PC:** tablas comparativas aprovechando el ancho, con barras de rendimiento, magnitudes alineadas y detalle lateral seleccionable.

### 3. Las cinco ilustraciones propias que encargaría

1. **Siluetas de maquinaria por tipo**, reconocibles incluso sin fotografía.
2. **Máquina sobre soportes con llave**, para taller y días estimados.
3. **Documento con calendario y alerta**, para vencimientos.
4. **Factura parcialmente cubierta**, para distinguir abono y pago completo.
5. **Horómetro industrial**, con lectura actual y variación del mes.

### 4. Qué NO cambiaría

- Negro, amarillo, cinta de peligro, Barlow Condensed y esquinas casi rectas.
- Menú lateral y navegación inferior.
- Placas amarillas como identificadores.
- Lenguaje cotidiano de «Te deben», «Me pagaron» y «Ya pagué».
- Pantalla simplificada del operario.
- Todos los datos y acciones existentes, aunque algunos pasen al detalle.

Mantendría textos mínimos de 14 px, objetivos táctiles de 48 × 48 px y estados siempre expresados mediante color, icono y palabra.

### Antigravity

#### 1. Mi primer día

- **¿Cuánto me deben y a quién llamo?** En Inicio vi $42.080.000 y 3 vencidas, pero solo salen dos y `Cobrar` abre WhatsApp. En Cobros y `FAC-0182` tampoco hay contacto ni teléfono; dudé y fui a `Clientes` para llamar a Carlos Restrepo.
- **¿Qué máquina está parada o con papel vencido?** Inicio móvil omite la flota. En `Máquinas` vi `2 En taller` sin saber cuáles ni días estimados. Dudé buscando papeles vencidos sin filtro: recorrí las tarjetas hasta hallar `VQ-01` y las fallas de `EX-01`.
- **Aprobar un pago:** Inicio dice `7 vencidos` y Pagos `5`. En móvil `Por aprobar` quedó cortado a la derecha; al abrirlo, dos tanqueos iguales de $650.000 sin foto ni hora me hicieron dudar si era duplicado.
- **Anotar un gasto:** En `+ Anotar > Gasto`, el cuadro de foto empujó el formulario y dudé dónde asignar máquina y proveedor antes de guardar.
- **¿Ganamos plata este mes?** Empresa muestra +$19.890.000, Máquinas +$5.050.000 y Detalle $30.680.000 facturado vs. $35.430.000 gastado (más $8.550.000 de nómina pendiente). Dudé si ganamos o cobramos cartera vieja.

#### 2. Los 12 problemas más graves

1. **Cobros y Ficha de factura (M1, W2):** Sin contacto ni teléfono (solo en Clientes) y ficha en lista `etiqueta: valor` (REF4), con botones tapando `Cobros por WhatsApp` en W2. *Ley de Jakob.* Cambio: bloque visual (REF4/REF7) con placa amarilla, línea `emisión > vencimiento` y fila de contacto con `Llamar` + `WhatsApp` (48 px). Móvil: hoja scrolleable; PC: modal 2 columnas.
2. **Tarjetas de Cobros y Pagos (M1, M2, M3, W2, W3):** 4 botones repetidos por tarjeta (`Ver factura`/`Ver detalle` sobran; `No repetir más` destructivo junto a `Ya pagué`). *Ley de Hick.* Cambio: tarjeta clickeable y 2 botones (48 px): `Cobrar` + `Me pagaron` (Cobros); `Ya pagué`/`Aprobar` + `Subir foto` si falta (Pagos). Mover `No repetir más` y `No aprobar` al detalle. Móvil: compacta; PC: grilla limpia.
3. **Resultados e Inicio (M1, M5, W1, W4, W7):** Caja +$19.890.000 contradice facturado $30.680.000 vs. gastado $35.430.000; Inicio PC omite el neto y W4 deja hueco negro. *Ley de Tesler.* Cambio: 2 tarjetas KPI con icono (`Caja: entró - salió` y `Operación: facturado - gastado`) más aviso de nómina pendiente. Móvil: apiladas; PC: 2 columnas en franja negra y neto en Inicio.
4. **Máquinas (M3, W1):** Estado repetido 4 veces (borde, semáforo gigante, pill y 3 botones vivos propensos a toque accidental), cajas `Sin foto` y sin filtro de alertas ni días de taller. *Ley de Prägnanz y Fitts.* Cambio: quitar semáforo y 3 botones (moverlos a la ficha); dejar badge `color+icono+palabra`, placa, silueta, días estimados y filtro `Con alertas`. Móvil: resumen flota en Inicio; PC: 3 columnas.
5. **Cotizar (M4, W6):** En W6 sobra 70% de cabecera negra y medio monitor vacío; en M4 párrafos largos y `Sin foto` alargan la lista; faltan atajos de horas y WhatsApp. *Ley de Proximidad.* Cambio: tarjeta compacta (silueta, placa, estado, tarifa), chips de horas (`8h`, `40h`, `160h`, REF6) y `Enviar por WhatsApp`. Móvil: 1 pantalla; PC: 2 columnas (ficha con iconos; calculadora, total y recientes).
6. **Anotar gasto (M5):** El recuadro gigante de foto empuja el formulario (REF6) y oculta máquina y proveedor antes de `Guardar gasto`. *Ley de Fitts.* Cambio: recibo en fila de 56 px (`Cámara` + `Galería/PDF`), monto arriba, 4 categorías y carrusel de placas (`EX-01`... + `Oficina`, 48 px). Móvil: 1 pantalla; PC: modal 2 columnas (recibo izquierda, campos derecha).
7. **Pagos por aprobar (M1, M2, M3, W3):** Inicio dice `7 vencidos`, Pagos `5`; en móvil `Por aprobar` se corta; el filtro titula `Filtro $3.300.000` y oculta foto/hora en tanqueos duplicados. *Ley de Similitud.* Cambio: unificar conteo, `Por aprobar` primero y clickeable (`>`), total real ($1.300.000), miniatura o `Sin recibo` y hora. Móvil: `Aprobar`/`Rechazar`; PC: recibo visible a la derecha.
8. **Vacíos PC en Nómina, Clientes y Resultados Máquinas (W4, W6, W7):** Medio monitor vacío en Nómina (sin placa amarilla), 800 px negros vacíos en Clientes y columna `Por km` con 1 fila en $0. *Ley de Proximidad.* Cambio: Nómina PC en 2 columnas (lista con placa y fecha de pago; resumen y pago grupal); Clientes header compacto; unir `Por hora` y `Por km` (`$/h`, `$/km`). Móvil: placa y fecha en Nómina.
9. **Máquina: Papeles (W5):** Modal medio vacío con `Sin documentos guardados`. *Efecto Zeigarnik.* Cambio: 3 tarjetas fijas (`SOAT`, `Técnico-mecánica`, `Póliza`) con icono, estado (`Vigente`/`Por vencer`/`Vencido`/`Sin cargar`), vencimiento y `Subir` (48 px), más `+ Otro`. Móvil: apiladas; PC: 3 columnas.
10. **Avisos y Pendientes (M1, M6):** Dos fallas iguales de `EX-01` tapan 75% de `Avisos`, enterrando 11 alertas; `Pendientes` duplica sin agrupar. *Ley de Miller.* Cambio: 4 grupos plegables con icono y contador (REF5: Fallas, Por aprobar, Papeles, Facturas), agrupando reportes repetidos por máquina. Móvil: 4 filas resumen en Inicio; PC: 4 bloques y popover agrupado.
11. **Gastos y Ficha de gasto (M2, W3):** 18 tarjetas iguales con 36 botones; barra móvil sin leyenda; ficha `etiqueta: valor` (REF4). *Efecto Von Restorff.* Cambio: filas compactas (icono, proveedor, placa, monto y `Subir foto` solo si falta), leyenda top 3 móvil y ficha gráfica REF4. Móvil: lista + modal; PC: maestro-detalle con vista del recibo.
12. **Resultados Detalle y filtros móvil (M1, M2, M5, W7):** Tablas planas con vacío abajo en PC, movimientos sin agrupar y chips cortados en móvil (`M` en M1). *Ley de Región Común.* Cambio: alertas gráficas con barra en `Falta por revisar`, movimientos por día con icono entrada/salida y placa; chips en 2 filas (`flex-wrap`) en móvil y 2 columnas balanceadas en PC.

#### 3. Los 5 iconos o ilustraciones propias

1. **Siluetas técnicas de las 6 máquinas** (excavadora, retro, volqueta, motoniveladora, rodillo, cargador) para sustituir `Sin foto`.
2. **Trío de documentos legales** (SOAT, técnico-mecánica, póliza) con sello de vigencia para `Papeles` y alertas.
3. **Placa amarilla + dial horómetro/odómetro** para distinguir horas (`h`) de kilómetros (`km`) en tarjetas, operario y resultados.
4. **Categorías de gasto industriales** (galón ACPM, piñón repuestos, llave reparaciones, casco nómina, parqueadero) de trazo grueso propio.
5. **Estado de soporte y flujo** (recibo con cámara tachada vs. sellado, más flecha entrada/salida) para detectar gastos sin foto y separar caja de facturación.

#### 4. Qué NO cambiarías

- Paleta negro/amarillo, cinta de peligro, Barlow Condensed y esquinas rectas: alto contraste bajo el sol en obra.
- Pantalla del operario (M4): directa, 3 botones grandes y cero ruido.
- Maestro-detalle de `Clientes` en PC (W4), buscador rápido con atajos (M6) y botón `+ Anotar` en móvil.
- Triple señal de estado (`color+icono+palabra`) y placas amarillas (`EX-01`), extendiéndolas a Nómina y fichas.
- Atajos `Todo el saldo`/`La mitad` en pagos y barras bidireccionales de `Cuánto dejó cada máquina`.

## Ronda 2: votos y objeciones

P1 fichas gráficas · P2 tarjetas de cobro y pago · P3 tarjeta de máquina · P4 papeles · P5 pagos repetidos · P6 cifras iguales en Inicio y Pagos · P7 caja y operación · P8 anotar gasto · P9 filtros · P10 vacíos en PC · P11 casillas con icono · P12 iconos propios.

### Codex

### Ronda 2 — Voto de Codex

Claude acertó al conservar la riqueza de las tarjetas. Retiro mi propuesta de mandar acciones a «Más». Agy tiene razón sobre la jerarquía visual, pero se equivoca al sacrificar controles que el dueño utiliza.

#### 1. Voto por punto

| Punto | Voto | Mi posición |
|---|---|---|
| P1 | **SÍ CON CAMBIO** | Cronología vertical en celular. Cada ficha muestra eventos pertinentes. Un gasto ya pagado no necesita barra de abono. |
| P2 | **SÍ CON CAMBIO** | Cuatro acciones siempre visibles, en cuadrícula 2×2 móvil. Teléfono junto al contacto. Separar «No repetir más» de «Ya pagué». |
| P3 | **SÍ CON CAMBIO** | Conservar foto, semáforo grande y tres estados. Rechazo comparar horas contra la máquina líder. Una volqueta mide kilómetros y una excavadora horas. Compararía cada máquina con su propio mes anterior. |
| P4 | **SÍ CON CAMBIO** | Barra según vigencia real del documento. No todos duran un año. Conservar «+ Otro», fecha exacta y «Subir» cuando falta. |
| P5 | **SÍ CON CAMBIO** | «Posible pago duplicado». Dos tanqueos legítimos pueden coincidir. Mostrar fecha, hora, autor, galones y recibos juntos antes de decidir. Siete días como criterio inicial. |
| P6 | **SÍ CON CAMBIO** | Los dos tanqueos también vencieron hace diez días. Mostrar «5 vencidos aprobados · 2 vencidos por aprobar». Corregir además el filtro que muestra $3.300.000 cuando suma $1.300.000. |
| P7 | **SÍ CON CAMBIO** | Fundamental. Caja da +$19.890.000 y facturado menos gastado da −$4.750.000. Explicar qué incluye cada cálculo y mostrar los $8.550.000 de nómina pendiente. Evitar llamar utilidad al segundo sin verificar sus componentes. |
| P8 | **SÍ CON CAMBIO** | Monto primero, recibo inmediatamente debajo, categorías, placa y proveedor. Vista previa en PC. |
| P9 | **SÍ CON CAMBIO** | Filtros adaptables a cuantos renglones necesiten. «Por aprobar» debe aparecer primero entre los pendientes. «Con alertas» es imprescindible. |
| P10 | **SÍ** | Aprovechar el ancho con información útil. En Clientes conservar lista y ficha simultáneas. En Cotizar añadir los atajos propuestos. |
| P11 | **SÍ CON CAMBIO** | Casillas para Anotar y accesos rápidos de Buscar. Mantener los resultados encontrados en filas para leer nombres largos y comparar cifras. |
| P12 | **SÍ** | Identidad industrial propia. Priorizar máquinas, documentos y categorías. Iconos acompañados de palabras. |

#### 2. Desacuerdos

**D1. Toques accidentales.** Agy, quitar los controles empeora el trabajo diario. Mantendría los tres botones separados, mínimo 48 px, con el activo claramente marcado. «Trabajando» y «En taller» conservan sus formularios. «Disponible» mantiene Deshacer, salvo cuando implica terminar un trabajo o cerrar una reparación. Ahí pediría confirmación breve con la placa.

**D2. Agrupar Cobros.** Cedo el interruptor por ahora. Defiendo la necesidad original. Andina debe $21.400.000, aunque FAC-0182 muestra $18.400.000. P2 basta si tocar el total abre directamente su cartera completa en Clientes. Mostrar también cuánto del total está vencido.

**D3. Foto primero.** Retiro mi propuesta de dejarla al final. Ya existen 13 gastos sin recibo por $5.650.000. Eso tampoco demuestra que el orden sea la causa. Pondría la fila de cámara debajo del monto y «Guardar sin recibo» cuando falte. Mediría el porcentaje de gastos sin soporte después del cambio.

**D4. En 360 px.** Descartaría la fila horizontal de cuatro acciones, la cronología horizontal y tres nombres largos de documentos comprimidos. Usaría cuadrícula, cronología vertical y filas documentales compactas. Las barras fijas deben reservar espacio para que el último dato quede visible. Mantendría 14 px, 48 px y color + icono + palabra.

#### 3. Mis cinco prioridades

1. **P5** — Evitar pagar dos veces.
2. **P3** — Detectar maquinaria trabajando con documentos vencidos.
3. **P2** — Cobrar y llamar sin recorrer otras pantallas.
4. **P6** — Confiar en los pendientes y sus valores.
5. **P8** — Registrar gastos rápidamente sin olvidar soportes.

#### 4. Un riesgo que ninguno vio

**Dos socios pueden aprobar simultáneamente el mismo pago desde celulares distintos.** P5 detecta registros parecidos, pero no resuelve esa situación. El servidor debe aceptar una sola aprobación y avisarle al segundo socio quién la realizó y cuándo.

### Antigravity

##### 1) Voto por punto (P1 a P12)

- **P1. SÍ CON CAMBIO:** en celular, subir contacto (Llamar/WhatsApp) y placa antes de la línea de tiempo, reservar margen sobre la barra fija (máx. 2 acciones) y mostrar estado del soporte en gastos, no barra de abono.
- **P2. SÍ CON CAMBIO:** separar la acción destructiva (`No repetir más`, `No aprobar`) con confirmación, acortar etiquetas para 14 px en 360 px y sumar hora, miniatura o `Sin recibo` en pagos por aprobar.
- **P3. SÍ CON CAMBIO:** cedo en semáforo y botones, pero comparar contra la máquina tope rompe volquetas por km; medir contra meta mensual (`h` o `km`), abreviar papeles (`SOAT`, `Tecno`, `Póliza`) y mantener días estimados en taller.
- **P4. SÍ CON CAMBIO:** agregar `+ Otro` para permisos extra y barra roja llena con días de atraso en vencidos.
- **P5. SÍ CON CAMBIO:** no sacar al socio con un enlace; abrir comparación en sitio (hora, autor, ambas miniaturas) y cruzar gastos de `Oficina` por proveedor y categoría.
- **P6. SÍ CON CAMBIO:** hacer tocables ambas cifras hacia su filtro y corregir el encabezado de `Por aprobar`, que suma el total general en vez de lo filtrado.
- **P7. SÍ CON CAMBIO:** mostrar bajo Caja compromisos pendientes (nómina y pagos vencidos) para distinguir saldo bancario de plata libre.
- **P8. SÍ CON CAMBIO:** incluir `Oficina` en placas y dejar la fila de recibo (56 px) visible encima de `Guardar`.
- **P9. SÍ CON CAMBIO:** en PC, dar estado activo y foco de teclado visibles a los KPIs de la franja negra; en celular, priorizar filtros con pendientes (`Por aprobar`, `Vencidos`).
- **P10. SÍ CON CAMBIO:** sumar `Enviar por WhatsApp` y estado de máquina en Cotizar (evita cotizar en taller), fecha/saldo en Nómina y unificar la columna casi vacía `Por km` en Resultados Máquinas.
- **P11. NO:** en resultados de `Buscar`, las casillas cortan nombres y millones a 360 px; usarlas solo en `+ Anotar` y atajos vacíos, dejando los resultados en filas con icono, placa y cifra.
- **P12. SÍ:** asegurar versión invertida (blanco y amarillo) sobre franja negra y barra lateral para sostener contraste bajo el sol.

##### 2) Respuesta a D1 a D4

- **D1:** hoy solo `Disponible` cambia sin aviso con `Deshacer` fugaz (`Trabajando` y `En taller` ya abren formulario). Bloquear clic sobre el estado activo, separar 8 px los 3 botones (48 px) y pedir confirmación de 1 toque para `Disponible` ("¿Terminó obra o salió de taller?"), evitando contradecir novedades abiertas.
- **D2:** basta P2 sin duplicar `Clientes` con otro interruptor, siempre que `"debe $ X en 3 facturas"` abra la cartera del cliente y `Cobrar` permita enviar el saldo consolidado por WhatsApp.
- **D3:** sí se olvidarían fotos si el recibo baja del pliegue. Con la fila de 56 px visible antes de `Guardar`, aviso de 1 toque si falta foto ("Tomar foto" / "Guardar sin recibo") y marca `Sin recibo` en lista, se gana rapidez sin perder soportes.
- **D4:** en 360 px fallan: (1) P2, 3 acciones secundarias de 14 px y 48 px no caben en 304 px útiles; (2) P3, si la foto pasa de ~140 px o no se abrevian etiquetas, una tarjeta ocupa toda la pantalla; (3) P7, restas en millones deben apilarse verticalmente; (4) P11 en resultados sobra. Faltó agrupar fallas repetidas en `Avisos`.

##### 3) Los 5 que más facilitan el día al socio

1. **P2:** resuelve cobro y pago diario sin saltar a `Clientes`.
2. **P5:** evita aprobar dos veces el mismo gasto.
3. **P3:** expone papeles vencidos en máquinas activas antes de una multa.
4. **P1:** reúne recibo, abonos y teléfono en una mirada.
5. **P7:** separa caja de operación real del mes.

##### 4) Un solo riesgo que ninguno vio

**Señal débil en obra sin bloqueo ni cola de fotos:** nadie revisó guardar un gasto o aprobar un pago con red inestable. Sin bloquear el botón (`Guardando...`), comprimir la foto antes de subir y reintentar en borrador al caer la señal, un segundo toque crea los tanqueos y fallas duplicados que luego intentamos detectar, o pierde recibos en silencio.

## Ronda 3: revisión del resultado

Codex leyó el código y Antigravity miró las pantallas ya cambiadas (vio la bandeja de Aprobaciones anterior, que ya se había rehecho).

**Qué se corrigió:** los 12 hallazgos de Codex. De Antigravity: el texto que contradecía el estado de EX-01, la quincena pendiente en Inicio, la fecha y la suma en Aprobaciones, lo vencido primero en Papeles, el valor en "Ya pagué", la unidad por hora, "Abonaron" con el mismo nombre en todas partes, la mora en rojo en Clientes y las disponibles primero en Cotizar.

**Qué no, y por qué:** la barra de "Debes" sigue a la misma escala que "Te deben", porque sirve para comparar las dos. La foto y los botones de la tarjeta de máquina no se achican (D-052). "No repetir más" ya pide confirmación.

### Codex

#### Hallazgos

| # | Gravedad | Archivo y línea | Escenario que falla | Arreglo mínimo |
|---|---|---|---|---|
| 1 | **Alta** | `src/app/api/archivo/[tipo]/[id]/route.ts:33` | Un socio abre un recibo, cierra sesión y otro usuario utiliza el mismo navegador. Durante cinco minutos, la caché puede reutilizar la redirección firmada sin comprobar nuevamente los permisos. `private` permite la [caché del navegador](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.7). | Usar `Cache-Control: private, no-store` en la redirección. |
| 2 | **Media** | `src/app/api/archivo/[tipo]/[id]/route.ts:26` | Un usuario con membresías activas en A y B entra en el contexto de A y puede obtener archivos de B si conoce su ID. `getMember()` selecciona una empresa, pero RLS admite todas sus membresías autorizadas. | Añadir `.eq("org_id", member.orgId)` a la consulta. |
| 3 | **Alta** | `src/components/features/machines/machine-results.tsx:71` | Una excavadora registra 8 horas y ninguna máquina tiene facturas ni gastos durante el periodo. `activas.length === 0` oculta completamente «Trabajaron sin facturar», precisamente cuando más importa. | Renderizar `sinFacturar` independientemente del bloque condicionado por `activas`. |
| 4 | **Alta** | `src/lib/excaval/parecidos.ts:38` | Una cuota quincenal se paga tarde, tres días antes de la siguiente. La siguiente aparece como posible duplicado porque los gastos pagados no excluyen la misma recurrencia. También compara proveedores distintos aunque ambos estén identificados. | Conservar `recurrenceId` y `partyId` en `Expense` desde `snapshot.ts` y aplicar las mismas exclusiones de las líneas 32–33. |
| 5 | **Media** | `src/components/features/anotar/panel-context.tsx:154` | El socio abre la foto de un recibo desde Aprobaciones. El enlace `/api/archivo/…` abre otra pestaña y simultáneamente cierra la bandeja original. Al regresar pierde la posición y la cuenta que iba a aprobar. En HEAD permanecía abierta. | Excluir enlaces con `target="_blank"` del cierre automático. |
| 6 | **Media** | `src/components/features/resultados/company-results.tsx:58` | Hay $10 millones facturados sin cobrar, nómina pendiente y ningún movimiento de caja. El retorno anticipado oculta las dos cuentas y el importe pendiente de nómina. | Condicionar únicamente las gráficas de movimientos a `quieto`. Mantener visibles la facturación y la nómina pendiente. |
| 7 | **Media** | `src/components/features/resultados/company-results.tsx:76` | En un mes con 15 pagos recibidos desaparece su cantidad de la pestaña Empresa. HEAD mostraba «Cobrado en diciembre» junto con el número de pagos. `TwoAccounts` recupera el importe, pero pierde el conteo. | Añadir `m.pagosRecibidos` como nota de «Entró» o recuperar la fila correspondiente. |
| 8 | **Media** | `src/components/features/clients/client-card.tsx:32–35` | Una factura de $1.000.000 con $999.000 abonados muestra «Ha pagado $1,0 M», «100%» y «Debe $1.000» simultáneamente. | Mostrar el importe exacto pagado y limitar el porcentaje a 99% mientras exista saldo. |
| 9 | **Media** | `src/components/shared/due-timeline.tsx:43,84–99` | Un abono realizado hoy queda debajo del círculo de «Hoy». Dos abonos del mismo día se superponen y un anticipo anterior a la emisión se descarta. En cuentas por pagar tampoco existe una lista textual de esos abonos para lectores de pantalla. | Agrupar abonos por fecha con cantidad, incluir anticipos en el rango y mostrar un resumen textual accesible. |
| 10 | **Media** | `src/components/shared/due-timeline.tsx:39,110` | Una factura emitida el 10 de diciembre de 2025 y vencida el 10 de diciembre de 2026 muestra dos «10 dic» indistinguibles. HEAD conservaba el año de emisión. Además, pagar el día del vencimiento dibuja dos paradas separadas para la misma fecha. | Mostrar el año cuando el periodo atraviese años y fusionar eventos coincidentes conservando sus etiquetas. |
| 11 | **Media** | `src/components/features/machines/meter-gauge.tsx:37–40` | Una máquina con su primera lectura registrada muestra «Sin lecturas este mes». Si el mes anterior tuvo dos lecturas iguales, sus 0 horas válidas desaparecen de la comparación porque `anterior` se evalúa como falso. | Diferenciar lectura insuficiente de lectura inexistente y comprobar `anterior !== null`, protegiendo el caso `max === 0`. |
| 12 | **Baja** | `src/components/features/machines/papers.tsx:112–125` | Al pulsar «Subir SOAT» por primera vez, se abre «Renovar documento», se ofrece «Guardar renovación» y se confirma «Renovación guardada». `DocumentoForm` interpreta cualquier tipo preseleccionado como renovación. | Separar el tipo preseleccionado del indicador de renovación, pasando `renewal: Boolean(p.doc)`. |

**Alcance:** revisión de solo lectura contra HEAD, archivos nuevos y políticas SQL. Comprobé casos límite con datos ficticios en memoria. La solicitud de aprobación para ejecutar React fue rechazada, por lo que no verifiqué el renderizado en navegador ni ejecuté pruebas contra Supabase.

### Antigravity

##### 1) Qué quedó bien de la primera ronda
Quedaron muy bien la identidad con iconos y siluetas propias, el contacto y cartera directa en Cobros y en la ficha de factura con su línea de tiempo, el conteo unificado de vencidos vs. por aprobar, la alerta de posible repetido en Aprobaciones, `Anotar gasto` con monto arriba y recibo en una fila, el filtro `Con alertas` y la franja roja de papel vencido en Máquinas, `Trabajaron sin facturar` en Resultados, los estados en Cotizar y el mejor aprovechamiento del ancho en Clientes, Nómina y el detalle de pago en PC.

##### 2) Los 10 problemas que todavía se ven (ordenados por gravedad)

1. **Contradicción directa del estado de `EX-01` en la misma pantalla**
   - **Pantalla:** Inicio PC (`w-inicio.png`) e Inicio móvil (`M1.png`), frente a ficha de `EX-01` (`M2.png`) y detalle de pago (`w-cuenta.png`).
   - **Qué se ve:** En `Pendientes de hoy` dice `2 fallas reportadas en EX-01` con subtítulo `Sigue trabajando`, pero justo al lado en el bloque `Máquinas` de `w-inicio.png` (y en su ficha) `EX-01` figura en `Disponible`. Dos bloques vecinos se contradicen sobre una excavadora con fallas.
   - **Arreglo:** Mostrar el estado real actual de la máquina en ese subtítulo (`Disponible · operario marcó que puede trabajar` o el estado vivo de `machines.status`) para que nunca contradiga al bloque `Máquinas`.

2. **Nómina pendiente ($ 8.550.000) oculta en Inicio, barra de `Debes` ilegible y falta el neto mensual en PC**
   - **Pantalla:** Inicio PC (`w-inicio.png`) e Inicio móvil (`M1.png`).
   - **Qué se ve:** Al 24 de diciembre `Inicio` muestra `Debes $ 3.300.000` sin advertir que faltan `$ 8.550.000` de nómina (casi 3 veces más); la barra bajo `Debes` está escalada contra los `$ 42 M` de `Te deben` y se reduce a un guioncito donde ni se distingue `2 por aprobar`; y en PC `Entró y salió, mes a mes` muestra `$ 55.320.000` y `$ 35.430.000` sin la resta neta (`+ $ 19.890.000`).
   - **Arreglo:** Añadir una línea tocable bajo `Debes` (`+ $ 8.550.000 de quincena por pagar`), escalar la barra de `Debes` a su propio 100% con los 3 tramos (rojo, gris, blanco), y sumar la cifra neta `+ $ 19.890.000` junto a `Entró` y `Salió` en el bloque del mes.

3. **Aprobaciones descuadrada en PC y tanqueos duplicados sin fecha ni hora exacta**
   - **Pantalla:** Aprobaciones PC (`w-aprobar.png`) y móvil (`M3.png`).
   - **Qué se ve:** En PC, la primera fila (con foto) deja un enorme vacío blanco a la izquierda y aplasta a la derecha la caja `Puede estar repetido` y los botones (`Aprobar` / `$ 650.000`, `No` / `aprobar` partidos en dos renglones), totalmente desalineada frente a la fila 2 (sin foto). Además, en PC y móvil ambos tanqueos dicen solo `Venció hace 11 días` sin fecha ni hora exacta de registro, y el título `Por aprobar` no indica cantidad ni suma (`2 · $ 1.300.000`).
   - **Arreglo:** Dar ancho fijo e igual a la columna derecha de alerta y botones en todas las filas de PC (ubicando la miniatura junto a los datos de la izquierda), mostrar `Anotado 13 dic, HH:MM` en cada fila y agregar `2 pagos · $ 1.300.000` en la cabecera `Por aprobar`.

4. **Papel vencido enterrado debajo de un SOAT al día y pestaña `Papeles 1` engañosa**
   - **Pantalla:** Ficha de máquina `VQ-01`, pestaña Papeles (`M2.png`).
   - **Qué se ve:** Aunque `VQ-01` trabaja con la `Técnico-mecánica` vencida hace 13 días, al entrar a `Papeles` aparece primero el `SOAT` al día (vence en dic 2027) con un recuadro `Ver PDF: SOAT` enorme que empuja la `Técnico-mecánica` vencida al fondo y corta sus botones `Ver PDF` y `Renovar`. Además, la pestaña `Papeles 1` muestra el `1` con el mismo formato neutro que los totales (`Por cobrar 8`, `Nómina 5`), pareciendo que solo hay 1 documento cargado.
   - **Arreglo:** Ordenar los documentos por urgencia (vencidos y por vencer primero), compactar el bloque `Ver PDF` a una fila de ~64 a 72 px para que quepan al menos 2 papeles a la vista, y pintar el `1` de `Papeles` como insignia roja de alerta (`⚠ 1`).

5. **`Ya pagué` sin monto ni abono parcial en el detalle y `No repetir más` sin señal de peligro**
   - **Pantalla:** Detalle de pago PC (`w-cuenta.png`) y móvil (`M2.png`), y lista de Pagos (`w-pagos.png`, `M1.png`).
   - **Qué se ve:** En `w-cuenta.png` y `M2.png`, el botón principal dice solo `Ya pagué` sin el monto (`$ 150.000`, a diferencia de `Aprobar $ 650.000`), y aunque la cuenta ya tiene abono (`Pagaste $ 100.000 de $ 250.000`), no ofrece botón para otro abono parcial; además en `M2.png` la foto de `EX-01` apenas asoma 3 px cortada tras el pie fijo. Por otro lado, `No repetir más` (acción destructiva) tiene el mismo estilo gris neutro que `Subir foto` o `Ver detalle` justo debajo del botón amarillo `Ya pagué`.
   - **Arreglo:** Escribir el monto en `Ya pagué $ 150.000` (añadiendo `Abonar` si acepta parciales), dar a `No repetir más` texto y borde rojo sutil (`--status-maintenance-text`) con confirmación, y agregar un borde o sombra superior al pie fijo del modal móvil para evidenciar que hay más contenido abajo.

6. **Texto amarillo sobre blanco en `Trabajaron sin facturar`, unidad faltante por hora/km y peor pérdida oculta en Inicio**
   - **Pantalla:** Resultados Máquinas (`w-resmaq.png`) e Inicio PC (`w-inicio.png`).
   - **Qué se ve:** En `w-resmaq.png`, el aviso `Sin ninguna factura a su nombre` está en amarillo/ocre directo sobre blanco (bajo contraste al sol y prohibido por la guía de diseño); `Por cada hora trabajada` muestra solo 2 máquinas dejando 60% de la tarjeta vacía, omite la unidad `/h` (`+ $ 141.111`) y deja fuera las volquetas medidas en `km` (`VQ-01`). Además, en `w-inicio.png`, `Qué dejó cada máquina en diciembre` corta en 4 filas y deja oculta a `EX-01` (la mayor pérdida del mes, cerca de `-$ 7,55 M`).
   - **Arreglo:** Poner `Sin ninguna factura a su nombre` en una insignia con fondo `--accent-100` y texto `--accent-ink` (`#5c4400`), agregar `/h` y `/km` e incluir las volquetas con kilómetros en ese bloque (indicando `$ 0/h` o `Sin factura` si aplica), y en `Inicio` mostrar las 2 que más ganan y las 2 que más pierden.

7. **Tarjetas de Máquinas demasiado altas en PC, botones desalineados entre sí y botón de cámara sin palabra**
   - **Pantalla:** Máquinas PC (`w-maquinas.png`) y móvil (`M2.png`).
   - **Qué se ve:** A 1920×1080 no cabe completa ni la primera fila de 3 tarjetas (`Ver cuánto deja` se corta abajo y las `2 En taller` quedan ocultas), y en móvil una sola máquina supera la altura de la pantalla. Como `VQ-01` tiene franja roja y 3 papeles frente a 2 papeles en las demás, los botones `Trabajando / Disponible / En taller` quedan a distinta altura en la fila; además el botón flotante `📷` sobre la foto no lleva texto.
   - **Arreglo:** Reducir la altura de la foto en la tarjeta (~150 px en PC y ~130 px en móvil), fijar los 3 botones de estado al fondo de la tarjeta (`mt-auto`) para alinear la fila, y ponerle etiqueta corta al botón flotante (`📷 Foto`).

8. **Enlaces de teléfono y cartera muy chicos en móvil y verbo inconsistente en la ficha de factura**
   - **Pantalla:** Cobros y ficha `FAC-0182` en móvil (`M1.png`) y Cobros PC (`w-cobros.png`).
   - **Qué se ve:** En `Cobros` móvil, `Carlos, 314 552 8890` y `Debe $ 21.400.000 en 6 facturas` son renglones subrayados delgados (~26 px de alto, muy por debajo del mínimo táctil de 48 px) pegados uno sobre otro. En la ficha `FAC-0182` (`M1.png`), el botón `Pagó una parte` se parte en 2 renglones y usa un verbo diferente al de las tarjetas (`Abonaron` en Cobros, `Me pagaron` en Inicio), y la placa `EX-01` y el concepto quedan fuera del primer pantallazo.
   - **Arreglo:** Convertir el teléfono y el enlace de cartera en botones/filas con altura mínima de 48 px y 8 px de separación en móvil, renombrar `Pagó una parte` a `Abonaron` (cabe en 1 línea y unifica el lenguaje), y mostrar placa `EX-01` + resumen del concepto en una línea bajo `Factura FAC-0182`.

9. **Nómina con `1 operario` partido en dos líneas, barra estirada 1.500 px, botón grupal sin monto y sin fecha de pago**
   - **Pantalla:** Nómina PC (`w-nomina.png`).
   - **Qué se ve:** Abajo, en `Lo pagado, quincena a quincena`, `1 operario` se rompe en una columnita estrecha (`1` arriba, `operario` abajo) contra el borde derecho, mientras la barra negra se estira por casi todo el monitor separando el título del monto. Arriba, el botón `Pagar a los 4 que faltan` no muestra el total (`$ 8.550.000`), y en las 4 tarjetas pendientes falta la fecha de corte de la quincena.
   - **Arreglo:** Añadir `whitespace-nowrap` a `1 operario` y acotar el ancho de la barra del histórico (o acomodarlo en columna lateral junto a los operarios), escribir `Pagar a los 4 ($ 8.550.000)` en el botón amarillo y mostrar `Vence 31 dic` junto a `Falta pagar`.

10. **Encabezados corridos y mora sin rojo en Clientes, y orden/altura mejorables en Cotizar**
    - **Pantalla:** Clientes PC (`w-clientes.png`) y Cotizar PC (`w-cotizar.png`).
    - **Qué se ve:** En `w-clientes.png`, los encabezados `Facturado` y `Falta` de `Historial de servicios` están alineados a la izquierda mientras las cifras van a la derecha; además los 3 clientes con facturas vencidas hace 8 a 24 días solo muestran `Debe` en amarillo (sin distinguir mora vencida) y mezclan `$ 33,5 M` con `$ 21.400.000` en la misma tarjeta. En `w-cotizar.png`, `En taller` sale en la primera fila antes que máquinas `Disponible`, sin filtro de disponibilidad, y la segunda fila corta sus precios en 1920×1080 mientras la columna derecha queda vacía debajo de una cotización.
    - **Arreglo:** Alinear a la derecha los encabezados `Facturado` y `Falta`, marcar en rojo `Vencida` en clientes con mora y unificar montos en Clientes; en Cotizar, ordenar `Disponible` primero con chip `Disponibles 3 / Todas 8` y bajar ~40 px el alto de la foto para que quepan las 8 tarifas en 1080p.
