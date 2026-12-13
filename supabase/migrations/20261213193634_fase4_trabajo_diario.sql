-- EXCAVAL · Fase 4 (2/2): trabajo diario de las 6:00 a.m., reglas de avisos
-- (agy, Fase 4 §1c), aviso inmediato de "No aprobado" y cierre de mes sin pagos
-- por revisar (objeciones 1 y 3 de agy, D-035).

-- Un aviso por persona por día. Devuelve cuántos se crearon.
create function private.build_daily_notifications(p_org uuid, p_day date)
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

-- El trabajo diario: cuotas que se repiten (D-008), avisos y envío.
create function private.daily_job()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org record;
  v_day date := private.today_co();
begin
  for v_org in select o.id from public.organizations o loop
    perform private.generate_installments(v_org.id);
    perform private.build_daily_notifications(v_org.id, v_day);
  end loop;
  perform private.request_push_send();
end;
$$;

-- 6:00 a.m. en Colombia = 11:00 UTC (Colombia no cambia de hora).
select cron.schedule('excaval-avisos-6am', '0 11 * * *', $$select private.daily_job()$$);

-- "No aprobado": aviso inmediato a quien lo anotó (objeción 1 de agy).
create or replace function public.reject_obligation(p_obligation_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_ob public.obligations;
  v_row record;
  v_who text;
begin
  select * into v_me from private.require_role(array['owner']::public.app_role[]);
  if p_reason is null or length(trim(p_reason)) = 0 then
    raise exception 'Escribe por qué no se aprueba.';
  end if;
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
    update public.recurrences r set active = false where r.id = v_ob.recurrence_id;
    for v_row in
      select o.id from public.obligations o
      where o.recurrence_id = v_ob.recurrence_id and o.voided_at is null and o.approved_at is null
        and private.paid_cop(o.id) = 0
    loop
      perform private.void_obligation_row(v_me.org_id, v_row.id, trim(p_reason));
      update public.obligations o set rejected = true where o.id = v_row.id;
    end loop;
  else
    perform private.void_obligation_row(v_me.org_id, v_ob.id, trim(p_reason));
    update public.obligations o set rejected = true where o.id = v_ob.id;
  end if;
  perform private.audit(v_me.org_id, 'obligation', v_ob.id, 'reject', null, null, trim(p_reason));

  select m.display_name into v_who from public.memberships m
  where m.user_id = (select auth.uid()) and m.org_id = v_me.org_id;
  insert into public.notifications (org_id, user_id, day, kind, title, body, url)
  values (v_me.org_id, v_ob.created_by, private.today_co(), 'rechazo-' || v_ob.id,
          'Pago no aprobado',
          format('%s no aprobó %s (%s). Mira el motivo.', coalesce(v_who, 'Un socio'), v_ob.concept, private.cop(v_ob.amount_cop)),
          '/pagos?tab=por-pagar')
  on conflict (user_id, day, kind) do nothing;
  perform private.request_push_send();
end;
$$;

-- Cierre de mes: no se cierra con pagos de la secretaria sin revisar (objeción 3).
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

revoke execute on function private.build_daily_notifications(uuid, date) from public, anon, authenticated;
revoke execute on function private.daily_job() from public, anon, authenticated;
