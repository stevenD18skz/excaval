-- EXCAVAL · Fase 3: cuentas por pagar con repetición, aprobación de la
-- secretaria (D-014), soportes y pago de quincena completa.

-- ── Repeticiones (D-008, D-022) ─────────────────────────────────────────
create type public.recurrence_frequency as enum ('biweekly', 'monthly', 'yearly');

create table public.recurrences (
  id            uuid primary key default gen_random_uuid(),
  org_id        uuid not null references public.organizations (id) on delete cascade,
  party_id      uuid references public.parties (id),
  machine_id    uuid references public.machines (id),
  category      public.expense_category not null check (category <> 'SUELDO'),
  concept       text not null check (length(trim(concept)) > 0),
  amount_cop    bigint not null check (amount_cop > 0),
  frequency     public.recurrence_frequency not null,
  anchor_on     date not null,              -- primera fecha de pago; define el día
  ends_on       date,
  active        boolean not null default true,
  needs_approval boolean not null default false,
  approved_by   uuid references auth.users (id),
  approved_at   timestamptz,
  created_by    uuid not null references auth.users (id),
  created_at    timestamptz not null default now(),
  check (ends_on is null or ends_on >= anchor_on)
);
create index recurrences_org_idx on public.recurrences (org_id) where active;
create index recurrences_party_idx on public.recurrences (party_id);
create index recurrences_machine_idx on public.recurrences (machine_id);
create index recurrences_created_by_idx on public.recurrences (created_by);
create index recurrences_approved_by_idx on public.recurrences (approved_by);

alter table public.recurrences enable row level security;
revoke all on public.recurrences from anon, authenticated;
grant select on public.recurrences to authenticated;
create policy recurrences_read_members on public.recurrences
for select to authenticated
using (org_id in (select private.member_org_ids()));

-- ── Obligaciones: serie, idempotencia y aprobación ──────────────────────
alter table public.obligations
  add column recurrence_id  uuid references public.recurrences (id),
  add column request_id     uuid,
  -- D-014: algo por pagar que anotó la secretaria espera a un socio.
  add column needs_approval boolean not null default false,
  add column approved_by    uuid references auth.users (id),
  add column approved_at    timestamptz;
create index obligations_recurrence_idx on public.obligations (recurrence_id);
create index obligations_approved_by_idx on public.obligations (approved_by);
create unique index obligations_request_uq on public.obligations (org_id, request_id) where request_id is not null;
-- Una sola cuota por serie y fecha (D-008).
create unique index obligations_recurrence_due_uq on public.obligations (org_id, recurrence_id, due_on)
  where recurrence_id is not null;
create index obligations_approval_idx on public.obligations (org_id)
  where needs_approval and approved_at is null and voided_at is null;

-- ── Fechas de una serie ─────────────────────────────────────────────────
-- Fechas de pago de una serie entre p_from y p_until (inclusive).
create function private.recurrence_dates(
  p_frequency public.recurrence_frequency, p_anchor date, p_from date, p_until date
)
returns setof date
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_day int := extract(day from p_anchor)::int;
  v_month date;
  v_a int;
  v_last int;
  v_d date;
  k int;
begin
  if p_frequency = 'monthly' then
    for k in 0..600 loop
      v_d := (p_anchor + make_interval(months => k))::date;
      exit when v_d > p_until;
      if v_d >= p_from then return next v_d; end if;
    end loop;
  elsif p_frequency = 'yearly' then
    for k in 0..100 loop
      v_d := (p_anchor + make_interval(years => k))::date;
      exit when v_d > p_until;
      if v_d >= p_from then return next v_d; end if;
    end loop;
  else
    -- Quincenal: dos fechas al mes, separadas 15 días (ej. 5 y 20; 15 y 30).
    v_a := case when v_day > 15 then v_day - 15 else v_day end;
    v_month := date_trunc('month', p_anchor)::date;
    while v_month <= p_until loop
      v_last := extract(day from (v_month + interval '1 month - 1 day'))::int;
      v_d := v_month + (least(v_a, v_last) - 1);
      if v_d >= p_anchor and v_d >= p_from and v_d <= p_until then return next v_d; end if;
      v_d := v_month + (least(v_a + 15, v_last) - 1);
      if v_d >= p_anchor and v_d >= p_from and v_d <= p_until then return next v_d; end if;
      v_month := (v_month + interval '1 month')::date;
    end loop;
  end if;
