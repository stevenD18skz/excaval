# Auditoría técnica y de datos — Codex (ronda 1, dic 2026)

> Informe original, sin editar. Las decisiones tomadas a partir de él están en [../DECISIONES.md](../DECISIONES.md).

## 1. **Diagnóstico técnico**

| Riesgo | Hallazgo |
|---|---|
| Persistencia | `excaval-demo` usa **`sessionStorage`**. Los cambios sobreviven a una recarga en la misma pestaña, pero pueden perderse al cerrarla. Cada pestaña o dispositivo puede tener saldos distintos. El panel monta datos de prueba antes de rehidratar, y «Reiniciar demo» sustituye los registros locales. [store.ts](../../src/lib/excaval/store.ts:256) · [store-hydrator.tsx](../../src/components/layout/store-hydrator.tsx:11) |
| Fechas | Altas y abonos usan `26 jul` fijo. `due` mezcla vencimiento, fecha de pago y texto de mora. `dayOf` ordena solo por día del mes y la mora depende de un booleano, así que el orden falla entre meses y las cuentas no se vencen por el paso del tiempo. [store.ts](../../src/lib/excaval/store.ts:23) · [types.ts](../../src/lib/excaval/types.ts:17) · [aggregates.ts](../../src/lib/excaval/aggregates.ts:38) |
| Dinero | Los montos son `number`. El formulario convierte con `parseInt`, y el formateador redondea. Sin validar enteros seguros ni fijar límites, se puede perder precisión o mostrar un importe distinto del registrado. [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx:22) · [money.ts](../../src/lib/excaval/money.ts:1) |
| Cálculos | «Marcar pagada» cambia el estado sin crear un cobro. `invoiceRemaining` fuerza el saldo a cero y `cobrado = ingresos - pendiente` lo cuenta como dinero recibido. El tablero suma todo sin filtrar por periodo, etiqueta el resultado como julio y añade meses ficticios. El margen por máquina usa facturación y solo gastos atribuidos. [store.ts](../../src/lib/excaval/store.ts:96) · [aggregates.ts](../../src/lib/excaval/aggregates.ts:19) · [periodos](../../src/lib/excaval/aggregates.ts:63) · [máquinas](../../src/lib/excaval/aggregates.ts:166) |
| Auth | La cuenta demo tiene credenciales fijas y una identidad compartida. La sesión verifica firma y expiración, carece de roles y usa un secreto de respaldo incluso en producción si falta `AUTH_SECRET`. El panel comprueba la sesión, pero esa identidad no está vinculada a Supabase Auth. [provider.ts](../../src/lib/auth/provider.ts:46) · [token.ts](../../src/lib/auth/token.ts:28) · [dal.ts](../../src/lib/auth/dal.ts:13) |
| Validación | El formulario limita el abono al saldo, pero el store no repite la comprobación y devuelve un objeto de éxito incluso si la factura no existe. Los IDs dependen del tamaño del arreglo. Mantenimiento registra el gasto por separado y el botón de foto del recibo solo cambia un booleano. [abono-form.tsx](../../src/components/features/invoices/abono-form.tsx:29) · [store.ts](../../src/lib/excaval/store.ts:131) · [mantenimiento](../../src/lib/excaval/store.ts:199) · [expense-form.tsx](../../src/components/features/expenses/expense-form.tsx:194) |

## 2. **Funciones faltantes críticas**

| MoSCoW | Entrega |
|---|---|
| **Debe** | **Por cobrar y por pagar.** Dar de alta facturas y obligaciones con tercero, vencimiento, responsable y saldo. Incluir proveedores, cuotas, seguros y nómina por operario y periodo. Registrar pagos parciales y mostrar «Vencido», «Hoy» y «Esta semana» en Inicio. |
| **Debe** | **Alertas aunque la app esté cerrada.** Aviso al responsable antes del vencimiento, el día que vence y resumen de atrasos al dueño. Empezar con bandeja y correo, con deduplicación, reintentos y cancelación al liquidar o anular. |
| **Debe** | **Roles, auditoría y soportes.** Secretaria registra y adjunta. Dueño aprueba desembolsos pendientes y autoriza correcciones. Contador consulta y exporta. Registrar quién hizo qué, cuándo y por qué. Admitir foto o PDF y dejar «Sin soporte» visible mientras falte. |
| **Debería** | **Cierre mensual y exportación.** Conciliar cobros, pagos y saldos, bloquear registros retroactivos al cerrar y auditar reaperturas. Exportar CSV por periodo con valores exactos, referencias, anulaciones e índice de soportes descargables. |
| **Podría** | Generar obligaciones recurrentes y enviar avisos por WhatsApp. |
| **No ahora** | Emitir facturas electrónicas, ejecutar pagos bancarios o llevar contabilidad formal. |

