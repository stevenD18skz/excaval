-- EXCAVAL · Fase 5: horómetro, documentos con vencimiento, novedades y acceso
-- para operarios. El operario solo ve su máquina y lo que él anota: nada de
-- plata (D-038). Las tablas de plata pasan a leerlas solo los roles de oficina.

-- ── ¿Quién es oficina? ──────────────────────────────────────────────────
create function private.office_org_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.org_id from public.memberships m
  where m.user_id = (select auth.uid()) and m.active and m.role <> 'operator';
$$;

-- ── Operario: su máquina ────────────────────────────────────────────────
alter table public.memberships
  add column machine_id uuid references public.machines (id),
  add column party_id uuid references public.parties (id);
create index memberships_machine_idx on public.memberships (machine_id);
create index memberships_party_idx on public.memberships (party_id);

create function private.operator_machine_ids()
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select m.machine_id from public.memberships m
  where m.user_id = (select auth.uid()) and m.active and m.role = 'operator' and m.machine_id is not null;
$$;

-- Las lecturas de plata y administración: solo oficina.
do $$
declare
  t text;
begin
  foreach t in array array[
    'parties', 'machine_status_log', 'obligations', 'settlements', 'void_requests', 'attachments',
    'maintenance_records', 'quotes', 'monthly_closures', 'audit_events', 'recurrences', 'collection_attempts'
  ] loop
    execute format('drop policy if exists %I on public.%I', t || '_read_members', t);
    execute format(
      'create policy %I on public.%I for select to authenticated using (org_id in (select private.office_org_ids()))',
      t || '_read_office', t
    );
  end loop;
end $$;

-- Máquinas: oficina ve todas; el operario, solo la suya.
drop policy machines_read_members on public.machines;
create policy machines_read on public.machines
for select to authenticated
using (org_id in (select private.office_org_ids()) or id in (select private.operator_machine_ids()));

-- Miembros: oficina ve a todos; el operario, solo su propia fila.
drop policy memberships_read_members on public.memberships;
create policy memberships_read on public.memberships
for select to authenticated
using (org_id in (select private.office_org_ids()) or user_id = (select auth.uid()));

-- ── Horómetro / kilometraje ─────────────────────────────────────────────
create table public.meter_readings (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  machine_id  uuid not null references public.machines (id),
  reading     numeric(12, 1) not null check (reading >= 0),
  read_on     date not null,
  note        text,
  recorded_by uuid not null references auth.users (id),
  created_at  timestamptz not null default now(),
  unique (machine_id, read_on)
);
create index meter_readings_org_idx on public.meter_readings (org_id);
create index meter_readings_recorded_by_idx on public.meter_readings (recorded_by);
alter table public.meter_readings enable row level security;
revoke all on public.meter_readings from anon, authenticated;
grant select on public.meter_readings to authenticated;
create policy meter_readings_read on public.meter_readings
for select to authenticated
using (org_id in (select private.office_org_ids()) or machine_id in (select private.operator_machine_ids()));

-- ── Documentos de cada máquina con vencimiento ──────────────────────────
create type public.machine_document_kind as enum ('SOAT', 'TECNOMECANICA', 'POLIZA', 'OTRO');
create table public.machine_documents (
  id          uuid primary key default gen_random_uuid(),
  org_id      uuid not null references public.organizations (id) on delete cascade,
  machine_id  uuid not null references public.machines (id),
  kind        public.machine_document_kind not null,
  label       text,
  expires_on  date not null,
  object_key  text,
  mime_type   text,
  created_by  uuid not null references auth.users (id),
  created_at  timestamptz not null default now(),
  -- Al renovar, el documento anterior queda reemplazado (no se borra).
  replaced_at timestamptz,
  replaced_by uuid references auth.users (id),
  check (kind <> 'OTRO' or length(trim(coalesce(label, ''))) > 0)
);
create index machine_documents_machine_idx on public.machine_documents (machine_id) where replaced_at is null;
create index machine_documents_org_idx on public.machine_documents (org_id);
create index machine_documents_created_by_idx on public.machine_documents (created_by);
create index machine_documents_replaced_by_idx on public.machine_documents (replaced_by);
alter table public.machine_documents enable row level security;
revoke all on public.machine_documents from anon, authenticated;
grant select on public.machine_documents to authenticated;
create policy machine_documents_read on public.machine_documents
for select to authenticated
using (org_id in (select private.office_org_ids()) or machine_id in (select private.operator_machine_ids()));