end;
$$;

-- Genera las cuotas de las series activas hasta 45 días adelante (D-008). No
-- depende de que la anterior esté pagada. Idempotente: la llave única evita
-- duplicados. La Fase 4 la llamará cada mañana; hoy la llama el panel al abrir.
create function private.generate_installments(p_org uuid)
returns integer
language plpgsql
set search_path = ''
as $$
declare
  v_until date := private.today_co() + 45;
  v_r public.recurrences;
  v_d date;
  v_count integer := 0;
  v_closed boolean;
begin
  for v_r in
    select * from public.recurrences r where r.org_id = p_org and r.active
  loop
    for v_d in
      select * from private.recurrence_dates(v_r.frequency, v_r.anchor_on, v_r.anchor_on,
                                             least(v_until, coalesce(v_r.ends_on, v_until)))
    loop
      -- Meses cerrados no reciben cuotas nuevas.
      select exists (
        select 1 from public.monthly_closures c
        where c.org_id = p_org and c.month_start = date_trunc('month', v_d)::date and c.reopened_at is null
      ) into v_closed;
      continue when v_closed;

      insert into public.obligations (
        org_id, direction, party_id, machine_id, category, concept, amount_cop,
        issued_on, due_on, created_by, recurrence_id, needs_approval, approved_by, approved_at
      ) values (
        p_org, 'payable', v_r.party_id, v_r.machine_id, v_r.category, v_r.concept, v_r.amount_cop,
        v_d, v_d, v_r.created_by, v_r.id, v_r.needs_approval, v_r.approved_by, v_r.approved_at
      )
      on conflict (org_id, recurrence_id, due_on) where recurrence_id is not null do nothing;
      if found then v_count := v_count + 1; end if;
    end loop;
  end loop;
  return v_count;
end;
$$;

-- El panel la llama al cargar. Cualquier miembro: solo materializa reglas que
-- ya existen, no crea nada nuevo por decisión de quien la llama.
create function public.ensure_installments()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'accountant']::public.app_role[]);
  return private.generate_installments(v_me.org_id);
end;
$$;

