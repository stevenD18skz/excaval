-- Un socio rechaza algo por pagar que anotó la secretaria (D-014). Queda anulado
-- con el motivo (la secretaria lo ve como "No aprobado"); si es de una serie, la
-- serie se detiene y sus cuotas sin pagar se anulan.
alter table public.obligations add column rejected boolean not null default false;

create function public.reject_obligation(p_obligation_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_me record;
  v_ob public.obligations;
  v_row record;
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
end;
$$;

revoke execute on function public.reject_obligation(uuid, text) from public, anon;
grant execute on function public.reject_obligation(uuid, text) to authenticated;