-- ── Novedades de la máquina (daño, falla, accidente) ────────────────────
create type public.incident_kind as enum ('DANO', 'FALLA', 'ACCIDENTE', 'OTRO');
create table public.machine_incidents (
  id           uuid primary key default gen_random_uuid(),
  org_id       uuid not null references public.organizations (id) on delete cascade,
  machine_id   uuid not null references public.machines (id),
  kind         public.incident_kind not null,
  description  text not null check (length(trim(description)) > 0),
  object_key   text,
  mime_type    text,
  reported_by  uuid not null references auth.users (id),
  created_at   timestamptz not null default now(),
  resolved_at  timestamptz,
  resolved_by  uuid references auth.users (id),
  resolution   text
);
create index machine_incidents_open_idx on public.machine_incidents (org_id) where resolved_at is null;
create index machine_incidents_machine_idx on public.machine_incidents (machine_id);
create index machine_incidents_reported_by_idx on public.machine_incidents (reported_by);
create index machine_incidents_resolved_by_idx on public.machine_incidents (resolved_by);
alter table public.machine_incidents enable row level security;
revoke all on public.machine_incidents from anon, authenticated;
grant select on public.machine_incidents to authenticated;
create policy machine_incidents_read on public.machine_incidents
for select to authenticated
using (org_id in (select private.office_org_ids()) or reported_by = (select auth.uid()));

-- ── Storage: el operario sube fotos y solo ve las suyas ─────────────────
drop policy excaval_files_read on storage.objects;
create policy excaval_files_read on storage.objects
for select to authenticated
using (
  (bucket_id = 'maquinas' and (select private.folder_role(name)) is not null)
  or (bucket_id = 'soportes' and (
    (select private.folder_role(name)) in ('owner', 'secretary', 'accountant')
    or ((select private.folder_role(name)) = 'operator' and owner_id = (select auth.uid())::text)
  ))
);
drop policy excaval_files_insert on storage.objects;
create policy excaval_files_insert on storage.objects
for insert to authenticated
with check (
  (bucket_id = 'maquinas' and private.folder_role(name) in ('owner', 'secretary'))
  or (bucket_id = 'soportes' and private.folder_role(name) in ('owner', 'secretary', 'operator'))
);

