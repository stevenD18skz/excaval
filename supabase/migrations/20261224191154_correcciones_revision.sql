-- EXCAVAL · Correcciones de la revisión general (D-054).
-- Mismas funciones, con reglas que faltaban. No cambia tablas ni borra datos.

-- Un gasto deshecho ya no cuenta como "sin revisar": nadie podía revisarlo y el mes no cerraba.
create or replace function public.close_month(p_month_start date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_month date := date_trunc('month', p_month_start)::date;
  v_pending int;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  if v_month >= date_trunc('month', private.today_co())::date then
    raise exception 'Solo se pueden cerrar meses que ya terminaron.';
  end if;
  select count(*) into v_pending
  from public.settlements s
  join public.obligations o on o.id = s.obligation_id and o.voided_at is null
  where s.org_id = v_me.org_id and s.needs_review and s.reviewed_at is null and s.reverses_id is null
    and not exists (select 1 from public.settlements r where r.reverses_id = s.id)
    and date_trunc('month', s.occurred_on)::date = v_month;
  if v_pending > 0 then
    raise exception 'Hay % pago% de la secretaria sin revisar en ese mes. Revísalos antes de cerrar.',
      v_pending, case when v_pending = 1 then '' else 's' end;
  end if;
  insert into public.monthly_closures (org_id, month_start, closed_by)
  values (v_me.org_id, v_month, (select auth.uid()))
  on conflict (org_id, month_start) do update
    set closed_by = excluded.closed_by, closed_at = now(),
        reopened_by = null, reopened_at = null, reopen_reason = null;
  perform private.audit(v_me.org_id, 'month', null, 'close', null, jsonb_build_object('month', v_month));
end;
$$;

-- No se aprueba lo que ya se anuló o se rechazó (pantalla vieja en otro celular).
create or replace function public.approve_obligation(p_obligation_id uuid)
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
  if not v_ob.needs_approval or v_ob.approved_at is not null or v_ob.voided_at is not null then
    raise exception 'Esa cuenta no está esperando aprobación.';
  end if;

  if v_ob.recurrence_id is not null then
    update public.recurrences r
    set approved_by = (select auth.uid()), approved_at = now()
    where r.id = v_ob.recurrence_id and r.approved_at is null;
    update public.obligations o
    set approved_by = (select auth.uid()), approved_at = now()
    where o.recurrence_id = v_ob.recurrence_id and o.needs_approval and o.approved_at is null
      and o.voided_at is null;
  else
    update public.obligations o
    set approved_by = (select auth.uid()), approved_at = now()
    where o.id = v_ob.id;
  end if;
  perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'approve', null, null);
end;
$$;

-- Un mes cerrado no cambia por anular una cuenta de otro mes.
create or replace function private.void_obligation_row(p_org uuid, p_obligation_id uuid, p_reason text)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_before public.obligations;
  v_after public.obligations;
  v_day date;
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
  -- Anularla también saca sus pagos de las cuentas: los meses de esos pagos deben estar abiertos.
  for v_day in
    select distinct s.occurred_on from public.settlements s
    where s.obligation_id = p_obligation_id and s.reverses_id is null
      and not exists (select 1 from public.settlements r where r.reverses_id = s.id)
  loop
    perform private.assert_month_open(p_org, v_day);
  end loop;

  update public.obligations o
  set voided_at = now(), voided_by = (select auth.uid()), void_reason = p_reason
  where o.id = p_obligation_id
  returning * into v_after;

  perform private.audit(p_org, 'obligation', p_obligation_id, 'void', to_jsonb(v_before), to_jsonb(v_after), p_reason);
end;
$$;

-- "Anular pago" de un gasto de contado o de un sueldo anula el gasto completo.
create or replace function private.reverse_settlement_row(p_org uuid, p_settlement_id uuid, p_reason text)
returns uuid
language plpgsql
set search_path = ''
as $$
declare
  v_orig public.settlements;
  v_row public.settlements;
  v_ob public.obligations;
begin
  -- Primero la cuenta y después el pago, en el mismo orden que al pagar o anular.
  select o.* into v_ob from public.obligations o
  join public.settlements s on s.obligation_id = o.id
  where s.id = p_settlement_id and s.org_id = p_org
  for update of o;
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

  -- Gasto de contado o sueldo: la cuenta nació con su pago, en la misma transacción
  -- (misma created_at). Sin el pago no queda nada por pagar, así que se anula también;
  -- si no, saldría como vencida y la quincena no se podría volver a pagar.
  if v_ob.direction = 'payable' and v_ob.voided_at is null
     and v_ob.created_at = v_orig.created_at and v_ob.amount_cop = v_orig.amount_cop then
    perform private.void_obligation_row(p_org, v_ob.id, p_reason);
  end if;
  return v_row.id;
