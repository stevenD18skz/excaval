-- EXCAVAL · Funciones de escritura (Fase 2). Ver docs/DATOS.md §5.
-- Toda escritura pasa por aquí: valida rol y empresa, bloquea lo que toca, revisa
-- el mes cerrado, escribe y deja auditoría, todo en una sola transacción.
-- Los mensajes de error se muestran tal cual al usuario: en español y sin jerga.

-- ── Ayudantes (esquema private: no expuesto por la API) ─────────────────
create function private.today_co()
returns date
language sql
stable
set search_path = ''
as $$ select (now() at time zone 'America/Bogota')::date $$;

-- "$ 1.234.567"
create function private.cop(p bigint)
returns text
language sql
immutable
set search_path = ''
as $$ select '$ ' || replace(to_char(p, 'FM999G999G999G999G999'), ',', '.') $$;

-- Empresa y rol del usuario actual; falla si no es miembro o su rol no alcanza.
create function private.require_role(
  p_roles public.app_role[],
  out org_id uuid,
  out role public.app_role
)
language plpgsql
stable
set search_path = ''
as $$
begin
  select m.org_id, m.role into org_id, role
  from public.memberships m
  where m.user_id = (select auth.uid()) and m.active
  order by m.created_at
  limit 1;

  if org_id is null then
    raise exception 'Tu usuario no tiene acceso a ninguna empresa.' using errcode = '42501';
  end if;
  if not (role = any (p_roles)) then
    raise exception 'Tu rol no permite hacer esto. Pídeselo a un socio.' using errcode = '42501';
  end if;
end;
$$;

create function private.assert_month_open(p_org uuid, p_day date)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.monthly_closures c
    where c.org_id = p_org
      and c.month_start = date_trunc('month', p_day)::date
      and c.reopened_at is null
  ) then
    raise exception 'Ese mes ya está cerrado. Un socio debe reabrirlo para hacer cambios.';
  end if;
end;
$$;

create function private.audit(
  p_org uuid, p_entity text, p_entity_id uuid, p_action text,
  p_before jsonb, p_after jsonb, p_reason text default null
)
returns void
language sql
set search_path = ''
as $$
  insert into public.audit_events (org_id, actor_id, entity, entity_id, action, before, after, reason)
  values (p_org, (select auth.uid()), p_entity, coalesce(p_entity_id::text, '-'), p_action, p_before, p_after, p_reason);
$$;

create function private.paid_cop(p_obligation_id uuid)
returns bigint
language sql
stable
set search_path = ''
as $$
  select coalesce(sum(case when s.reverses_id is null then s.amount_cop else -s.amount_cop end), 0)::bigint
  from public.settlements s
  where s.obligation_id = p_obligation_id;
$$;

