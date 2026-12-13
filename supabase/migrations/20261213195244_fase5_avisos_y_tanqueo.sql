-- EXCAVAL · Fase 5 (2/2): documentos y novedades en el aviso diario, novedad
-- grave al instante y tanqueo del operario "por aprobar" (objeciones de agy).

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
    where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0;

    select count(*), coalesce(sum(o.amount_cop), 0) into v_aprob, v_aprob_sum
    from public.obligations o
    where o.org_id = p_org and o.needs_approval and o.approved_at is null and o.voided_at is null;

    select count(*), coalesce(sum(s.amount_cop), 0) into v_rev, v_rev_sum
    from public.settlements s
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
        where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0 and o.due_on = p_day limit 1;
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
        where o.org_id = p_org and o.voided_at is null and b.balance_cop > 0 and o.due_on = p_day + 3 limit 1;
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

-- Novedad grave (accidente o máquina parada): aviso inmediato a los socios.
alter table public.machine_incidents add column machine_stopped boolean not null default false;

drop function public.report_incident(uuid, public.incident_kind, text, text, text);
create function public.report_incident(
  p_machine_id uuid, p_kind public.incident_kind, p_description text,
  p_object_key text default null, p_mime_type text default null, p_machine_stopped boolean default false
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
  if (p_description is null or length(trim(p_description)) < 3) and p_object_key is null then
    raise exception 'Cuéntanos qué pasó o toma una foto.';
  end if;
  if p_object_key is not null and p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  insert into public.machine_incidents (org_id, machine_id, kind, description, object_key, mime_type, reported_by, machine_stopped)
  values (v_me.org_id, p_machine_id, p_kind, coalesce(nullif(trim(p_description), ''), 'Ver foto'), p_object_key, p_mime_type,
          (select auth.uid()), coalesce(p_machine_stopped, false))
  returning id into v_id;
  perform private.audit(v_me.org_id, 'machine_incident', v_id, 'create', null,
    jsonb_build_object('kind', p_kind, 'machine_id', p_machine_id, 'stopped', p_machine_stopped));

  if p_kind = 'ACCIDENTE' or coalesce(p_machine_stopped, false) then
    select m.code into v_code from public.machines m where m.id = p_machine_id;
    select m.display_name into v_who from public.memberships m where m.user_id = (select auth.uid()) and m.org_id = v_me.org_id;
    insert into public.notifications (org_id, user_id, day, kind, title, body, url)
    select v_me.org_id, mb.user_id, private.today_co(), 'novedad-' || v_id,
           'Novedad urgente · ' || v_code,
           format('%s reportó %s: %s', coalesce(v_who, 'Un operario'),
                  case when p_kind = 'ACCIDENTE' then 'un accidente' when p_kind = 'DANO' then 'un daño' else 'una falla' end,
                  case when coalesce(p_machine_stopped, false) then 'la máquina está parada. Toca para ver.' else 'toca para ver.' end),
           '/dashboard?panel=avisos'
    from public.memberships mb where mb.org_id = v_me.org_id and mb.active and mb.role = 'owner';
    perform private.request_push_send();
  end if;
  return v_id;
end;
$$;

-- Tanqueo del operario: queda "por aprobar" y NO cuenta en el balance hasta
-- que un socio lo confirme o lo pague (objeción 1 de agy, D-038).
create or replace function public.operator_fuel(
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
  v_needs boolean;
begin
  select * into v_me from private.require_role(array['owner', 'secretary', 'operator']::public.app_role[]);
  perform private.assert_machine_access(v_me.org_id, v_me.role, p_machine_id);
  if p_request_id is null then
    raise exception 'Falta el identificador del envío.';
  end if;
  select o.id into v_ob from public.obligations o where o.org_id = v_me.org_id and o.request_id = p_request_id;
  if found then
    return v_ob;
  end if;
  if p_gallons is null or p_gallons <= 0 or p_gallons > 2000 then
    raise exception 'Escribe cuántos galones tanqueaste.';
  end if;
  if p_amount_cop is null or p_amount_cop <= 0 then
    raise exception 'Escribe el valor del recibo.';
  end if;
  if p_object_key is not null and p_object_key not like v_me.org_id::text || '/%' then
    raise exception 'El archivo no corresponde a esta empresa.';
  end if;
  perform private.assert_month_open(v_me.org_id, private.today_co());
  select m.code into v_code from public.machines m where m.id = p_machine_id;
  v_needs := v_me.role <> 'owner';

  insert into public.obligations (
    org_id, direction, machine_id, category, concept, amount_cop, issued_on, due_on,
    paper_support, created_by, request_id, needs_approval, approved_by, approved_at
  ) values (
    v_me.org_id, 'payable', p_machine_id, 'COMBUSTIBLE',
    format('Tanqueo %s gal · %s', trim(to_char(p_gallons, 'FM9G990D0')), v_code),
    p_amount_cop, private.today_co(), private.today_co(), p_object_key is not null,
    (select auth.uid()), p_request_id, v_needs,
    case when v_needs then null else (select auth.uid()) end, case when v_needs then null else now() end
  )
  returning id into v_ob;
  perform private.audit(v_me.org_id, 'obligation', v_ob, 'create', null,
    jsonb_build_object('tanqueo', true, 'gallons', p_gallons));

  if p_object_key is not null then
    insert into public.attachments (org_id, obligation_id, object_key, mime_type, size_bytes, uploaded_by)
    values (v_me.org_id, v_ob, p_object_key, coalesce(p_mime_type, 'image/jpeg'), greatest(coalesce(p_size_bytes, 1), 1), (select auth.uid()))
    on conflict (object_key) do nothing;
  end if;
  return v_ob;
end;
$$;

-- Inicio del operario: tanqueos con su estado real (por aprobar / aprobado / pagado).
create or replace function public.operator_home()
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
      select r.read_on, r.reading, r.created_at from public.meter_readings r where r.machine_id = v_machine
      order by r.read_on desc limit 5) r), '[]'::jsonb),
    'fuel', coalesce((select jsonb_agg(to_jsonb(f) order by f.created_at desc) from (
      select o.concept, o.amount_cop, o.created_at, o.paper_support,
             case when o.voided_at is not null then 'rechazado'
                  when o.needs_approval and o.approved_at is null then 'por_revisar'
                  else 'revisado' end as estado
      from public.obligations o
      where o.created_by = (select auth.uid()) and o.category = 'COMBUSTIBLE'
      order by o.created_at desc limit 5) f), '[]'::jsonb),
    'incidents', coalesce((select jsonb_agg(to_jsonb(i) order by i.created_at desc) from (
      select i.kind, i.description, i.created_at, i.machine_stopped, i.resolved_at is not null as atendida
      from public.machine_incidents i where i.reported_by = (select auth.uid())
      order by i.created_at desc limit 5) i), '[]'::jsonb)
  );
end;
$$;

revoke execute on function public.report_incident(uuid, public.incident_kind, text, text, text, boolean) from public, anon;
grant execute on function public.report_incident(uuid, public.incident_kind, text, text, text, boolean) to authenticated;
