# EXCAVAL — Modelo de datos y plan Supabase

> **Estado: ejecutado en la base de desarrollo (Fase 2, dic 2026).** El esquema vive en `supabase/migrations/`; las diferencias con este diseño están en [DECISIONES.md](./DECISIONES.md) D-024 a D-027. Fase 3: se agregaron `recurrences` (pagos que se repiten), la aprobación de lo que anota la secretaria (`needs_approval`, `approved_by/at`, `rejected`) y la idempotencia de cuentas (`request_id`); ver D-030 a D-032. Los recordatorios con la app cerrada (§7) llegan en la Fase 4.
> Propuesta base de Codex, revisada por Claude y por los dos agentes en la ronda 2. Decisiones en [DECISIONES.md](./DECISIONES.md) (D-004, D-007, D-008, D-014, D-018).

---

## 1. Por qué hay que cambiar el modelo (no solo "conectar Supabase")

El prototipo actual tiene errores de fondo que, en una app de plata, **producen cifras falsas**:

| Problema | Dónde | Consecuencia |
|---|---|---|
| Los datos viven en `sessionStorage` | `src/lib/excaval/store.ts:265` | Se borran al cerrar la pestaña. Cada pestaña o celular tiene su propia "contabilidad". |
| "Marcar pagada" cambia el estado sin registrar un pago | `store.ts:96`, `aggregates.ts:19` | El tablero cuenta como cobrado dinero que nunca entró. |
| Fechas como texto (`"26 jul"`, `"Vence 28 jul"`), fecha "hoy" fija | `types.ts:17`, `store.ts:23` | Nada vence con el paso del tiempo; el orden falla entre meses. |
| Historial de feb–jun inventado y "julio" fijo | `aggregates.ts:63` | El gráfico del Inicio no refleja la realidad. |
| Totales sin filtrar por periodo | `aggregates.ts` `computeAggregates` | "Ganancia del mes" es en realidad la suma de todo. |
| IDs por largo del arreglo (`ABO-${1000 + length}`) | `store.ts` | Colisiones al borrar o al usar dos dispositivos. |
| Credenciales fijas y secreto de respaldo | `auth/provider.ts:46`, `auth/token.ts:29` | Si falta `AUTH_SECRET` en producción, cualquiera puede firmar una sesión. |
| Sin roles | `auth/` | No se distingue dueño, secretaria y contador. |

## 2. La idea central: documento ≠ movimiento de plata

El README actual propone una sola tabla `transactions` con `status PAID|PENDING`. **Se descarta** (D-004): mezcla "lo que se debe" con "lo que se movió" y no representa abonos, pagos parciales ni correcciones.

```
Obligación (lo que alguien debe)          Movimiento (plata que se movió)
─────────────────────────────────         ──────────────────────────────
direction: me deben | debo pagar   1 ── N  abono / pago / reverso
monto total, vence el, tercero             monto, fecha, quién lo anotó
```

- **Saldo, estado y mora se calculan**, no se guardan: `saldo = monto − Σ movimientos`; `vencida = saldo > 0 y vence_el < hoy (America/Bogota)`.
- **Un gasto de contado** (pagué el ACPM ahora) = obligación + movimiento creados juntos. La interfaz lo muestra como un solo paso.
- **Nada se borra:** una corrección es un movimiento de reverso o una anulación (`voided_at` + motivo). Todo queda en `audit_events`.

## 3. Convenciones

- Pesos colombianos **enteros** en `bigint` (`amount_cop`). En TypeScript se transportan como `number` validado con `Number.isSafeInteger` (hasta $ 9.007 billones: suficiente) o `string` si se exporta.
- Fechas de negocio en `date`; eventos en `timestamptz`; "hoy" se calcula en `America/Bogota`.
- `id uuid default gen_random_uuid()`, generado en servidor. El número visible de factura es `reference text` (lo que diga el papel).
- `org_id` en toda tabla aunque hoy haya una sola empresa: cuesta poco y simplifica RLS.
- Tablas en inglés (como los tipos del código); la interfaz en español.

## 4. Tablas