-- ── Ayudante: el operario solo puede tocar su máquina ───────────────────
create function private.assert_machine_access(p_org uuid, p_role public.app_role, p_machine_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
begin
  if not exists (select 1 from public.machines m where m.id = p_machine_id and m.org_id = p_org) then
    raise exception 'No encontramos esa máquina.';
  end if;
  if p_role = 'operator' and not exists (
    select 1 from public.memberships m
    where m.user_id = (select auth.uid()) and m.machine_id = p_machine_id and m.active
  ) then
    raise exception 'Esa no es tu máquina asignada.' using errcode = '42501';
  end if;
end;
$$;

-- ── API: horómetro ──────────────────────────────────────────────────────
create function public.record_meter_reading(
  p_machine_id uuid, p_reading numeric, p_read_on date default null, p_note text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_day date;
  v_prev numeric;
  v_next numeric;
  v_unit text;
  v_id uuid;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'operator']::public.app_role[]);
  perform private.assert_machine_access(v_me.org_id, v_me.role, p_machine_id);
  v_day := coalesce(p_read_on, private.today_co());
  if v_day > private.today_co() then
    raise exception 'La fecha no puede ser futura.';
  end if;
  if p_reading is null or p_reading < 0 or p_reading > 9999999 then
    raise exception 'Escribe la lectura del horómetro.';
  end if;
  select m.meter_unit into v_unit from public.machines m where m.id = p_machine_id;
  select max(r.reading) into v_prev from public.meter_readings r where r.machine_id = p_machine_id and r.read_on < v_day;
  select min(r.reading) into v_next from public.meter_readings r where r.machine_id = p_machine_id and r.read_on > v_day;
  if v_prev is not null and p_reading < v_prev then
    raise exception 'La lectura no puede ser menor que la anterior (% %).', trim(to_char(v_prev, 'FM9G999G990D0')), v_unit;
  end if;
  if v_next is not null and p_reading > v_next then
    raise exception 'La lectura no puede ser mayor que una posterior (% %).', trim(to_char(v_next, 'FM9G999G990D0')), v_unit;
  end if;

  insert into public.meter_readings (org_id, machine_id, reading, read_on, note, recorded_by)
  values (v_me.org_id, p_machine_id, round(p_reading, 1), v_day, nullif(trim(p_note), ''), (select auth.uid()))
  on conflict (machine_id, read_on) do update
    set reading = excluded.reading, note = excluded.note, recorded_by = excluded.recorded_by, created_at = now()
  returning id into v_id;

  -- La ficha muestra la última lectura.
  update public.machines m
  set meter_reading = (select r.reading from public.meter_readings r where r.machine_id = p_machine_id order by r.read_on desc limit 1),
      updated_at = now(), updated_by = (select auth.uid())
  where m.id = p_machine_id;
  perform private.audit(v_me.org_id, 'machine', p_machine_id, 'meter', null,
    jsonb_build_object('reading', p_reading, 'read_on', v_day));
  return v_id;
end;
$$;