-- ── Movimientos: la secretaria no paga lo que no se ha aprobado ─────────
create or replace function private.insert_settlement(
  p_org uuid, p_role public.app_role, p_obligation_id uuid, p_amount bigint,
  p_request_id uuid, p_note text, p_method public.payment_method, p_occurred_on date
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_ob public.obligations;
  v_balance bigint;
  v_threshold bigint;
  v_row public.settlements;
begin
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  -- El mismo envío repetido (doble toque, reintento) no se anota dos veces.
  select * into v_row from public.settlements s where s.org_id = p_org and s.request_id = p_request_id;
  if found then
    return v_row.id;
  end if;

  select * into v_ob from public.obligations o
  where o.id = p_obligation_id and o.org_id = p_org
  for update;
  if not found then
    raise exception 'No encontramos esa cuenta.';
  end if;
  if v_ob.voided_at is not null then
    raise exception 'Esa cuenta fue anulada.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Escribe un valor mayor que cero.';
  end if;
  if p_occurred_on > private.today_co() then
    raise exception 'La fecha no puede ser futura.';
  end if;
  perform private.assert_month_open(p_org, p_occurred_on);

  -- D-014: un pago previsto de la secretaria espera la aprobación de un socio.
  -- Si lo paga un socio, pagarlo es aprobarlo.
  if v_ob.needs_approval and v_ob.approved_at is null then
    if p_role = 'owner' then
      update public.obligations o
      set approved_by = (select auth.uid()), approved_at = now()
      where o.id = v_ob.id;
    else
      raise exception 'Un socio debe aprobar este pago antes de pagarlo.' using errcode = '42501';
    end if;
  end if;

  v_balance := v_ob.amount_cop - private.paid_cop(v_ob.id);
  if v_balance <= 0 then
    raise exception 'Esa cuenta ya está saldada.';
  end if;
  if p_amount > v_balance then
    raise exception 'El valor es mayor que lo que falta (%).', private.cop(v_balance);
  end if;

  select o.approval_threshold_cop into v_threshold from public.organizations o where o.id = p_org;

  insert into public.settlements (
    org_id, obligation_id, amount_cop, occurred_on, method, note,
    recorded_by, request_id, needs_review
  ) values (
    p_org, v_ob.id, p_amount, p_occurred_on, p_method, nullif(trim(p_note), ''),
    (select auth.uid()), p_request_id,
    p_role = 'secretary' and v_ob.direction = 'payable'
      and v_threshold is not null and p_amount >= v_threshold
  )
  returning * into v_row;

  perform private.audit(p_org, 'settlement', v_row.id, 'create', null, to_jsonb(v_row));
  return v_row.id;
end;
$$;

-- ── Algo por pagar ──────────────────────────────────────────────────────
-- Una cuenta por pagar (una vez) o una serie que se repite. Si la anota la
-- secretaria, queda "por aprobar". Devuelve la cuenta creada (o la primera cuota).
create function public.create_payable(
  p_category public.expense_category,
  p_concept text,
  p_amount_cop bigint,
  p_due_on date,
  p_request_id uuid,
  p_party_id uuid default null,
  p_machine_id uuid default null,
  p_reference text default null,
  p_frequency public.recurrence_frequency default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_existing uuid;
  v_needs boolean;
  v_rec public.recurrences;
  v_ob public.obligations;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  select o.id into v_existing from public.obligations o
  where o.org_id = v_me.org_id and o.request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  if p_category is null or p_category = 'SUELDO' then
    raise exception 'Elige en qué es el pago. Los sueldos se pagan desde Nómina.';
  end if;
  if p_concept is null or length(trim(p_concept)) = 0 then
    raise exception 'Escribe qué hay que pagar.';
  end if;
  if p_amount_cop is null or p_amount_cop <= 0 then
    raise exception 'Escribe un valor mayor que cero.';
  end if;
  if p_due_on is null then
    raise exception 'Elige cuándo vence.';
  end if;
  if p_party_id is not null and not exists (
    select 1 from public.parties p where p.id = p_party_id and p.org_id = v_me.org_id
  ) then
    raise exception 'No encontramos ese proveedor.';
  end if;
  if p_machine_id is not null and not exists (
    select 1 from public.machines m where m.id = p_machine_id and m.org_id = v_me.org_id
  ) then
    raise exception 'No encontramos esa máquina.';
  end if;

  v_needs := v_me.role = 'secretary';

  if p_frequency is null then
    perform private.assert_month_open(v_me.org_id, least(p_due_on, private.today_co()));
    insert into public.obligations (
      org_id, direction, party_id, machine_id, category, concept, reference, amount_cop,
      issued_on, due_on, created_by, request_id, needs_approval, approved_by, approved_at
    ) values (
      v_me.org_id, 'payable', p_party_id, p_machine_id, p_category, trim(p_concept),
      nullif(trim(p_reference), ''), p_amount_cop,
      least(p_due_on, private.today_co()), p_due_on, (select auth.uid()), p_request_id,
      v_needs, case when v_needs then null else (select auth.uid()) end,
      case when v_needs then null else now() end
    )
    returning * into v_ob;
    perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'create', null, to_jsonb(v_ob));
    return v_ob.id;
  end if;

  insert into public.recurrences (
    org_id, party_id, machine_id, category, concept, amount_cop, frequency, anchor_on,
    needs_approval, approved_by, approved_at, created_by
  ) values (
    v_me.org_id, p_party_id, p_machine_id, p_category, trim(p_concept), p_amount_cop,
    p_frequency, p_due_on, v_needs,
    case when v_needs then null else (select auth.uid()) end,
    case when v_needs then null else now() end,
    (select auth.uid())
  )
  returning * into v_rec;
  perform private.audit(v_me.org_id, 'recurrence', v_rec.id, 'create', null, to_jsonb(v_rec));

  perform private.generate_installments(v_me.org_id);
  -- La primera cuota guarda el request_id: el reintento la encuentra.
  select * into v_ob from public.obligations o
  where o.recurrence_id = v_rec.id order by o.due_on limit 1;
  if not found then
    -- La primera fecha está a más de 45 días: se crea esa cuota de una vez.
    insert into public.obligations (
      org_id, direction, party_id, machine_id, category, concept, amount_cop,
      issued_on, due_on, created_by, recurrence_id, needs_approval, approved_by, approved_at
    ) values (
      v_me.org_id, 'payable', v_rec.party_id, v_rec.machine_id, v_rec.category, v_rec.concept,
      v_rec.amount_cop, private.today_co(), v_rec.anchor_on, v_rec.created_by, v_rec.id,
      v_rec.needs_approval, v_rec.approved_by, v_rec.approved_at
    )
    returning * into v_ob;
  end if;
  update public.obligations o set request_id = p_request_id where o.id = v_ob.id;
  return v_ob.id;
end;
$$;

-- Un socio aprueba algo por pagar de la secretaria (y, si es de una serie, la serie).
create function public.approve_obligation(p_obligation_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_ob public.obligations;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  select * into v_ob from public.obligations o
  where o.id = p_obligation_id and o.org_id = v_me.org_id
  for update;
  if not found then
    raise exception 'No encontramos esa cuenta.';
  end if;
  if not v_ob.needs_approval or v_ob.approved_at is not null then
    raise exception 'Esa cuenta no está esperando aprobación.';
  end if;

  if v_ob.recurrence_id is not null then
    update public.recurrences r
    set approved_by = (select auth.uid()), approved_at = now()
    where r.id = v_ob.recurrence_id and r.approved_at is null;
    update public.obligations o
    set approved_by = (select auth.uid()), approved_at = now()
    where o.recurrence_id = v_ob.recurrence_id and o.needs_approval and o.approved_at is null;
  else
    update public.obligations o
    set approved_by = (select auth.uid()), approved_at = now()
    where o.id = v_ob.id;
  end if;
  perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'approve', null, null);
end;
$$;

-- Deja de generar cuotas de una serie (las ya generadas quedan como están).
create function public.stop_recurrence(p_recurrence_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  update public.recurrences r set active = false
  where r.id = p_recurrence_id and r.org_id = v_me.org_id and r.active;
  if not found then
    raise exception 'No encontramos ese pago que se repite.';
  end if;
  perform private.audit(v_me.org_id, 'recurrence', p_recurrence_id, 'stop', null, null);
end;
$$;

-- ── Facturas con idempotencia ───────────────────────────────────────────
drop function public.create_receivable(uuid, text, bigint, date, date, text, uuid, boolean);
create function public.create_receivable(
  p_party_id uuid,
  p_concept text,
  p_amount_cop bigint,
  p_issued_on date,
  p_due_on date,
  p_reference text default null,
  p_machine_id uuid default null,
  p_paper_support boolean default false,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_ob public.obligations;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_request_id is not null then
    select * into v_ob from public.obligations o
    where o.org_id = v_me.org_id and o.request_id = p_request_id;
    if found then
      return v_ob.id;
    end if;
  end if;
  if not exists (select 1 from public.parties p where p.id = p_party_id and p.org_id = v_me.org_id) then
    raise exception 'Elige el cliente.';
  end if;
  if p_concept is null or length(trim(p_concept)) = 0 then
    raise exception 'Escribe qué se le cobra.';
  end if;
  if p_amount_cop is null or p_amount_cop <= 0 then
    raise exception 'Escribe un valor mayor que cero.';
  end if;
  if p_issued_on is null or p_due_on is null then
    raise exception 'Elige la fecha de la factura y cuándo vence.';
  end if;
  if p_due_on < p_issued_on then
    raise exception 'La fecha de vencimiento no puede ser antes de la factura.';
  end if;
  if p_machine_id is not null and not exists (
    select 1 from public.machines m where m.id = p_machine_id and m.org_id = v_me.org_id
  ) then
    raise exception 'No encontramos esa máquina.';
  end if;
  perform private.assert_month_open(v_me.org_id, p_issued_on);

  begin
    insert into public.obligations (
      org_id, direction, party_id, machine_id, concept, reference, amount_cop,
      issued_on, due_on, paper_support, created_by, request_id
    ) values (
      v_me.org_id, 'receivable', p_party_id, p_machine_id, trim(p_concept), nullif(trim(p_reference), ''),
      p_amount_cop, p_issued_on, p_due_on, coalesce(p_paper_support, false), (select auth.uid()), p_request_id
    )
    returning * into v_ob;
  exception when unique_violation then
    raise exception 'Ya existe una factura con el número %.', p_reference;
  end;

  perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'create', null, to_jsonb(v_ob));
  return v_ob.id;
end;
$$;

-- ── Soportes (foto de recibo o comprobante) ─────────────────────────────
create function public.add_attachment(
  p_obligation_id uuid,
  p_object_key text,
  p_mime_type text,
  p_size_bytes integer,
  p_settlement_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_id uuid;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_object_key is null or p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  if not exists (
    select 1 from public.obligations o where o.id = p_obligation_id and o.org_id = v_me.org_id
  ) then
    raise exception 'No encontramos esa cuenta.';
  end if;
  if p_settlement_id is not null and not exists (
    select 1 from public.settlements s
    where s.id = p_settlement_id and s.org_id = v_me.org_id and s.obligation_id = p_obligation_id
  ) then
    raise exception 'No encontramos ese pago.';
  end if;

  select a.id into v_id from public.attachments a where a.object_key = p_object_key;
  if found then
    return v_id;  -- reintento
  end if;

  insert into public.attachments (org_id, obligation_id, settlement_id, object_key, mime_type, size_bytes, uploaded_by)
  values (
    v_me.org_id,
    case when p_settlement_id is null then p_obligation_id end,
    p_settlement_id, p_object_key, p_mime_type, p_size_bytes, (select auth.uid())
  )
  returning id into v_id;

  -- Ya tiene soporte: sale de "Sin soporte".
  update public.obligations o set paper_support = true
  where o.id = p_obligation_id and not o.paper_support;

  perform private.audit(v_me.org_id, 'attachment', v_id, 'create', null,
    jsonb_build_object('obligation_id', p_obligation_id, 'settlement_id', p_settlement_id, 'object_key', p_object_key));
  return v_id;
end;
$$;

-- ── Nómina: pagar la quincena a todos los que faltan ────────────────────
create function public.pay_payroll_period(p_period_start date, p_request_id uuid)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_period daterange;
  v_w public.parties;
  v_count integer := 0;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  if extract(day from p_period_start) not in (1, 16) then
    raise exception 'La quincena empieza el día 1 o el 16.';
  end if;
  v_period := case
    when extract(day from p_period_start) = 1 then daterange(p_period_start, p_period_start + 15)
    else daterange(p_period_start, (date_trunc('month', p_period_start) + interval '1 month')::date)
  end;

  for v_w in
    select * from public.parties p
    where p.org_id = v_me.org_id and p.kind = 'worker' and p.active and p.payroll_amount_cop is not null
      and not exists (
        select 1 from public.obligations o
        where o.org_id = v_me.org_id and o.party_id = p.id and o.payroll_period = v_period and o.voided_at is null
      )
    order by p.name
  loop
    -- Un request_id por operario, derivado del envío: el reintento no duplica.
    perform private.insert_cash_expense(
      v_me.org_id, v_me.role, 'SUELDO', 'Sueldo · ' || v_w.name, v_w.payroll_amount_cop,
      extensions.uuid_generate_v5(p_request_id, v_w.id::text), null, v_w.id, false, 'transferencia', v_period
    );
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;

-- ── Personas: corregir teléfono y datos básicos ─────────────────────────
create function public.update_party(
  p_party_id uuid,
  p_name text,
  p_phone text default null,
  p_contact_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_before public.parties;
  v_after public.parties;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_name is null or length(trim(p_name)) = 0 then
    raise exception 'Escribe el nombre.';
  end if;
  select * into v_before from public.parties p where p.id = p_party_id and p.org_id = v_me.org_id for update;
  if not found then
    raise exception 'No encontramos esa persona o empresa.';
  end if;
  update public.parties p
  set name = trim(p_name), phone = nullif(trim(p_phone), ''), contact_name = nullif(trim(p_contact_name), '')
  where p.id = p_party_id
  returning * into v_after;
  perform private.audit(v_me.org_id, 'party', p_party_id, 'update', to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

-- create_party: nombre obligatorio con mensaje claro.
create or replace function public.create_party(
  p_kind public.party_kind,
  p_name text,
  p_phone text default null,
  p_contact_name text default null,
  p_tax_id text default null,
  p_job_title text default null,
  p_payroll_amount_cop bigint default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_row public.parties;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_name is null or length(trim(p_name)) = 0 then
    raise exception 'Escribe el nombre.';
  end if;
  if p_kind <> 'worker' and p_payroll_amount_cop is not null then
    raise exception 'Solo los operarios tienen sueldo.';
  end if;
  if p_payroll_amount_cop is not null and p_payroll_amount_cop <= 0 then
    raise exception 'El sueldo debe ser mayor que cero.';
  end if;
  insert into public.parties (org_id, kind, name, phone, contact_name, tax_id, job_title, payroll_amount_cop)
  values (v_me.org_id, p_kind, trim(p_name), nullif(trim(p_phone), ''), nullif(trim(p_contact_name), ''),
          nullif(trim(p_tax_id), ''), nullif(trim(p_job_title), ''), p_payroll_amount_cop)
  returning * into v_row;
  perform private.audit(v_me.org_id, 'party', v_row.id, 'create', null, to_jsonb(v_row));
  return v_row.id;
end;
$$;

-- ── Permisos de ejecución: solo usuarios con sesión ─────────────────────
revoke execute on function public.ensure_installments() from public, anon;
revoke execute on function public.create_payable(public.expense_category, text, bigint, date, uuid, uuid, uuid, text, public.recurrence_frequency) from public, anon;
revoke execute on function public.approve_obligation(uuid) from public, anon;
revoke execute on function public.stop_recurrence(uuid) from public, anon;
revoke execute on function public.create_receivable(uuid, text, bigint, date, date, text, uuid, boolean, uuid) from public, anon;
revoke execute on function public.add_attachment(uuid, text, text, integer, uuid) from public, anon;
revoke execute on function public.pay_payroll_period(date, uuid) from public, anon;
revoke execute on function public.update_party(uuid, text, text, text) from public, anon;
grant execute on function public.ensure_installments() to authenticated;
grant execute on function public.create_payable(public.expense_category, text, bigint, date, uuid, uuid, uuid, text, public.recurrence_frequency) to authenticated;
grant execute on function public.approve_obligation(uuid) to authenticated;
grant execute on function public.stop_recurrence(uuid) to authenticated;
grant execute on function public.create_receivable(uuid, text, bigint, date, date, text, uuid, boolean, uuid) to authenticated;
grant execute on function public.add_attachment(uuid, text, text, integer, uuid) to authenticated;
grant execute on function public.pay_payroll_period(date, uuid) to authenticated;
grant execute on function public.update_party(uuid, text, text, text) to authenticated;
revoke execute on function private.recurrence_dates(public.recurrence_frequency, date, date, date) from public, anon, authenticated;
revoke execute on function private.generate_installments(uuid) from public, anon, authenticated;
