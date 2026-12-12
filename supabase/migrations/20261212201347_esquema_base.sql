-- EXCAVAL · Esquema base (Fase 2). Ver docs/DATOS.md.
-- Idea central (D-004): una OBLIGACIÓN es lo que alguien debe; un MOVIMIENTO
-- (settlement) es plata que de verdad se movió. Saldo, estado y mora se calculan.
-- Las escrituras NO van directo desde el cliente: pasan por funciones (ver
-- 20261212201517_funciones.sql). Aquí `authenticated` solo puede leer.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- ── Tipos ────────────────────────────────────────────────────────────────
create type public.app_role as enum ('owner', 'secretary', 'accountant');
create type public.obligation_direction as enum ('receivable', 'payable');
create type public.party_kind as enum ('client', 'supplier', 'worker', 'other');
create type public.expense_category as enum (
  'REPUESTO', 'REPARACION', 'COMBUSTIBLE', 'SUELDO', 'PARQUEADERO',
  'CUOTA_CREDITO', 'SEGURO_SOAT', 'ARRIENDO', 'SERVICIOS', 'IMPUESTO', 'OTRO'
);
create type public.machine_status as enum ('WORKING', 'AVAILABLE', 'MAINTENANCE');
create type public.payment_method as enum ('efectivo', 'transferencia', 'otro');

-- ── Empresa y personas ──────────────────────────────────────────────────
create table public.organizations (
  id                     uuid primary key default gen_random_uuid(),
  name                   text not null,
  opening_cash_cop       bigint,
  opening_cash_on        date,
  -- D-014: 0 = todo pago anotado por la secretaria lo revisa un socio; null = sin revisión.
  approval_threshold_cop bigint default 0 check (approval_threshold_cop >= 0),
  created_at             timestamptz not null default now()
);

create table public.memberships (
  org_id       uuid not null references public.organizations (id) on delete cascade,
  user_id      uuid not null references auth.users (id) on delete cascade,
  role         public.app_role not null,
  display_name text not null,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  primary key (org_id, user_id)
);
create index memberships_user_idx on public.memberships (user_id) where active;

create table public.parties (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations (id) on delete cascade,
  kind               public.party_kind not null,
  name               text not null check (length(trim(name)) > 0),
  tax_id             text,
  phone              text,
  contact_name       text,
  -- Solo operarios (kind = 'worker'):
  job_title          text,
  payroll_amount_cop bigint check (payroll_amount_cop > 0),
  active             boolean not null default true,
  created_at         timestamptz not null default now()
);
create index parties_org_kind_idx on public.parties (org_id, kind);

-- ── Flota ────────────────────────────────────────────────────────────────
create table public.machines (
  id                 uuid primary key default gen_random_uuid(),
  org_id             uuid not null references public.organizations (id) on delete cascade,
  code               text not null,           -- placa visible: 'EX-01'
  name               text not null,
  type               text not null,
  status             public.machine_status not null default 'AVAILABLE',
  assigned_party_id  uuid references public.parties (id),
  location           text not null default '',
  meter_reading      numeric(12, 1),
  meter_unit         text not null default 'h' check (meter_unit in ('h', 'km')),
  specs              jsonb not null default '[]'::jsonb,
  photo_key          text,                    -- ruta en el bucket privado 'maquinas'
  suggested_rate_cop bigint not null default 0 check (suggested_rate_cop >= 0),
  public_description text not null default '',
  sort_order         integer not null default 0,
  status_since       timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  updated_by         uuid references auth.users (id),
  unique (org_id, code)
);
create index machines_assigned_party_idx on public.machines (assigned_party_id);
create index machines_updated_by_idx on public.machines (updated_by);

create table public.machine_status_log (
  id         bigint generated always as identity primary key,
  org_id     uuid not null references public.organizations (id) on delete cascade,
  machine_id uuid not null references public.machines (id) on delete cascade,
  status     public.machine_status not null,
  location   text,
  party_id   uuid references public.parties (id),
  changed_by uuid references auth.users (id),
  changed_at timestamptz not null default now()
);
create index machine_status_log_machine_idx on public.machine_status_log (machine_id, changed_at desc);
create index machine_status_log_org_idx on public.machine_status_log (org_id);
create index machine_status_log_party_idx on public.machine_status_log (party_id);
create index machine_status_log_changed_by_idx on public.machine_status_log (changed_by);

