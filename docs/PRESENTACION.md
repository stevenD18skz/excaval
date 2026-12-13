# EXCAVAL · Presentación de la aplicación

**EXCAVAL es la oficina de la empresa en el celular.** Muestra qué se debe cobrar, qué hay que pagar, cuánto deja cada máquina y qué está pasando en la obra, sin cuadernos ni hojas de Excel.

Funciona en cualquier celular Android y en el computador. Se instala como una app desde el navegador.

## Qué hace hoy

**1. El Inicio dice qué atender hoy**
- Cuánto le deben a la empresa y cuánto debe pagar esta semana.
- "Para atender": facturas vencidas, pagos por aprobar y documentos de máquinas que vencen, en orden de urgencia.
- Cuánta plata entró y salió en el mes, y en qué se fue.

**2. Cobros**
- Facturas por cliente con su vencimiento, abonos y pago total.
- Botón para cobrar por WhatsApp con el mensaje ya escrito. Queda registrado quién le escribió y cuándo.

**3. Pagos y gastos**
- Gastos con foto del recibo, cuentas por pagar y pagos que se repiten (parqueadero, leasing, nómina).
- Lo que anota la secretaria espera el visto bueno de un socio. Un socio puede rechazarlo explicando el motivo.
- Nómina por quincena.

**4. Máquinas**
- El estado de cada máquina con un semáforo: trabajando, disponible o en taller.
- **Cuánto deja cada máquina por hora** de trabajo, según el horómetro. Hay un ranking para comparar las máquinas, con las volquetas aparte (por km).
- **Documentos con vencimiento** (SOAT, técnico-mecánica, póliza) que avisan con 30 y 7 días de anticipación.
- Cotizador de trabajos.

**5. Operarios**
- Tienen una pantalla propia y muy sencilla con tres botones: anotar horómetro, anotar tanqueo con foto del recibo y reportar una novedad (falla, daño o accidente) con foto.
- **No ven nada de la plata de la empresa.**
- Un accidente o una máquina parada avisa al celular de los socios en ese momento.

**6. Avisos en el celular**
- Todos los días a las 6 a. m., cada persona recibe en su celular el resumen de lo que debe atender.

**7. Para el contador**
- El resumen del mes, que se puede imprimir o guardar en PDF.
- Descarga a Excel y un ZIP con todos los soportes del mes.
- El cierre de mes: los socios bloquean los cambios de un mes ya revisado.

**8. Seguridad**
- Cada persona entra con su correo y su contraseña, y solo ve lo que le corresponde a su rol: socio, secretaria, contador u operario.
- No se borra nada a escondidas: todo cambio queda registrado, y lo recién anotado se puede deshacer en un toque.

## Usuarios de prueba
| Rol | Correo |
|---|---|
| Socio | socio.prueba@excaval.test |
| Secretaria | secretaria.prueba@excaval.test |
| Contador | contador.prueba@excaval.test |
| Operario (máquina EX-01) | operario.prueba@excaval.test |

Las contraseñas no se guardan en el repositorio. Están en el archivo `.env.local` del computador de desarrollo.

Los datos que se ven (clientes, facturas, máquinas, lecturas) son **de demostración**. Se borran antes de cargar los datos reales.

## Lo que viene
- Avisos por WhatsApp Business. El cliente necesita un número dedicado y una cuenta de Meta Business verificada.
- Elegir cualquier mes en "lo que deja por hora".
- Versión para iPhone, si llegan usuarios con iPhone.