## 3. **Esquema Supabase propuesto**

Una empresa con cuentas individuales. `org_id uuid` delimita el acceso. Las entidades operativas usan clave `(org_id, id)` con `id uuid` generado en servidor y FKs compuestas. Fechas de negocio en `date`, eventos en `timestamptz` y vencimientos calculados en `America/Bogota`. Propongo `bigint` en pesos enteros COP y transporte como texto para conservar precisión.

| Tabla | Columnas principales |
|---|---|
| `organizations`, `memberships` | Organización `id uuid`, `name text`. Membresía PK `(org_id, user_id)`, `user_id uuid → auth.users`, `role app_role`, `active boolean`. |
| `parties`, `machines` | Tercero `name text`, `tax_id text`, `phone text`, `kind party_kind`. Máquina `code text` único por empresa, `name text`, `status machine_status`, `assigned_party_id uuid?`, `location text`, `specs jsonb`. |
| `obligations` | `direction receivable/payable`, `party_id uuid`, `machine_id uuid?`, `responsible_id uuid → memberships`, `reference text?`, `concept text`, `category expense_category?`, `amount_cop bigint`, `document_on date`, `due_on date`, `payroll_period daterange?`, `approved_by uuid?`, `approved_at timestamptz?`, `voided_at timestamptz?`. |
| `settlements` | `obligation_id uuid`, `amount_cop bigint`, `occurred_on date`, `recorded_by uuid → memberships`, `request_id uuid`, `reverses_id uuid?` hacia el movimiento original. |
| `attachments`, `reminders` | Soporte con `obligation_id uuid?` o `settlement_id uuid?` exactamente uno, `object_key text` único, `mime_type text`, `uploaded_by uuid`, `created_at timestamptz`. Aviso con `obligation_id uuid`, `recipient_id uuid`, `scheduled_at timestamptz`, `channel reminder_channel`, `state reminder_state`, `attempts smallint`, `sent_at timestamptz?`. Unicidad por obligación, destinatario, canal y fecha programada. |
| `monthly_closures`, `audit_events` | Cierre PK `(org_id, month_start date)`, `closed_at timestamptz`, `closed_by uuid`. Auditoría de solo inserción con `actor_id uuid?`, `entity text`, `entity_id uuid`, `action text`, `before jsonb`, `after jsonb`, `reason text?`, `occurred_at timestamptz`. |
| `maintenance_records`, `quotes` | Mantenimiento con `machine_id uuid`, `obligation_id uuid?`, `reason text`, `started_on date`, `estimated_days integer`, `status maintenance_status`. Cotización con `machine_id uuid`, `party_id uuid?`, `customer_name text`, `hours numeric(10,2)`, `rate_cop bigint`, `quoted_on date`. |

Enums adicionales `party_kind` con `client`, `supplier`, `worker`, `other`. `expense_category`, `machine_status` y `maintenance_status` conservan los valores del dominio actual. `reminder_channel` usa `in_app`, `email` y `reminder_state` usa `pending`, `sent`, `failed`, `cancelled`.

**SQL de referencia parcial, sin ejecutar.** La política presupone que `memberships` permite al usuario leer su propia membresía y que su administración pasa por una operación autorizada del dueño.

```sql
create type public.app_role as enum ('owner', 'secretary', 'accountant');
create type public.obligation_direction as enum ('receivable', 'payable');

alter table public.settlements
  add foreign key (org_id, obligation_id) references public.obligations (org_id, id),
  add check (amount_cop > 0),
  add unique (org_id, request_id),
  add unique (org_id, reverses_id);

alter table public.obligations enable row level security;
revoke all on public.obligations from anon, authenticated;
grant select on public.obligations to authenticated;

create policy obligations_read on public.obligations
for select to authenticated using (
  exists (
    select 1 from public.memberships m
    where m.org_id = obligations.org_id
      and m.user_id = (select auth.uid()) and m.active
  )
);
```