-- ── Plata: obligaciones y movimientos ───────────────────────────────────
create table public.obligations (
  id                uuid primary key default gen_random_uuid(),
  org_id            uuid not null references public.organizations (id) on delete cascade,
  direction         public.obligation_direction not null,
  party_id          uuid references public.parties (id),
  machine_id        uuid references public.machines (id),
  category          public.expense_category,
  concept           text not null check (length(trim(concept)) > 0),
  reference         text,                    -- número del papel: 'FAC-0182'
  amount_cop        bigint not null check (amount_cop > 0),
  issued_on         date not null,
  due_on            date not null,
  payroll_period    daterange,
  paper_support     boolean not null default false,  -- hay factura o recibo en papel
  created_by        uuid not null references auth.users (id),
  created_at        timestamptz not null default now(),
  voided_at         timestamptz,
  voided_by         uuid references auth.users (id),
  void_reason       text,
  check (direction = 'payable' or party_id is not null),     -- toda cuenta por cobrar tiene cliente
  check (direction = 'receivable' or category is not null),  -- todo pago tiene categoría
  check (due_on >= issued_on),
  check ((voided_at is null) = (voided_by is null)),
  check (payroll_period is null or (category = 'SUELDO' and party_id is not null))
);
create index obligations_org_dir_idx on public.obligations (org_id, direction, issued_on desc) where voided_at is null;
create index obligations_party_idx on public.obligations (party_id);
create index obligations_machine_idx on public.obligations (machine_id);
create index obligations_created_by_idx on public.obligations (created_by);
create index obligations_voided_by_idx on public.obligations (voided_by);
-- Un número de factura no se repite (las anuladas no cuentan).
create unique index obligations_reference_uq on public.obligations (org_id, direction, reference)
  where reference is not null and voided_at is null;
-- Una quincena se le paga una sola vez a cada operario.
create unique index obligations_payroll_uq on public.obligations (org_id, party_id, payroll_period)
  where payroll_period is not null and voided_at is null;

create table public.settlements (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations (id) on delete cascade,
  obligation_id uuid not null references public.obligations (id),
  amount_cop    bigint not null check (amount_cop > 0),
  occurred_on   date not null,
  method        public.payment_method not null default 'transferencia',
  note          text,
  recorded_by   uuid not null references auth.users (id),
  created_at    timestamptz not null default now(),
  request_id    uuid not null,               -- idempotencia: el mismo envío no se anota dos veces
  reverses_id   uuid references public.settlements (id),
  -- D-014: pago ya hecho que un socio debe revisar.
  needs_review  boolean not null default false,
  reviewed_by   uuid references auth.users (id),
  reviewed_at   timestamptz,
  unique (org_id, request_id),
  unique (reverses_id),                       -- un movimiento se reversa una sola vez
  check (reverses_id is null or reverses_id <> id)
);
create index settlements_obligation_idx on public.settlements (obligation_id);
create index settlements_org_date_idx on public.settlements (org_id, occurred_on desc);
create index settlements_recorded_by_idx on public.settlements (recorded_by);
create index settlements_reviewed_by_idx on public.settlements (reviewed_by);
create index settlements_review_idx on public.settlements (org_id) where needs_review and reviewed_at is null;

create table public.void_requests (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations (id) on delete cascade,
  entity       text not null check (entity in ('obligation', 'settlement')),
  entity_id    uuid not null,
  reason       text not null check (length(trim(reason)) > 0),
  requested_by uuid not null references auth.users (id),
  requested_at timestamptz not null default now(),
  decided_by   uuid references auth.users (id),
  decided_at   timestamptz,
  decision     text check (decision in ('approved', 'rejected')),
  check ((decision is null) = (decided_at is null))
);
create index void_requests_open_idx on public.void_requests (org_id) where decided_at is null;
create index void_requests_requested_by_idx on public.void_requests (requested_by);
create index void_requests_decided_by_idx on public.void_requests (decided_by);
create unique index void_requests_one_open_uq on public.void_requests (entity, entity_id) where decided_at is null;

create table public.attachments (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations (id) on delete cascade,
  obligation_id uuid references public.obligations (id),
  settlement_id uuid references public.settlements (id),
  object_key    text not null unique,
  mime_type     text not null,
  size_bytes    integer not null check (size_bytes > 0 and size_bytes <= 10485760),
  uploaded_by   uuid not null references auth.users (id),
  created_at    timestamptz not null default now(),
  check (num_nonnulls(obligation_id, settlement_id) = 1)
);
create index attachments_org_idx on public.attachments (org_id);
create index attachments_obligation_idx on public.attachments (obligation_id);
create index attachments_settlement_idx on public.attachments (settlement_id);
create index attachments_uploaded_by_idx on public.attachments (uploaded_by);