| Tabla | Para qué | Columnas clave |
|---|---|---|
| `organizations` | La empresa | `name`, `opening_cash_cop`, `opening_cash_on` (saldo inicial opcional, D-007), `approval_threshold_cop` (default **0** = todo pago de la secretaria requiere aprobación de un socio, D-014; null = desactivada) |
| `memberships` | Quién entra y con qué rol | PK `(org_id, user_id)`, `role app_role`, `display_name`, `active` |
| `parties` | Clientes, proveedores, operarios, otros | `kind party_kind`, `name`, `tax_id`, `phone`, `contact_name` |
| `machines` | Flota | `code` (placa, único por org), `name`, `type`, `status`, `assigned_party_id`, `location`, `meter_reading`, `meter_unit` (h/km), `specs jsonb`, `photo_key`, `suggested_rate_cop`, `public_description` |
| `machine_status_log` | Historial del semáforo | `machine_id`, `status`, `location`, `party_id`, `changed_by`, `changed_at` |
| `obligations` | Lo que se debe, en ambos sentidos | `direction`, `party_id`, `machine_id?`, `category?`, `concept`, `reference?`, `amount_cop`, `issued_on`, `due_on`, `payroll_period daterange?`, `recurrence_id?`, `requires_approval`, `approved_by?`, `approved_at?`, `voided_at?`, `void_reason?`, `created_by` |
| `settlements` | Plata que se movió | `obligation_id`, `amount_cop > 0`, `occurred_on`, `method` (efectivo/transferencia/otro), `note`, `recorded_by`, `request_id` único (idempotencia), `reverses_id?` (FK al movimiento original de la **misma** obligación; un original solo se reversa una vez), `needs_review` (pago ya hecho por encima del tope, D-014) |
| `void_requests` | Solicitudes de anulación de la secretaria | `entity` (obligation/settlement), `entity_id`, `reason`, `requested_by`, `requested_at`, `decided_by?`, `decided_at?`, `decision` (approved/rejected) |
| `recurrences` | Pagos que se repiten (cuota leasing, arriendo, SOAT) | `direction`, `party_id`, `concept`, `amount_cop`, `category`, `machine_id?`, `rule` (quincenal / mensual día N / anual fecha, D-022), `active`. Las cuotas se generan **por calendario** con horizonte de 45 días, sin depender del pago anterior; único `(org_id, recurrence_id, due_on)` en `obligations` (D-008) |
| `attachments` | Fotos/PDF de soportes | `obligation_id?` xor `settlement_id?`, `object_key`, `mime_type`, `size_bytes`, `uploaded_by` |
| `reminders` | Avisos programados | `obligation_id`, `recipient_id`, `channel`, `scheduled_at`, `state`, `attempts`, `sent_at?` · único `(obligation, recipient, channel, scheduled_at)` |
| `maintenance_records` | Paradas de taller | `machine_id`, `obligation_id?`, `reason`, `started_on`, `estimated_days`, `finished_on?` |
| `quotes` | Cotizaciones del simulador | `machine_id`, `party_id?`, `customer_name`, `hours numeric(10,2)`, `rate_cop`, `quoted_on` |
| `monthly_closures` | Cierre de mes | PK `(org_id, month_start)`, `closed_by`, `closed_at`, `reopened_by?`, `reopen_reason?` |
| `audit_events` | Quién hizo qué (solo inserción) | `actor_id`, `entity`, `entity_id`, `action`, `before jsonb`, `after jsonb`, `reason?`, `occurred_at` |

**Enums:**
`app_role` = `owner | secretary | accountant` ·
`obligation_direction` = `receivable | payable` ·
`party_kind` = `client | supplier | worker | other` ·
`expense_category` = `REPUESTO | REPARACION | COMBUSTIBLE | SUELDO | PARQUEADERO | CUOTA_CREDITO | SEGURO_SOAT | ARRIENDO | SERVICIOS | IMPUESTO | OTRO` ·
`machine_status` = `WORKING | AVAILABLE | MAINTENANCE` ·
`reminder_channel` = `in_app | push | email | whatsapp` ·
`reminder_state` = `pending | sent | failed | cancelled`

> `GASOLINA` del prototipo pasa a `COMBUSTIBLE` (las máquinas usan ACPM). Se elimina `PUNTO` (D-013): la empresa no tiene sucursales. Se agregan `PARQUEADERO`, `CUOTA_CREDITO`, `SEGURO_SOAT`, `ARRIENDO`, `SERVICIOS` e `IMPUESTO` porque son justo los pagos recurrentes que hoy se olvidan (D-022).

## 5. Permisos (RLS)

| Acción | Dueño | Secretaria | Contador |
|---|---|---|---|
| Ver todo de su empresa | ✅ | ✅ | ✅ |
| Anotar obligaciones, movimientos, soportes, estado de máquina | ✅ | ✅ | ❌ |
| Aprobar pagos de la secretaria (hoy: **todos**, D-014; cualquiera de los 3 socios, D-021) | ✅ | ❌ | ❌ |
| Anular / reversar | ✅ | Solicita (`void_requests`); "Deshacer" propio dentro de 8 s sí (D-018) | ❌ |
| Cerrar / reabrir mes | ✅ | ❌ | ❌ |
| Exportar | ✅ | ✅ | ✅ |
| Gestionar usuarios | ✅ | ❌ | ❌ |