-- ── API: documentos ─────────────────────────────────────────────────────
create function public.add_machine_document(
  p_machine_id uuid, p_kind public.machine_document_kind, p_expires_on date,
  p_label text default null, p_object_key text default null, p_mime_type text default null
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
  perform private.assert_machine_access(v_me.org_id, v_me.role, p_machine_id);
  if p_expires_on is null then
    raise exception 'Elige la fecha de vencimiento.';
  end if;
  if p_kind = 'OTRO' and length(trim(coalesce(p_label, ''))) = 0 then
    raise exception 'Escribe qué documento es.';
  end if;
  if p_object_key is not null and p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  -- Renovar: el anterior del mismo tipo queda reemplazado.
  update public.machine_documents d
  set replaced_at = now(), replaced_by = (select auth.uid())
  where d.machine_id = p_machine_id and d.kind = p_kind and d.replaced_at is null
    and (p_kind <> 'OTRO' or lower(trim(d.label)) = lower(trim(p_label)));
  insert into public.machine_documents (org_id, machine_id, kind, label, expires_on, object_key, mime_type, created_by)
  values (v_me.org_id, p_machine_id, p_kind, nullif(trim(p_label), ''), p_expires_on, p_object_key, p_mime_type, (select auth.uid()))
  returning id into v_id;
  perform private.audit(v_me.org_id, 'machine_document', v_id, 'create', null,
    jsonb_build_object('kind', p_kind, 'expires_on', p_expires_on));
  return v_id;
end;
$$;

create function public.remove_machine_document(p_document_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  update public.machine_documents d set replaced_at = now(), replaced_by = (select auth.uid())
  where d.id = p_document_id and d.org_id = v_me.org_id and d.replaced_at is null;
  if not found then
    raise exception 'No encontramos ese documento.';
  end if;
  perform private.audit(v_me.org_id, 'machine_document', p_document_id, 'remove', null, null);
end;
$$;

-- ── API: novedades ──────────────────────────────────────────────────────
create function public.report_incident(
  p_machine_id uuid, p_kind public.incident_kind, p_description text,
  p_object_key text default null, p_mime_type text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_id uuid;
  v_code text;
  v_who text;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'operator']::public.app_role[]);
  perform private.assert_machine_access(v_me.org_id, v_me.role, p_machine_id);
  if p_description is null or length(trim(p_description)) < 3 then
    raise exception 'Escribe qué pasó.';
  end if;
  if p_object_key is not null and p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  insert into public.machine_incidents (org_id, machine_id, kind, description, object_key, mime_type, reported_by)
  values (v_me.org_id, p_machine_id, p_kind, trim(p_description), p_object_key, p_mime_type, (select auth.uid()))
  returning id into v_id;
  perform private.audit(v_me.org_id, 'machine_incident', v_id, 'create', null,
    jsonb_build_object('kind', p_kind, 'machine_id', p_machine_id));

  -- Un accidente avisa a los socios en el momento, sin esperar a las 6:00 a.m.
  if p_kind = 'ACCIDENTE' then
    select m.code into v_code from public.machines m where m.id = p_machine_id;
    select m.display_name into v_who from public.memberships m where m.user_id = (select auth.uid()) and m.org_id = v_me.org_id;
    insert into public.notifications (org_id, user_id, day, kind, title, body, url)
    select v_me.org_id, mb.user_id, private.today_co(), 'accidente-' || v_id,
           'Accidente con ' || v_code,
           left(coalesce(v_who, 'Un operario') || ': ' || trim(p_description), 140),
           '/maquinas?maquina=' || v_code
    from public.memberships mb where mb.org_id = v_me.org_id and mb.active and mb.role = 'owner';
    perform private.request_push_send();
  end if;
  return v_id;
end;
$$;

create function public.resolve_incident(p_incident_id uuid, p_resolution text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
begin
  select * into v_me from private.require_role(array['owner', 'secretary']::public.app_role[]);
  update public.machine_incidents i
  set resolved_at = now(), resolved_by = (select auth.uid()), resolution = nullif(trim(p_resolution), '')
  where i.id = p_incident_id and i.org_id = v_me.org_id and i.resolved_at is null;
  if not found then
    raise exception 'Esa novedad ya estaba atendida.';
  end if;
  perform private.audit(v_me.org_id, 'machine_incident', p_incident_id, 'resolve', null, null, p_resolution);
end;
$$;

-- ── Movimientos: lo que paga el operario también queda "por revisar" ────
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
    p_role in ('secretary', 'operator') and v_ob.direction = 'payable'
      and v_threshold is not null and p_amount >= v_threshold
  )
  returning * into v_row;

  perform private.audit(p_org, 'settlement', v_row.id, 'create', null, to_jsonb(v_row));
  return v_row.id;
end;
$$;

-- ── API: tanqueo del operario ───────────────────────────────────────────
create function public.operator_fuel(
  p_machine_id uuid, p_gallons numeric, p_amount_cop bigint, p_request_id uuid,
  p_object_key text default null, p_mime_type text default null, p_size_bytes integer default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_code text;
  v_ob uuid;
  v_id uuid;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'operator']::public.app_role[]);
  perform private.assert_machine_access(v_me.org_id, v_me.role, p_machine_id);
  if p_gallons is null or p_gallons <= 0 or p_gallons > 2000 then
    raise exception 'Escribe cuántos galones tanqueaste.';
  end if;
  if p_object_key is not null and p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  select m.code into v_code from public.machines m where m.id = p_machine_id;
  v_ob := private.insert_cash_expense_on(
    v_me.org_id, v_me.role, 'COMBUSTIBLE',
    format('Tanqueo %s gal · %s', trim(to_char(p_gallons, 'FM9G990D0')), v_code),
    p_amount_cop, p_request_id, p_machine_id, null, p_object_key is not null, 'efectivo', null, null
  );
  if p_object_key is not null and not exists (select 1 from public.attachments a where a.object_key = p_object_key) then
    insert into public.attachments (org_id, obligation_id, object_key, mime_type, size_bytes, uploaded_by)
    values (v_me.org_id, v_ob, p_object_key, coalesce(p_mime_type, 'image/jpeg'), greatest(coalesce(p_size_bytes, 1), 1), (select auth.uid()))
    returning id into v_id;
  end if;
  return v_ob;