-- Anota un movimiento contra una obligación (el rol lo revisa quien llama).
create function private.insert_settlement(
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

-- Crea una obligación de pago y la salda en el acto (gasto de contado).
create function private.insert_cash_expense(
  p_org uuid, p_role public.app_role, p_category public.expense_category, p_concept text,
  p_amount bigint, p_request_id uuid, p_machine_id uuid, p_party_id uuid,
  p_paper_support boolean, p_method public.payment_method, p_payroll_period daterange
)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_today date := private.today_co();
  v_existing uuid;
  v_ob public.obligations;
begin
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  select s.obligation_id into v_existing
  from public.settlements s where s.org_id = p_org and s.request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  if p_concept is null or length(trim(p_concept)) = 0 then
    raise exception 'Escribe qué se pagó.';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Escribe un valor mayor que cero.';
  end if;
  if p_machine_id is not null and not exists (
    select 1 from public.machines m where m.id = p_machine_id and m.org_id = p_org
  ) then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_party_id is not null and not exists (
    select 1 from public.parties p where p.id = p_party_id and p.org_id = p_org
  ) then
    raise exception 'No encontramos esa persona o empresa.';
  end if;
  perform private.assert_month_open(p_org, v_today);

  insert into public.obligations (
    org_id, direction, party_id, machine_id, category, concept, amount_cop,
    issued_on, due_on, payroll_period, paper_support, created_by
  ) values (
    p_org, 'payable', p_party_id, p_machine_id, p_category, trim(p_concept), p_amount,
    v_today, v_today, p_payroll_period, coalesce(p_paper_support, false), (select auth.uid())
  )
  returning * into v_ob;

  perform private.audit(p_org, 'obligation', v_ob.id, 'create', null, to_jsonb(v_ob));
  perform private.insert_settlement(
    p_org, p_role, v_ob.id, p_amount, p_request_id, null, p_method, v_today
  );
  return v_ob.id;
end;
$$;

-- Anula una obligación (no se borra: queda con fecha, autor y motivo).
create function private.void_obligation_row(p_org uuid, p_obligation_id uuid, p_reason text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_before public.obligations;
  v_after public.obligations;
begin
  select * into v_before from public.obligations o
  where o.id = p_obligation_id and o.org_id = p_org
  for update;
  if not found then
    raise exception 'No encontramos esa cuenta.';
  end if;
  if v_before.voided_at is not null then
    return;  -- ya estaba anulada
  end if;
  perform private.assert_month_open(p_org, v_before.issued_on);

  update public.obligations o
  set voided_at = now(), voided_by = (select auth.uid()), void_reason = p_reason
  where o.id = p_obligation_id
  returning * into v_after;

  perform private.audit(p_org, 'obligation', p_obligation_id, 'void', to_jsonb(v_before), to_jsonb(v_after), p_reason);
end;
$$;

-- Reversa un movimiento: agrega uno contrario; el original no se toca.
create function private.reverse_settlement_row(p_org uuid, p_settlement_id uuid, p_reason text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_orig public.settlements;
  v_row public.settlements;
begin
  select * into v_orig from public.settlements s
  where s.id = p_settlement_id and s.org_id = p_org
  for update;
  if not found then
    raise exception 'No encontramos ese pago.';
  end if;
  if v_orig.reverses_id is not null then
    raise exception 'Ese movimiento ya es una corrección.';
  end if;
  select * into v_row from public.settlements s where s.reverses_id = v_orig.id;
  if found then
    return v_row.id;  -- ya estaba reversado
  end if;
  perform private.assert_month_open(p_org, v_orig.occurred_on);

  insert into public.settlements (
    org_id, obligation_id, amount_cop, occurred_on, method, note,
    recorded_by, request_id, reverses_id
  ) values (
    p_org, v_orig.obligation_id, v_orig.amount_cop, v_orig.occurred_on, v_orig.method,
    p_reason, (select auth.uid()), gen_random_uuid(), v_orig.id
  )
  returning * into v_row;

  perform private.audit(p_org, 'settlement', v_orig.id, 'reverse', to_jsonb(v_orig), to_jsonb(v_row), p_reason);
  return v_row.id;
end;
$$;

-- La secretaria puede deshacer lo suyo solo en caliente (D-018: el botón dura 8 s;
-- el margen cubre una red lenta). Después debe pedir la anulación a un socio.
create function private.can_undo(p_role public.app_role, p_author uuid, p_created_at timestamptz)
returns boolean
language sql
stable
set search_path = ''
as $$
  select p_role = 'owner'
      or (p_author = (select auth.uid()) and p_created_at > now() - interval '2 minutes');
$$;

-- ── API: cobros y pagos ─────────────────────────────────────────────────
create function public.record_settlement(
  p_obligation_id uuid,
  p_amount_cop bigint,
  p_request_id uuid,
  p_note text default null,
  p_method public.payment_method default 'transferencia',
  p_occurred_on date default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  return private.insert_settlement(
    v_me.org_id, v_me.role, p_obligation_id, p_amount_cop, p_request_id, p_note,
    p_method, coalesce(p_occurred_on, private.today_co())
  );
end;
$$;

-- "Ya pagó todo": anota un movimiento por el saldo que falte.
create function public.settle_in_full(p_obligation_id uuid, p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_existing uuid;
  v_amount bigint;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  select s.id into v_existing from public.settlements s
  where s.org_id = v_me.org_id and s.request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  -- Bloquear antes de leer el saldo: dos "Ya pagó todo" a la vez no pagan doble.
  perform 1 from public.obligations o
  where o.id = p_obligation_id and o.org_id = v_me.org_id
  for update;
  select o.amount_cop - private.paid_cop(o.id) into v_amount
  from public.obligations o where o.id = p_obligation_id and o.org_id = v_me.org_id;

  return private.insert_settlement(
    v_me.org_id, v_me.role, p_obligation_id, v_amount, p_request_id,
    'Pago del saldo completo', 'transferencia', private.today_co()
  );
end;
$$;

create function public.reverse_settlement(p_settlement_id uuid, p_reason text default 'Deshacer')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_s public.settlements;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  select * into v_s from public.settlements s
  where s.id = p_settlement_id and s.org_id = v_me.org_id;
  if not found then
    raise exception 'No encontramos ese pago.';
  end if;
  if not private.can_undo(v_me.role, v_s.recorded_by, v_s.created_at) then
    raise exception 'Ya no se puede deshacer. Pide la anulación a un socio.' using errcode = '42501';
  end if;
  return private.reverse_settlement_row(v_me.org_id, p_settlement_id, coalesce(nullif(trim(p_reason), ''), 'Deshacer'));
end;
$$;

-- Gasto de contado (repuestos, combustible, etc.). Los sueldos van por pay_payroll.
create function public.create_expense(
  p_category public.expense_category,
  p_concept text,
  p_amount_cop bigint,
  p_request_id uuid,
  p_machine_id uuid default null,
  p_paper_support boolean default false,
  p_party_id uuid default null,
  p_method public.payment_method default 'efectivo'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_category = 'SUELDO' then
    raise exception 'Los sueldos se pagan desde Nómina.';
  end if;
  return private.insert_cash_expense(
    v_me.org_id, v_me.role, p_category, p_concept, p_amount_cop, p_request_id,
    p_machine_id, p_party_id, p_paper_support, p_method, null
  );
end;
$$;

-- Paga la quincena de un operario. p_period_start es el día 1 o el 16.
create function public.pay_payroll(p_worker_id uuid, p_period_start date, p_request_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_worker public.parties;
  v_period daterange;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  select * into v_worker from public.parties p
  where p.id = p_worker_id and p.org_id = v_me.org_id and p.kind = 'worker';
  if not found then
    raise exception 'No encontramos ese operario.';
  end if;
  if v_worker.payroll_amount_cop is null then
    raise exception 'Ese operario no tiene sueldo registrado.';
  end if;
  if extract(day from p_period_start) not in (1, 16) then
    raise exception 'La quincena empieza el día 1 o el 16.';
  end if;
  v_period := case
    when extract(day from p_period_start) = 1 then daterange(p_period_start, p_period_start + 15)
    else daterange(p_period_start, (date_trunc('month', p_period_start) + interval '1 month')::date)
  end;

  begin
    return private.insert_cash_expense(
      v_me.org_id, v_me.role, 'SUELDO', 'Sueldo · ' || v_worker.name, v_worker.payroll_amount_cop,
      p_request_id, null, v_worker.id, false, 'transferencia', v_period
    );
  exception when unique_violation then
    raise exception 'Esa quincena ya se le pagó a %.', v_worker.name;
  end;
end;
$$;

-- Factura o cuenta por cobrar (carga inicial y, en la Fase 3, "Anotar cobro").
create function public.create_receivable(
  p_party_id uuid,
  p_concept text,
  p_amount_cop bigint,
  p_issued_on date,
  p_due_on date,
  p_reference text default null,
  p_machine_id uuid default null,
  p_paper_support boolean default false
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
  if not exists (select 1 from public.parties p where p.id = p_party_id and p.org_id = v_me.org_id) then
    raise exception 'No encontramos ese cliente.';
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
      issued_on, due_on, paper_support, created_by
    ) values (
      v_me.org_id, 'receivable', p_party_id, p_machine_id, trim(p_concept), nullif(trim(p_reference), ''),
      p_amount_cop, p_issued_on, p_due_on, coalesce(p_paper_support, false), (select auth.uid())
    )
    returning * into v_ob;
  exception when unique_violation then
    raise exception 'Ya existe una factura con el número %.', p_reference;
  end;

  perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'create', null, to_jsonb(v_ob));
  return v_ob.id;
end;
$$;

-- Anular: el socio siempre; la secretaria solo "Deshacer" de lo suyo en caliente.
create function public.void_obligation(p_obligation_id uuid, p_reason text default 'Deshacer')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_ob public.obligations;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  select * into v_ob from public.obligations o
  where o.id = p_obligation_id and o.org_id = v_me.org_id;
  if not found then
    raise exception 'No encontramos esa cuenta.';
  end if;
  if not private.can_undo(v_me.role, v_ob.created_by, v_ob.created_at) then
    raise exception 'Ya no se puede deshacer. Pide la anulación a un socio.' using errcode = '42501';
  end if;
  perform private.void_obligation_row(v_me.org_id, p_obligation_id, coalesce(nullif(trim(p_reason), ''), 'Deshacer'));
end;
$$;

-- La secretaria pide anular algo viejo; un socio decide.
create function public.request_void(p_entity text, p_entity_id uuid, p_reason text)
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
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Escribe por qué hay que anularlo.';
  end if;
  if p_entity = 'obligation' then
    perform 1 from public.obligations o where o.id = p_entity_id and o.org_id = v_me.org_id;
  elsif p_entity = 'settlement' then
    perform 1 from public.settlements s where s.id = p_entity_id and s.org_id = v_me.org_id;
  else
    raise exception 'Solo se pueden anular cuentas o pagos.';
  end if;
  if not found then
    raise exception 'No encontramos lo que quieres anular.';
  end if;

  begin
    insert into public.void_requests (org_id, entity, entity_id, reason, requested_by)
    values (v_me.org_id, p_entity, p_entity_id, trim(p_reason), (select auth.uid()))
    returning id into v_id;
  exception when unique_violation then
    raise exception 'Ya hay una solicitud de anulación pendiente para esto.';
  end;
  perform private.audit(v_me.org_id, 'void_request', v_id, 'create', null,
    jsonb_build_object('entity', p_entity, 'entity_id', p_entity_id), p_reason);
  return v_id;
end;
$$;

create function public.decide_void_request(p_request_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_req public.void_requests;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  select * into v_req from public.void_requests r
  where r.id = p_request_id and r.org_id = v_me.org_id
  for update;
  if not found then
    raise exception 'No encontramos esa solicitud.';
  end if;
  if v_req.decided_at is not null then
    raise exception 'Esa solicitud ya se decidió.';
  end if;

  if p_approve then
    if v_req.entity = 'obligation' then
      perform private.void_obligation_row(v_me.org_id, v_req.entity_id, v_req.reason);
    else
      perform private.reverse_settlement_row(v_me.org_id, v_req.entity_id, v_req.reason);
    end if;
  end if;

  update public.void_requests r
  set decided_by = (select auth.uid()), decided_at = now(),
      decision = case when p_approve then 'approved' else 'rejected' end
  where r.id = p_request_id;
  perform private.audit(v_me.org_id, 'void_request', p_request_id,
    case when p_approve then 'approve' else 'reject' end, null, null);
end;
$$;

-- Un socio revisa un pago que anotó la secretaria (D-014).
create function public.review_settlement(p_settlement_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  update public.settlements s
  set reviewed_by = (select auth.uid()), reviewed_at = now()
  where s.id = p_settlement_id and s.org_id = v_me.org_id and s.needs_review and s.reviewed_at is null;
  if not found then
    raise exception 'Ese pago no está pendiente de revisión.';
  end if;
  perform private.audit(v_me.org_id, 'settlement', p_settlement_id, 'review', null, null);
end;
$$;

-- ── API: personas ───────────────────────────────────────────────────────
create function public.create_party(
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
  if p_kind <> 'worker' and p_payroll_amount_cop is not null then
    raise exception 'Solo los operarios tienen sueldo.';
  end if;
  insert into public.parties (org_id, kind, name, phone, contact_name, tax_id, job_title, payroll_amount_cop)
  values (v_me.org_id, p_kind, trim(p_name), nullif(trim(p_phone), ''), nullif(trim(p_contact_name), ''),
          nullif(trim(p_tax_id), ''), nullif(trim(p_job_title), ''), p_payroll_amount_cop)
  returning * into v_row;
  perform private.audit(v_me.org_id, 'party', v_row.id, 'create', null, to_jsonb(v_row));
  return v_row.id;
end;
$$;

-- ── API: flota ──────────────────────────────────────────────────────────
create function private.set_machine_status_row(
  p_org uuid, p_machine_id uuid, p_status public.machine_status, p_location text, p_party_id uuid
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_before public.machines;
  v_after public.machines;
begin
  select * into v_before from public.machines m
  where m.id = p_machine_id and m.org_id = p_org
  for update;
  if not found then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_party_id is not null and not exists (
    select 1 from public.parties p where p.id = p_party_id and p.org_id = p_org
  ) then
    raise exception 'No encontramos ese cliente.';
  end if;

  update public.machines m
  set status = p_status,
      location = coalesce(nullif(trim(p_location), ''), m.location),
      -- Solo una máquina trabajando tiene cliente asignado.
      assigned_party_id = case when p_status = 'WORKING' then coalesce(p_party_id, m.assigned_party_id) end,
      status_since = case when m.status <> p_status then now() else m.status_since end,
      updated_at = now(),
      updated_by = (select auth.uid())
  where m.id = p_machine_id
  returning * into v_after;

  -- Sale del taller: se cierra la parada abierta.
  if v_before.status = 'MAINTENANCE' and p_status <> 'MAINTENANCE' then
    update public.maintenance_records r
    set finished_on = private.today_co()
    where r.machine_id = p_machine_id and r.finished_on is null;
  end if;

  insert into public.machine_status_log (org_id, machine_id, status, location, party_id, changed_by)
  values (p_org, p_machine_id, p_status, v_after.location, v_after.assigned_party_id, (select auth.uid()));
  perform private.audit(p_org, 'machine', p_machine_id, 'status', to_jsonb(v_before), to_jsonb(v_after));
end;
$$;

create function public.set_machine_status(
  p_machine_id uuid,
  p_status public.machine_status,
  p_location text default null,
  p_party_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  perform private.set_machine_status_row(v_me.org_id, p_machine_id, p_status, p_location, p_party_id);
end;
$$;

-- Guarda la ruta de la foto nueva y devuelve la anterior (para borrarla del bucket).
create function public.set_machine_photo(p_machine_id uuid, p_photo_key text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_old text;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  if p_photo_key is null or p_photo_key not like v_me.org_id::text || '/%' then
    raise exception 'La foto no corresponde a esta empresa.';
  end if;
  select m.photo_key into v_old from public.machines m
  where m.id = p_machine_id and m.org_id = v_me.org_id
  for update;
  if not found then
    raise exception 'No encontramos esa máquina.';
  end if;
  update public.machines m
  set photo_key = p_photo_key, updated_at = now(), updated_by = (select auth.uid())
  where m.id = p_machine_id;
  perform private.audit(v_me.org_id, 'machine', p_machine_id, 'photo',
    jsonb_build_object('photo_key', v_old), jsonb_build_object('photo_key', p_photo_key));
  return v_old;
end;
$$;

-- Manda la máquina al taller; si hubo costo, lo anota como gasto de reparación.
create function public.start_maintenance(
  p_machine_id uuid,
  p_reason text,
  p_estimated_days integer,
  p_cost_cop bigint,
  p_paper_support boolean,
  p_request_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_obligation uuid;
  v_id uuid;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  -- Reintento del mismo envío: devolver la parada ya creada.
  select r.id into v_id
  from public.maintenance_records r
  join public.settlements s on s.obligation_id = r.obligation_id
  where s.org_id = v_me.org_id and s.request_id = p_request_id;
  if found then
    return v_id;
  end if;

  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Escribe qué le van a hacer.';
  end if;
  if not exists (select 1 from public.machines m where m.id = p_machine_id and m.org_id = v_me.org_id) then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_cost_cop is not null and p_cost_cop > 0 then
    v_obligation := private.insert_cash_expense(
      v_me.org_id, v_me.role, 'REPARACION', p_reason, p_cost_cop, p_request_id,
      p_machine_id, null, p_paper_support, 'efectivo', null
    );
  end if;

  perform private.set_machine_status_row(v_me.org_id, p_machine_id, 'MAINTENANCE', null, null);

  insert into public.maintenance_records (
    org_id, machine_id, obligation_id, reason, started_on, estimated_days, created_by
  ) values (
    v_me.org_id, p_machine_id, v_obligation, trim(p_reason), private.today_co(),
    greatest(coalesce(p_estimated_days, 1), 1), (select auth.uid())
  )
  returning id into v_id;
  perform private.audit(v_me.org_id, 'maintenance', v_id, 'create', null, null);
  return v_id;
end;
$$;

create function public.create_quote(
  p_machine_id uuid,
  p_customer_name text,
  p_hours numeric,
  p_rate_cop bigint,
  p_party_id uuid default null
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
  if not exists (select 1 from public.machines m where m.id = p_machine_id and m.org_id = v_me.org_id) then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_hours is null or p_hours <= 0 or p_rate_cop is null or p_rate_cop <= 0 then
    raise exception 'Escribe las horas y el precio por hora.';
  end if;
  insert into public.quotes (org_id, machine_id, party_id, customer_name, hours, rate_cop, quoted_on, created_by)
  values (v_me.org_id, p_machine_id, p_party_id, coalesce(trim(p_customer_name), ''), p_hours, p_rate_cop,
          private.today_co(), (select auth.uid()))
  returning id into v_id;
  return v_id;
end;
$$;

-- ── API: cierre de mes ──────────────────────────────────────────────────
create function public.close_month(p_month_start date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_month date := date_trunc('month', p_month_start)::date;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  if v_month >= date_trunc('month', private.today_co())::date then
    raise exception 'Solo se pueden cerrar meses que ya terminaron.';
  end if;
  insert into public.monthly_closures (org_id, month_start, closed_by)
  values (v_me.org_id, v_month, (select auth.uid()))
  on conflict (org_id, month_start) do update
    set closed_by = excluded.closed_by, closed_at = now(),
        reopened_by = null, reopened_at = null, reopen_reason = null;
  perform private.audit(v_me.org_id, 'month', null, 'close', null, jsonb_build_object('month', v_month));
end;
$$;

create function public.reopen_month(p_month_start date, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_month date := date_trunc('month', p_month_start)::date;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Escribe por qué se reabre el mes.';
  end if;
  update public.monthly_closures c
  set reopened_by = (select auth.uid()), reopened_at = now(), reopen_reason = trim(p_reason)
  where c.org_id = v_me.org_id and c.month_start = v_month and c.reopened_at is null;
  if not found then
    raise exception 'Ese mes no está cerrado.';
  end if;
  perform private.audit(v_me.org_id, 'month', null, 'reopen', null, jsonb_build_object('month', v_month), p_reason);
end;
$$;

-- ── Administración (solo desde el editor SQL de Supabase) ───────────────
--   select private.add_member('correo@ejemplo.com', 'owner', 'Nombre Apellido');
-- El usuario debe existir antes en Authentication → Users.
create function private.add_member(
  p_email text, p_role public.app_role, p_display_name text, p_org uuid default null
)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid;
  v_org uuid := coalesce(p_org, (select o.id from public.organizations o order by o.created_at limit 1));
begin
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'No existe un usuario con el correo %. Créalo primero en Authentication.', p_email;
  end if;
  insert into public.memberships (org_id, user_id, role, display_name)
  values (v_org, v_user, p_role, trim(p_display_name))
  on conflict (org_id, user_id) do update
    set role = excluded.role, display_name = excluded.display_name, active = true;
end;
$$;

-- ── Permisos de ejecución ───────────────────────────────────────────────
-- Postgres da EXECUTE a PUBLIC por defecto y Supabase además a anon: se quita todo
-- y solo `authenticated` llama la API de public. Los ayudantes de private no los
-- llama nadie desde fuera, salvo member_org_ids, que usan las políticas de lectura.
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as sig, n.nspname as schema_name
    from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'private') and p.prokind = 'f'
      and p.prorettype <> 'event_trigger'::regtype
      and p.proname <> 'rls_auto_enable'
  loop
    execute format('revoke all on function %s from public, anon, authenticated', f.sig);
    if f.schema_name = 'public' or f.sig::text = 'private.member_org_ids()' then
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