- **RLS y escrituras.** Activar RLS en todas las tablas expuestas y conceder acceso explícito por tabla. Los tres roles leen cuentas de su empresa. Dueño y secretaria registran por operaciones de servidor que validan identidad y rol. El dueño gestiona miembros, aprueba, autoriza reversos y cierra o reabre. El contador tiene lectura y exportación. Los avisos personales se leen por destinatario o dueño. Las tablas financieras y el historial quedan sin escritura directa del cliente. [RLS de Supabase](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Permisos de la Data API](https://supabase.com/changelog/45329-breaking-change-tables-not-exposed-to-data-and-graphql-api-automatically)
- **Consistencia.** Registrar pago, auditoría y actualización de avisos en una transacción. Bloquear la obligación para comprobar el saldo y serializar el cierre con las escrituras del periodo. Validar que cada reverso corresponda a un movimiento original de la misma obligación. Derivar saldo, estado y mora. Un gasto pagado al instante crea obligación y pago juntos. Un mantenimiento pendiente crea una obligación y afecta caja cuando se paga. [Bloqueos de PostgreSQL](https://www.postgresql.org/docs/current/explicit-locking.html)
- **Storage.** Buckets privados `financial-supports` y `machine-photos`, con rutas `org_id/uuid`. Autorizar carga y descarga por membresía y acceso al registro vinculado. Usar URLs firmadas breves, límites de tamaño y tipos permitidos. [Control de acceso de Storage](https://supabase.com/docs/guides/storage/security/access-control)

## 4. **Plan de migración**

1. **Preparar identidad y preservar datos.** Sustituir la sesión propia en login, DAL, Proxy y logout. Probar Auth y RLS por rol. Antes del corte, exportar `excaval-demo` de cada pestaña que contenga registros reales y buscar claves de `localStorage` si hubo versiones anteriores. [Supabase Auth para Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client?queryGroups=framework&framework=nextjs)
2. **Mantener los selectores de Zustand.** Reemplazar la hidratación local por una lectura autenticada y un adaptador al modelo visual actual. Mantener Zustand para filtros, paneles y datos en memoria. Cambiar las acciones a asincrónicas y confirmar guardado tras la respuesta del servidor. Mostrar pendiente o error si falla la señal.
3. **Importar y conciliar.** Separar el seed de los registros reales, deduplicar por importación y revisar con el dueño fechas incompletas, montos y facturas marcadas pagadas sin abonos. Registrar cobros históricos solo con evidencia. Comparar conteos y saldos por tercero antes del corte.
4. **Cambiar la fuente de verdad.** Habilitar escrituras remotas y retirar `persist` financiero y `resetDemo` del panel real. Validar concurrencia, reintentos y roles; luego activar alertas, soportes y cierre sobre los mismos datos. [Supabase Cron](https://supabase.com/docs/guides/cron)

## 5. **Desacuerdos o alertas**

- **Gerencia como usuario único.** Contradice el flujo confirmado de registro, aprobación y consulta. Mantendría una interfaz común con acciones según el rol. [README.md](../../README.md:3) · [PRODUCTO.md](../../docs/PRODUCTO.md:40)
- **Una tabla de transacciones con `PAID|PENDING`.** Mezcla el documento con el movimiento de caja y deja sin representación clara los abonos, pagos parciales y reversos. Modelaría ambas cosas desde el inicio. [README.md](../../README.md:34)
- **«Cuánta plata hay» y «ganancia neta».** Para mostrar dinero disponible hacen falta saldos iniciales y conciliación. Con los datos previstos mostraría facturado, cobrado, pagado y flujo neto por periodo. Por máquina, mostraría margen directo y cuánto gasto quedó sin asignar. [PRODUCTO.md](../../docs/PRODUCTO.md:36) · [aggregates.ts](../../src/lib/excaval/aggregates.ts:76)
- **Medir éxito por aperturas.** La alerta debería permitir actuar incluso si el dueño rara vez entra. Priorizaría obligaciones vencidas sin gestión y el tiempo desde el aviso hasta la acción. [PRODUCTO.md](../../docs/PRODUCTO.md:92)