-- ── Taller, cotizaciones, cierres, auditoría ────────────────────────────
create table public.maintenance_records (
  id             uuid primary key default gen_random_uuid(),
  org_id         uuid not null references public.organizations (id) on delete cascade,
  machine_id     uuid not null references public.machines (id),
  obligation_id  uuid references public.obligations (id),
  reason         text not null check (length(trim(reason)) > 0),
  started_on     date not null,
  estimated_days integer not null check (estimated_days between 1 and 365),
  finished_on    date,
  created_by     uuid not null references auth.users (id),
  created_at     timestamptz not null default now()
);
create index maintenance_records_org_idx on public.maintenance_records (org_id, started_on desc);
create index maintenance_records_machine_idx on public.maintenance_records (machine_id);
create index maintenance_records_obligation_idx on public.maintenance_records (obligation_id);
create index maintenance_records_created_by_idx on public.maintenance_records (created_by);

create table public.quotes (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations (id) on delete cascade,
  machine_id    uuid not null references public.machines (id),
  party_id      uuid references public.parties (id),
  customer_name text not null default '',
  hours         numeric(10, 2) not null check (hours > 0),
  rate_cop      bigint not null check (rate_cop > 0),
  quoted_on     date not null,
  created_by    uuid not null references auth.users (id),
  created_at    timestamptz not null default now()
);
create index quotes_org_idx on public.quotes (org_id, quoted_on desc);
create index quotes_machine_idx on public.quotes (machine_id);
create index quotes_party_idx on public.quotes (party_id);
create index quotes_created_by_idx on public.quotes (created_by);

create table public.monthly_closures (
  org_id        uuid not null references public.organizations (id) on delete cascade,
  month_start   date not null check (extract(day from month_start) = 1),
  closed_by     uuid not null references auth.users (id),
  closed_at     timestamptz not null default now(),
  reopened_by   uuid references auth.users (id),
  reopened_at   timestamptz,
  reopen_reason text,
  primary key (org_id, month_start)
);
create index monthly_closures_closed_by_idx on public.monthly_closures (closed_by);
create index monthly_closures_reopened_by_idx on public.monthly_closures (reopened_by);

create table public.audit_events (
  id          bigint generated always as identity primary key,
  org_id      uuid not null references public.organizations (id) on delete cascade,
  actor_id    uuid references auth.users (id),
  entity      text not null,
  entity_id   text not null,
  action      text not null,
  before      jsonb,
  after       jsonb,
  reason      text,
  occurred_at timestamptz not null default now()
);
create index audit_events_org_idx on public.audit_events (org_id, occurred_at desc);
create index audit_events_entity_idx on public.audit_events (entity, entity_id);
create index audit_events_actor_idx on public.audit_events (actor_id);

-- ── Saldos (lo que consume la interfaz) ─────────────────────────────────
-- Un reverso resta lo que sumó el movimiento original.
create view public.obligation_balances with (security_invoker = true) as
select o.org_id,
       o.id,
       o.direction,
       o.amount_cop,
       coalesce(sum(case when s.reverses_id is null then s.amount_cop else -s.amount_cop end), 0)::bigint as paid_cop,
       (o.amount_cop - coalesce(sum(case when s.reverses_id is null then s.amount_cop else -s.amount_cop end), 0))::bigint as balance_cop
from public.obligations o
left join public.settlements s on s.obligation_id = o.id
where o.voided_at is null
group by o.id;

-- ── Permisos: leer sí, escribir solo por funciones ──────────────────────
-- Empresas de las que el usuario actual es miembro activo. Security definer para
-- no caer en recursión con la política de memberships; la política la usa como
-- `org_id in (select …)`, que Postgres evalúa una sola vez por consulta.
create function private.member_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.org_id from public.memberships m
  where m.user_id = (select auth.uid()) and m.active;
$$;
revoke all on function private.member_org_ids() from public;
grant usage on schema private to authenticated;
grant execute on function private.member_org_ids() to authenticated;

do $$
declare
  t text;
begin
  foreach t in array array[
    'organizations', 'memberships', 'parties', 'machines', 'machine_status_log',
    'obligations', 'settlements', 'void_requests', 'attachments',
    'maintenance_records', 'quotes', 'monthly_closures', 'audit_events'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select on public.%I to authenticated', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (%s in (select private.member_org_ids()))',
      t || '_read_members', t, case when t = 'organizations' then 'id' else 'org_id' end
    );
  end loop;
end $$;

revoke all on public.obligation_balances from anon, authenticated;
grant select on public.obligation_balances to authenticated;