end;
$$;

-- ── Inicio del operario: su máquina y lo último que anotó ───────────────
create function public.operator_home()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_machine uuid;
begin
  select * into v_me from private.require_role(array['operator']::public.app_role[]);
  select m.machine_id into v_machine from public.memberships m
  where m.user_id = (select auth.uid()) and m.org_id = v_me.org_id and m.active;
  return jsonb_build_object(
    'machine', (select to_jsonb(x) from (
      select mc.id, mc.code, mc.name, mc.type, mc.meter_reading, mc.meter_unit, mc.status, mc.location
      from public.machines mc where mc.id = v_machine) x),
    'readings', coalesce((select jsonb_agg(to_jsonb(r) order by r.read_on desc) from (
      select r.read_on, r.reading from public.meter_readings r where r.machine_id = v_machine
      order by r.read_on desc limit 5) r), '[]'::jsonb),
    'fuel', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc) from (
      select o.concept, s.amount_cop, s.occurred_on, s.created_at, s.needs_review and s.reviewed_at is null as por_revisar
      from public.settlements s join public.obligations o on o.id = s.obligation_id
      where s.recorded_by = (select auth.uid()) and o.category = 'COMBUSTIBLE' and o.voided_at is null and s.reverses_id is null
      order by s.created_at desc limit 5) f), '[]'::jsonb),
    'incidents', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc) from (
      select i.kind, i.description, i.created_at, i.resolved_at is not null as atendida
      from public.machine_incidents i where i.reported_by = (select auth.uid())
      order by i.created_at desc limit 5) i), '[]'::jsonb)
  );
end;
$$;

-- Asignar un operario a su máquina (lo hace un socio desde el editor SQL).
create function private.set_operator_machine(p_email text, p_machine_code text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid;
  v_machine uuid;
begin
  select u.id into v_user from auth.users u where lower(u.email) = lower(trim(p_email));
  if v_user is null then
    raise exception 'No existe un usuario con el correo %.', p_email;
  end if;
  select m.id into v_machine from public.machines m where upper(m.code) = upper(trim(p_machine_code));
  if v_machine is null then
    raise exception 'No existe la máquina %.', p_machine_code;
  end if;
  update public.memberships m set machine_id = v_machine where m.user_id = v_user and m.role = 'operator';
  if not found then
    raise exception 'Ese usuario no es operario. Dale el rol con private.add_member(correo, ''operator'', nombre).';
  end if;
end;
$$;

-- ── Permisos ────────────────────────────────────────────────────────────
revoke all on function private.office_org_ids() from public, anon;
grant execute on function private.office_org_ids() to authenticated;
revoke all on function private.operator_machine_ids() from public, anon;
grant execute on function private.operator_machine_ids() to authenticated;
revoke all on function private.assert_machine_access(uuid, public.app_role, uuid) from public, anon, authenticated;
revoke all on function private.set_operator_machine(text, text) from public, anon, authenticated;
do $$
declare
  f text;
begin
  foreach f in array array[
    'public.record_meter_reading(uuid, numeric, date, text)',
    'public.add_machine_document(uuid, public.machine_document_kind, date, text, text, text)',
    'public.remove_machine_document(uuid)',
    'public.report_incident(uuid, public.incident_kind, text, text, text)',
    'public.resolve_incident(uuid, text)',
    'public.operator_fuel(uuid, numeric, bigint, uuid, text, text, integer)',
    'public.operator_home()'
  ] loop
    execute format('revoke execute on function %s from public, anon', f);
    execute format('grant execute on function %s to authenticated', f);
  end loop;
end $$;