Reglas:
- RLS activado en **todas** las tablas; `revoke all` a `anon`; lectura por membresía activa.
- **Las escrituras financieras no van directo desde el cliente**: pasan por Server Actions que validan sesión y rol y llaman funciones Postgres (`security definer`) que hacen el trabajo en una sola transacción. Por ejemplo: bloquear la obligación, verificar el saldo, insertar el movimiento, escribir la auditoría y cancelar los recordatorios.
- No se permiten escrituras con fecha dentro de un mes cerrado.

```sql
-- Referencia, NO ejecutar todavía
create type public.app_role as enum ('owner', 'secretary', 'accountant');
create type public.obligation_direction as enum ('receivable', 'payable');

create table public.settlements (
  org_id        uuid not null,
  id            uuid not null default gen_random_uuid(),
  obligation_id uuid not null,
  amount_cop    bigint not null check (amount_cop > 0),
  occurred_on   date not null,
  method        text not null default 'transferencia',
  note          text,
  recorded_by   uuid not null,
  request_id    uuid not null,
  reverses_id   uuid,
  created_at    timestamptz not null default now(),
  primary key (org_id, id),
  foreign key (org_id, obligation_id) references public.obligations (org_id, id),
  unique (org_id, request_id),
  unique (org_id, reverses_id),
  foreign key (org_id, reverses_id) references public.settlements (org_id, id),
  check (reverses_id is null or reverses_id <> id)
  -- que el reverso apunte a la misma obligación se valida en la función de escritura
);

alter table public.settlements enable row level security;
revoke all on public.settlements from anon, authenticated;
grant select on public.settlements to authenticated;

create policy settlements_read on public.settlements
for select to authenticated using (
  exists (
    select 1 from public.memberships m
    where m.org_id = settlements.org_id
      and m.user_id = (select auth.uid())
      and m.active
  )
);

-- Vista de saldos (lo que la UI consume)
create view public.obligation_balances with (security_invoker = true) as
select o.org_id, o.id, o.direction, o.party_id, o.due_on, o.amount_cop,
       o.amount_cop - coalesce(sum(s.amount_cop) filter (where s.reverses_id is null), 0)
                    + coalesce(sum(s.amount_cop) filter (where s.reverses_id is not null), 0) as balance_cop
from public.obligations o
left join public.settlements s on s.org_id = o.org_id and s.obligation_id = o.id
where o.voided_at is null
group by o.org_id, o.id;
```

## 6. Storage

- Buckets **privados** `soportes` (facturas, recibos; foto o PDF) y `maquinas` (fotos de la flota). El catálogo público usa una copia optimizada o URL firmada de larga duración, nunca el bucket abierto.
- Ruta: `{org_id}/{uuid}.{ext}`. Límite 10 MB. Tipos: `image/jpeg`, `image/png`, `image/webp`, `image/heic`, `application/pdf`.
- Comprimir la foto en el celular antes de subir (≤ 1600px, JPEG 0.8): en obra la señal es mala.
- Descarga con URL firmada breve (5 min).

## 7. Recordatorios

- Un trabajo programado diario (Supabase Cron o Vercel Schedules, 6:00 a.m. hora Colombia) genera `reminders` así:
  - **3 días antes**: aviso al responsable.
  - **El día**: aviso al responsable y al dueño.
  - **Vencida**: resumen diario al dueño hasta que se gestione.
- Al saldar o anular una obligación, sus recordatorios pendientes se cancelan **en la misma transacción**.
- Canales por fase: ver D-006.

## 8. Migración desde el prototipo

1. **Auth y roles.** Reemplazar `auth/provider.ts`, `session.ts` y `token.ts` por Supabase Auth (el archivo ya documenta los pasos). Crear `memberships`. Probar las políticas RLS con un usuario de cada rol.
2. **Esquema y vista de saldos.** Migraciones SQL versionadas en `supabase/migrations/`. Generar tipos con `supabase gen types`.
3. **Adaptador.** Mantener los selectores de Zustand para estado de interfaz (filtros, paneles). La lista de datos se lee del servidor (Server Components y Server Actions) y se adapta a los tipos visuales actuales, así la UI se reescribe poco a poco.
4. **Acciones asíncronas.** Cada acción del store pasa a ser un Server Action que confirma tras la respuesta del servidor. La UI muestra "Guardando…", "Guardado" o "No se pudo guardar: reintentar".
5. **Datos reales.** Hoy solo hay datos de ejemplo, así que no hay nada que migrar. Se carga desde cero con saldos iniciales y cartera viva, por ejemplo en una sesión de 1 hora con la secretaria.
6. **Retirar** `persist`, `resetDemo` y `seed-data` del panel real. El seed queda solo para desarrollo.