end;
$$;

-- Una máquina no entra dos veces al taller.
create or replace function public.start_maintenance(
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
  perform 1 from public.machines m where m.id = p_machine_id and m.org_id = v_me.org_id for update;
  if not found then
    raise exception 'No encontramos esa máquina.';
  end if;
  -- Una sola parada abierta por máquina (doble envío o dos personas a la vez).
  if exists (
    select 1 from public.maintenance_records r where r.machine_id = p_machine_id and r.finished_on is null
  ) then
    raise exception 'Esa máquina ya está en el taller.';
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

-- Aviso diario: lo que espera aprobación no es "vencido" (D-053) y lo anulado no se revisa.
create or replace function private.build_daily_notifications(p_org uuid, p_day date)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member record;
  v_has_secretary boolean;
  v_count integer := 0;
  -- métricas
  v_venc_c int; v_venc_c_sum bigint; v_venc_p int; v_venc_p_sum bigint;
  v_hoy int; v_hoy_sum bigint;
  v_tres int; v_tres_sum bigint;
  v_aprob int; v_aprob_sum bigint; v_rev int; v_rev_sum bigint;
  v_rech int;
  v_one record;
  v_events int;
  v_title text; v_body text; v_url text;
  v_parts text[];
  v_doc_venc int; v_doc_hoy int; v_doc_7 int; v_doc_30 int;
  v_doc record;
  v_nov int;
  v_docs int;
begin
  select exists (
    select 1 from public.memberships m where m.org_id = p_org and m.active and m.role = 'secretary'
  ) into v_has_secretary;

  for v_member in
    select m.user_id, m.role from public.memberships m
    where m.org_id = p_org and m.active and m.role in ('owner', 'secretary')
  loop
    -- Lo vencido, lo de hoy y lo de dentro de 3 días (saldo > 0, sin anular).
    select
      count(*) filter (where b.direction = 'receivable' and o.due_on < p_day),
      coalesce(sum(b.balance_cop) filter (where b.direction = 'receivable' and o.due_on < p_day), 0),
      count(*) filter (where b.direction = 'payable' and o.due_on < p_day),
      coalesce(sum(b.balance_cop) filter (where b.direction = 'payable' and o.due_on < p_day), 0),
      count(*) filter (where o.due_on = p_day),
      coalesce(sum(b.balance_cop) filter (where o.due_on = p_day), 0),
      count(*) filter (where o.due_on = p_day + 3),
      coalesce(sum(b.balance_cop) filter (where o.due_on = p_day + 3), 0)
    into v_venc_c, v_venc_c_sum, v_venc_p, v_venc_p_sum, v_hoy, v_hoy_sum, v_tres, v_tres_sum
    from public.obligations o
    join public.obligation_balances b on b.id = o.id
    where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0
          and not (o.needs_approval and o.approved_at is null);

    select count(*), coalesce(sum(o.amount_cop), 0) into v_aprob, v_aprob_sum
    from public.obligations o
    where o.org_id = p_org and o.needs_approval and o.approved_at is null and o.voided_at is null;

    select count(*), coalesce(sum(s.amount_cop), 0) into v_rev, v_rev_sum
    from public.settlements s
    join public.obligations o on o.id = s.obligation_id and o.voided_at is null
    where s.org_id = p_org and s.needs_review and s.reviewed_at is null and s.reverses_id is null
      and not exists (select 1 from public.settlements r where r.reverses_id = s.id);

    select count(*) into v_rech
    from public.obligations o
    where o.org_id = p_org and o.rejected and o.created_by = v_member.user_id
      and o.voided_at > now() - interval '3 days';

    v_parts := array[]::text[];
    v_events := 0;
    v_title := null;

    if v_member.role = 'owner' then
      -- Socio: vencidos, por aprobar/revisar, vence hoy (y 3 días si no hay secretaria).
      if v_venc_c + v_venc_p > 0 then
        v_events := v_events + 1;
        v_parts := v_parts || format('%s vencido%s', v_venc_c + v_venc_p, case when v_venc_c + v_venc_p = 1 then '' else 's' end);
        v_title := format('Tienes %s vencido%s', v_venc_c + v_venc_p, case when v_venc_c + v_venc_p = 1 then '' else 's' end);
        v_body := concat_ws(' y ',
          case when v_venc_c > 0 then format('%s cobro%s por %s', v_venc_c, case when v_venc_c = 1 then '' else 's' end, private.cop(v_venc_c_sum)) end,
          case when v_venc_p > 0 then format('%s pago%s por %s', v_venc_p, case when v_venc_p = 1 then '' else 's' end, private.cop(v_venc_p_sum)) end
        ) || '.';
        v_url := case when v_venc_p = 0 then '/cobros?f=vencidas' when v_venc_c = 0 then '/pagos?f=vencidos' else '/dashboard?panel=avisos' end;
      end if;
      if v_aprob + v_rev > 0 then
        v_events := v_events + 1;
        v_parts := v_parts || format('%s por aprobar', v_aprob + v_rev);
        if v_aprob > 0 then
          v_title := format('%s pago%s por aprobar', v_aprob, case when v_aprob = 1 then '' else 's' end);
          v_body := format('La secretaria anotó %s pago%s por %s. Toca para aprobar.', v_aprob, case when v_aprob = 1 then '' else 's' end, private.cop(v_aprob_sum));
        else
          v_title := format('%s pago%s por revisar', v_rev, case when v_rev = 1 then '' else 's' end);
          v_body := format('%s pago%s por revisar por %s.', v_rev, case when v_rev = 1 then '' else 's' end, private.cop(v_rev_sum));
        end if;
        v_url := '/dashboard?panel=aprobaciones';
      end if;
    else
      -- Secretaria: no aprobados, vence hoy, vence en 3 días.
      if v_rech > 0 then
        v_events := v_events + 1;
        v_parts := v_parts || format('%s no aprobado%s', v_rech, case when v_rech = 1 then '' else 's' end);
        v_title := format('%s pago%s no aprobado%s', v_rech, case when v_rech = 1 then '' else 's' end, case when v_rech = 1 then '' else 's' end);
        v_body := case when v_rech = 1 then 'Un socio no aprobó un pago. Mira el motivo.' else format('%s pagos no aprobados. Toca para ver los motivos.', v_rech) end;
        v_url := '/pagos?tab=por-pagar';
      end if;
    end if;

    -- Vence hoy: responsable (secretaria) y socios.
    if v_hoy > 0 then
      v_events := v_events + 1;
      v_parts := v_parts || format('%s vence%s hoy', v_hoy, case when v_hoy = 1 then '' else 'n' end);
      v_title := 'Vence hoy';
      if v_hoy = 1 then
        select coalesce(p.name, o.concept) as who, b.balance_cop, o.direction, o.id into v_one
        from public.obligations o join public.obligation_balances b on b.id = o.id
        left join public.parties p on p.id = o.party_id
        where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0
          and not (o.needs_approval and o.approved_at is null) and o.due_on = p_day limit 1;
        v_body := format('%s · %s. Toca para revisar.', v_one.who, private.cop(v_one.balance_cop));
        v_url := case when v_one.direction = 'receivable' then '/cobros?factura=' || v_one.id else '/pagos?tab=por-pagar&f=semana' end;
      else
        v_body := format('Hoy vencen %s cuentas por %s.', v_hoy, private.cop(v_hoy_sum));
        v_url := '/dashboard?panel=avisos';
      end if;
    end if;

    -- 3 días antes: la secretaria (o los socios si no hay secretaria).
    if v_tres > 0 and (v_member.role = 'secretary' or not v_has_secretary) then
      v_events := v_events + 1;
      v_parts := v_parts || format('%s vence%s en 3 días', v_tres, case when v_tres = 1 then '' else 'n' end);
      v_title := 'Vence en 3 días';
      if v_tres = 1 then
        select coalesce(p.name, o.concept) as who, b.balance_cop, o.direction, o.id into v_one
        from public.obligations o join public.obligation_balances b on b.id = o.id
        left join public.parties p on p.id = o.party_id
        where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0
          and not (o.needs_approval and o.approved_at is null) and o.due_on = p_day + 3 limit 1;
        v_body := format('%s · %s (%s).', v_one.who, private.cop(v_one.balance_cop),
                         case when v_one.direction = 'receivable' then 'cobro' else 'pago' end);
        v_url := case when v_one.direction = 'receivable' then '/cobros?factura=' || v_one.id else '/pagos?tab=por-pagar&f=semana' end;
      else
        v_body := format('%s cuentas vencen en 3 días por %s.', v_tres, private.cop(v_tres_sum));
        v_url := '/dashboard?panel=avisos';
      end if;
    end if;

    -- Documentos de las máquinas (agy Fase 5 §2c): vencidos y hoy a todos;
    -- a 7 días a todos; a 30 días solo a la secretaria (o socios si no hay).
    select
      count(*) filter (where d.expires_on < p_day),
      count(*) filter (where d.expires_on = p_day),
      count(*) filter (where d.expires_on = p_day + 7),
      count(*) filter (where d.expires_on = p_day + 30)
    into v_doc_venc, v_doc_hoy, v_doc_7, v_doc_30
    from public.machine_documents d
    where d.org_id = p_org and d.replaced_at is null;
    if not (v_member.role = 'secretary' or not v_has_secretary) then
      v_doc_30 := 0;
    end if;
    v_docs := v_doc_venc + v_doc_hoy + v_doc_7 + v_doc_30;
    if v_docs > 0 then
      v_events := v_events + 1;
      v_parts := v_parts || format('%s documento%s', v_docs, case when v_docs = 1 then '' else 's' end);
      if v_docs = 1 then
        select d.expires_on, m.code, m.name,
               case d.kind when 'SOAT' then 'SOAT' when 'TECNOMECANICA' then 'Técnico-mecánica'
                           when 'POLIZA' then 'Póliza todo riesgo' else coalesce(d.label, 'Documento') end as nombre
        into v_doc
        from public.machine_documents d join public.machines m on m.id = d.machine_id
        where d.org_id = p_org and d.replaced_at is null
          and (d.expires_on <= p_day or d.expires_on = p_day + 7 or (v_doc_30 > 0 and d.expires_on = p_day + 30))
        limit 1;
        if v_doc.expires_on < p_day then
          v_title := 'Documento vencido';
          v_body := format('%s de %s (%s) venció hace %s día%s.', v_doc.nombre, v_doc.name, v_doc.code,
                           p_day - v_doc.expires_on, case when p_day - v_doc.expires_on = 1 then '' else 's' end);
        elsif v_doc.expires_on = p_day then
          v_title := 'Documento vence hoy';
          v_body := format('%s de %s (%s) vence hoy. Toca para renovar.', v_doc.nombre, v_doc.name, v_doc.code);
        elsif v_doc.expires_on = p_day + 7 then
          v_title := 'Documento vence en 7 días';
          v_body := format('%s de %s (%s) vence el %s.', v_doc.nombre, v_doc.name, v_doc.code, to_char(v_doc.expires_on, 'DD/MM'));
        else
          v_title := 'Documento vence en 30 días';
          v_body := format('%s de %s (%s) vence el %s.', v_doc.nombre, v_doc.name, v_doc.code, to_char(v_doc.expires_on, 'DD/MM'));
        end if;
        v_url := '/maquinas?maquina=' || v_doc.code || '&mtab=documentos';
      else
        v_title := format('%s documentos por atender', v_docs);
        v_body := 'Hay documentos de máquinas vencidos o por vencer. Toca para ver.';
        v_url := '/dashboard?panel=avisos';
      end if;
    end if;

    -- Novedades de los operarios sin atender (socios).
    if v_member.role = 'owner' then
      select count(*) into v_nov from public.machine_incidents i
      where i.org_id = p_org and i.resolved_at is null;
      if v_nov > 0 then
        v_events := v_events + 1;
        v_parts := v_parts || format('%s novedad%s', v_nov, case when v_nov = 1 then '' else 'es' end);
        v_title := format('%s novedad%s sin atender', v_nov, case when v_nov = 1 then '' else 'es' end);
        v_body := 'Los operarios reportaron fallas o daños. Toca para ver.';
        v_url := '/dashboard?panel=avisos';
      end if;
    end if;

    continue when v_events = 0;
    if v_events >= 2 then
      v_title := format('EXCAVAL · %s para atender hoy', v_events);
      v_body := array_to_string(v_parts, ' · ') || '.';
      v_url := '/dashboard?panel=avisos';
    end if;

    insert into public.notifications (org_id, user_id, day, kind, title, body, url)
    values (p_org, v_member.user_id, p_day, 'resumen', v_title, v_body, v_url)
    on conflict (user_id, day, kind) do nothing;
    if found then v_count := v_count + 1; end if;
  end loop;
  return v_count;
end;
$$;

-- El operario no lee los datos de la empresa (saldo inicial, tope de aprobación): D-038.
drop policy organizations_read_members on public.organizations;
create policy organizations_read_office on public.organizations
for select to authenticated
using (id in (select private.office_org_ids()));
